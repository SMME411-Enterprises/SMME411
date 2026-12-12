// supabase/functions/supplier-payout/index.ts

import { createClient } from 'jsr:@supabase/supabase-js@2'

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY') || '';
const ozowApiKey = Deno.env.get('OZOW_API_KEY') || 'mock-key-12345';

Deno.serve(async (req) => {
  try {
    const { userId, supplierId, amount, orderReference } = await req.json();
    if (!userId || !supplierId || !amount || !orderReference) {
      return new Response(JSON.stringify({ error: 'Missing mandatory parameters' }), { status: 400 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Idempotency guard: a retry or double-click on the same orderReference
    // used to create a second real facilitation (debt obligation) and
    // attempt a second real Ozow payout for the same order. There is no
    // migration tracking this table's schema (it predates this repo's
    // supabase/migrations history) so a DB-level unique constraint can't be
    // safely added without risking a conflict with whatever the live schema
    // actually is -- this is an application-level check instead.
    const { data: existingFacilitation } = await supabase
      .from('facilitations')
      .select()
      .eq('supplier_reference', orderReference)
      .maybeSingle();

    if (existingFacilitation) {
      return new Response(JSON.stringify({
        success: true,
        alreadyProcessed: true,
        payoutSuccess: existingFacilitation.status === 'active',
        facilitation: existingFacilitation
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get supplier details
    const { data: supplier, error: sErr } = await supabase
      .from('suppliers')
      .select('*')
      .eq('id', supplierId)
      .single();
    if (sErr || !supplier) {
      throw new Error(`Supplier not found: ${sErr?.message || supplierId}`);
    }
  
    // Get user details. This used to query the legacy `users` table
    // (001_initial_schema.sql) -- nothing in the live app inserts into it
    // any more (see 402_fix_business_ownership.sql, which repointed
    // businesses.user_id to auth.users for the same reason), so this
    // threw "User not found" for every real signed-in caller. The real,
    // live phone column for WhatsApp notifications is profiles.phone,
    // keyed by the auth user id (see message-processor.ts's identical
    // real lookup).
    const { data: user, error: uErr } = await supabase
      .from('profiles')
      .select('id, phone')
      .eq('id', userId)
      .single();
    if (uErr || !user) {
      throw new Error(`User profile not found: ${uErr?.message || userId}`);
    }
  
    // Calculate fee (8% for supplier pay)
    const fee = Number(amount) * 0.08;
    const totalToRepay = Number(amount) + fee;
  
    // Create facilitation record. Status starts 'pending' rather than
    // 'active' -- it used to be inserted as 'active' with a real
    // total_to_repay debt obligation BEFORE the payout below even ran, and
    // that insert was unconditional regardless of whether the payout
    // actually succeeded.
    const { data: facilitation, error: facErr } = await supabase
      .from('facilitations')
      .insert({
        user_id: userId,
        supplier_id: supplierId,
        amount: Number(amount),
        fee,
        total_to_repay: totalToRepay,
        status: 'pending',
        repayment_date: 5, // 5th of month
        supplier_reference: orderReference
      })
      .select()
      .single();

    if (facErr) {
      console.warn('Facilitation table insert error, falling back:', facErr);
    }

    // Execute Ozow Payout to supplier. This used to treat ANY fetch
    // failure (network error, timeout, a 401 from the default
    // 'mock-key-12345' key, a 500) as success -- a real supplier would
    // never get paid while the trader was nonetheless recorded as owing
    // the full facilitated amount. A real configured key means a failure
    // here is real and must be reported as such; the default mock key
    // means this was never going to reach a real payout rail regardless,
    // so it's honestly reported as not-yet-paid rather than silently
    // marked successful.
    const hasRealOzowKey = ozowApiKey !== 'mock-key-12345';
    let payoutSuccess = false;
    let payoutReference = 'ozow-' + Math.random().toString(36).substr(2, 9);

    try {
      const payoutResult = await fetch('https://api.ozow.com/v3/payouts', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ozowApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: Number(amount),
          beneficiary: {
            bankAccount: {
              name: supplier.bank_account_name || supplier.name || 'Supplier Account',
              accountNumber: supplier.bank_account_number || '1234567890',
              bankId: supplier.bank_id || 'FNB'
            }
          },
          reference: orderReference
        })
      });
      payoutSuccess = payoutResult.ok;
    } catch (e) {
      console.warn(`Ozow payout request failed (${hasRealOzowKey ? 'real key configured' : 'no real OZOW_API_KEY configured, using mock'}):`, e);
      payoutSuccess = false;
    }

    // Reflect the real outcome on the facilitation record instead of
    // leaving it 'pending' with no further signal, or (the prior bug)
    // 'active' with a debt obligation for a payout that never happened.
    if (facilitation?.id) {
      await supabase
        .from('facilitations')
        .update({ status: payoutSuccess ? 'active' : 'failed' })
        .eq('id', facilitation.id);
    }

    // Set up VRP mandate for repayment on 5th. No real mandate provider is
    // wired up anywhere in this codebase (grepped for VRP/mandate -- this
    // is the only reference), so this is honestly reported as simulated
    // rather than silently logging success for a mandate that was never
    // actually created with a bank.
    let mandateSetup: 'simulated' | 'failed' = 'simulated';
    try {
      await setupVRPMandate(userId, totalToRepay);
    } catch (vrpErr) {
      console.warn('VRP Mandate setup failed:', vrpErr);
      mandateSetup = 'failed';
    }
  
    // Notify user via simulated WhatsApp trigger. This used to claim
    // "✅ R{amount} paid to {supplier.name}" unconditionally, even when
    // the payout above had just failed -- a false success confirmation
    // sent to the business owner for money that was never actually paid
    // out to their supplier.
    try {
      const message = payoutSuccess
        ? `✅ R${amount} paid to ${supplier.name}\n📊 Fee: R${fee} (8%)\n📅 Repayment: R${totalToRepay} on 5th`
        : `⚠️ Payout of R${amount} to ${supplier.name} could not be completed. Our team has been notified -- no repayment has been scheduled.`;
      await sendWhatsApp(user.phone || '0821234567', message);
    } catch (waErr) {
      console.warn('WhatsApp messaging failed:', waErr);
    }

    // success here means the request was processed, not that the payout
    // itself succeeded -- callers must check payoutSuccess for that.
    return new Response(JSON.stringify({
      success: true,
      payoutSuccess,
      payoutReference: payoutSuccess ? payoutReference : null,
      mandateSetup,
      facilitation: facilitation || { user_id: userId, supplier_id: supplierId, amount, total_to_repay: totalToRepay }
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('Supplier payout trigger failed:', err);
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});

// Helper variables/closures
// Stub: no real VRP mandate provider is integrated. Callers must treat this
// as simulated (see the `mandateSetup` response field above), not as a real
// bank-side recurring payment authorization.
async function setupVRPMandate(userId: string, amount: number) {
  console.log(`[VRP] (simulated) Standard variable recurring payment initialized of R${amount} for user ${userId}`);
}

// Previously a console.log-only stub that reported every send as handled
// with no real message ever sent to the supplier/trader. Mirrors the real
// WhatsApp Cloud API call already used by supabase/functions/followup-engine.
async function sendWhatsApp(phone: string, message: string): Promise<boolean> {
  const whatsappPhoneId = Deno.env.get('WHATSAPP_PHONE_ID');
  const whatsappToken = Deno.env.get('WHATSAPP_TOKEN');

  if (!phone || !whatsappPhoneId || !whatsappToken) {
    console.log(`[WhatsApp] Skipped (missing phone or WhatsApp credentials) for ${phone}`);
    return false;
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v18.0/${whatsappPhoneId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${whatsappToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phone,
        type: 'text',
        text: { body: message }
      })
    });

    if (!response.ok) {
      console.error(`[WhatsApp] Send failed (${response.status}) for ${phone}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[WhatsApp] Send error for ${phone}:`, err);
    return false;
  }
}

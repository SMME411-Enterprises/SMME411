// supabase/functions/calculate-commissions/index.ts
import { createClient } from 'jsr:@supabase/supabase-js@2'

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY') || '';
    
    if (!supabaseUrl || !supabaseKey) {
      return new Response(JSON.stringify({ error: 'Supabase credentials missing' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Get all captains with active referrals
    const { data: captains, error: captainsError } = await supabase
      .from('zone_captains')
      .select('*')
      .eq('status', 'active');
    
    if (captainsError) throw captainsError;
    
    if (!captains || captains.length === 0) {
      return new Response(JSON.stringify({ success: true, message: 'No active captains found' }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    for (const captain of captains) {
      // Get businesses referred this month
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const { data: referrals, error: refError } = await supabase
        .from('referrals')
        .select('business_id, created_at')
        .eq('captain_id', captain.id)
        .gte('created_at', startOfMonth);
      
      if (refError) {
        console.error(`Error fetching referrals for captain ${captain.id}:`, refError);
        continue;
      }

      if (!referrals) continue;

      const periodStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const periodEnd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString();

      // Idempotency guard: re-invoking this function for the same captain
      // and period used to insert a second commission row and attempt a
      // second real Ozow payout for the same month -- the same
      // double-money-movement bug already fixed in supplier-payout.
      const { data: existingCommission } = await supabase
        .from('captain_commissions')
        .select()
        .eq('captain_id', captain.id)
        .eq('period_start', periodStart)
        .maybeSingle();

      if (existingCommission) {
        console.log(`Commission already calculated for captain ${captain.id}, period ${periodStart} -- skipping.`);
        continue;
      }

      // Calculate commission (R 50 per active business)
      const commission = referrals.length * 50;

      // Create commission record. Status starts 'pending' rather than a
      // blanket pending-forever -- it's reconciled to the real payout
      // outcome below, same as supplier-payout's facilitation record.
      const { data: commissionRow, error: commError } = await supabase
        .from('captain_commissions')
        .insert({
          captain_id: captain.id,
          amount: commission,
          period_start: periodStart,
          period_end: periodEnd,
          status: 'pending'
        })
        .select()
        .single();

      if (commError) {
        console.error(`Error saving commission for captain ${captain.id}:`, commError);
        continue;
      }

      if (commission <= 0) continue;

      // Schedule payout via Ozow. Previously sent a hardcoded
      // bankAccount: 'N/A' to a real payout API regardless of whether the
      // captain has a real bank account on file -- that's never going to
      // pay anyone and shouldn't be attempted as if it could. No tracked
      // migration exists for zone_captains (it predates this repo's
      // migration history), so the real column name is read defensively
      // rather than assumed.
      const ozowKey = Deno.env.get('OZOW_API_KEY');
      const bankAccountNumber = captain.bank_account_number || captain.bankAccountNumber || null;
      let payoutAttempted = false;
      let payoutSuccess = false;

      if (!ozowKey || !bankAccountNumber) {
        console.log(`Skipping Ozow payout for captain ${captain.id} -- ${!ozowKey ? 'no OZOW_API_KEY configured' : 'no bank account on file'}.`);
      } else {
        payoutAttempted = true;
        try {
          const payoutResult = await fetch('https://api.ozow.com/v3/payouts', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${ozowKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              amount: commission,
              bankAccount: bankAccountNumber,
              reference: `ZC-${captain.id}-${new Date().getMonth()}`
            })
          });
          payoutSuccess = payoutResult.ok;
        } catch (fetchErr) {
          console.error(`Ozow payout failed for captain ${captain.id}:`, fetchErr);
          payoutSuccess = false;
        }
      }

      // Reflect the real outcome instead of leaving every commission
      // 'pending' forever regardless of whether it was ever actually paid.
      // Left 'pending' (not 'failed') when no payout was even attempted --
      // e.g. no bank account on file yet -- so ops knows to follow up
      // rather than treating it as a failed real attempt.
      if (commissionRow?.id && payoutAttempted) {
        await supabase
          .from('captain_commissions')
          .update({ status: payoutSuccess ? 'paid' : 'failed' })
          .eq('id', commissionRow.id);
      }
    }
    
    return new Response(JSON.stringify({ success: true, message: 'Commissions calculated successfully' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});

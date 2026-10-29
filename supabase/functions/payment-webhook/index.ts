// supabase/functions/payment-webhook/index.ts
import { createClient } from 'jsr:@supabase/supabase-js@2'

// Verifies Paystack's own webhook signing scheme: HMAC-SHA512 of the raw
// request body using the account's secret key, sent as the
// x-paystack-signature header. See https://paystack.com/docs/payments/webhooks/
// This function used to trust the raw POST body with no verification at
// all -- any POST of {event:"charge.success", data:{metadata:{businessId}}}
// to this public URL would issue a real certification badge and set
// businesses.certification_level for that business, the same
// fake-payment-completion pattern already closed everywhere else in this
// codebase (see backend/routes/certificates.js's real Payfast signature
// check). No caller of this function was found anywhere in this repo and
// it isn't referenced by any deploy config here, so it may be orphaned
// from a prior architecture -- but Supabase Edge Functions deploy and run
// independently of this repo's own code calling them, so if it's still
// deployed to the project's Supabase instance, it remains reachable.
async function verifyPaystackSignature(rawBody: string, signature: string | null, secret: string): Promise<boolean> {
  if (!signature) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const computed = Array.from(new Uint8Array(sigBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
  return constantTimeEqual(computed, signature);
}

// backend/lib/webhookAuth.js's safeCompareHmac (used by every other
// webhook verifier in this repo) is built on Node's crypto.timingSafeEqual,
// which isn't available to a Deno Edge Function -- this is the same
// constant-time guarantee without a Node dependency: XOR-accumulate over
// every character of the longer string so a length mismatch or an early
// differing byte still takes the same number of comparisons as a full
// match, instead of `===`'s short-circuit (which leaks timing info an
// attacker could use to guess the signature byte by byte).
function constantTimeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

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

    const paystackSecret = Deno.env.get('PAYSTACK_SECRET_KEY');
    if (!paystackSecret) {
      console.error('PAYSTACK_SECRET_KEY is not configured; rejecting notification.');
      return new Response(JSON.stringify({ error: 'Payment gateway not configured' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const bodyText = await req.text();

    const signature = req.headers.get('x-paystack-signature');
    const isVerified = await verifyPaystackSignature(bodyText, signature, paystackSecret);
    if (!isVerified) {
      console.warn('Paystack signature verification failed; rejecting notification.');
      return new Response(JSON.stringify({ error: 'Signature verification failed' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const payload = JSON.parse(bodyText);
    const { event, data } = payload;

    if (event === 'charge.success') {
      const metadata = data?.metadata || {};
      const businessId = metadata.businessId || metadata.business_id;
      const certificationLevel = metadata.certificationLevel || metadata.certification_level || 'verified';
      const amount = metadata.amount || 299;

      // Paystack's own transaction reference, unique per charge -- used as
      // the idempotency key so a retried delivery of this exact event
      // (Paystack retries on timeout or any non-2xx response) is detected
      // and skipped instead of re-issuing the badge and re-sending the
      // WhatsApp notification. 444_payment_webhook_idempotency.sql's
      // primary key makes the insert below fail with a unique violation
      // on replay, which is what `alreadyProcessed` below checks for.
      const eventReference = data?.reference || data?.id?.toString();
      let alreadyProcessed = false;
      if (eventReference) {
        const { error: dedupeError } = await supabase
          .from('processed_webhook_events')
          .insert({ id: `paystack:${eventReference}`, source: 'paystack' });
        // Postgres unique_violation
        if (dedupeError && dedupeError.code === '23505') {
          alreadyProcessed = true;
        } else if (dedupeError) {
          console.error('Failed to record webhook idempotency key:', dedupeError);
        }
      } else {
        console.warn('charge.success event had no reference/id to dedupe on; processing without idempotency guard.');
      }

      if (businessId && !alreadyProcessed) {
        // Activate badge
        await supabase
          .from('badges')
          .insert({ 
            business_id: businessId, 
            badge_type: certificationLevel, 
            status: 'active',
            created_at: new Date().toISOString()
          });

        // Update business certification level in businesses table
        await supabase
          .from('businesses')
          .update({
            certification_level: certificationLevel,
            updated_at: new Date().toISOString()
          })
          .eq('id', businessId);
        
        // Send WhatsApp confirmation if whatsapp key is set
        const whatsappPhoneId = Deno.env.get('WHATSAPP_PHONE_ID');
        const whatsappToken = Deno.env.get('WHATSAPP_TOKEN');
        
        // Fetch business phone number
        const { data: bData } = await supabase
          .from('businesses')
          .select('phone')
          .eq('id', businessId)
          .single();
          
        if (bData && bData.phone && whatsappPhoneId && whatsappToken) {
          try {
            await fetch(`https://graph.facebook.com/v18.0/${whatsappPhoneId}/messages`, {
              method: 'POST',
              headers: { 
                'Authorization': `Bearer ${whatsappToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                to: bData.phone,
                type: 'template',
                template: { 
                  name: 'certification_issued', 
                  components: [
                    { 
                      type: 'body', 
                      parameters: [
                        { type: 'text', text: certificationLevel.toUpperCase() }
                      ] 
                    }
                  ] 
                }
              })
            });
          } catch (waErr) {
            console.error('WhatsApp template dispatch failed:', waErr);
          }
        }
      }
    }
    
    return new Response('OK', { status: 200 });
  } catch (err: any) {
    console.error('Webhook error:', err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
});

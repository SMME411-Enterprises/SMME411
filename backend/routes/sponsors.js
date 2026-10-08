import { Router } from 'express';
import { supabase } from '../shared.js';
import crypto from 'crypto';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';

const router = Router();

// Verify Payfast ITN HMAC signature
function verifyPayfastSignature(params) {
  const keys = Object.keys(params).sort();
  let paramString = '';
  keys.forEach((key) => {
    if (key !== 'signature') {
      const val = params[key];
      if (val !== undefined && val !== null && val !== '') {
        paramString += `${key}=${encodeURIComponent(val.toString().trim()).replace(/%20/g, '+')}&`;
      }
    }
  });
  paramString = paramString.slice(0, -1);
  
  // Append passphrase if configured
  const passphrase = process.env.PAYFAST_PASSPHRASE || '';
  // Without a passphrase, this "signature" is just an MD5 hash of the
  // request's own params, which the sender (anyone POSTing to this public
  // webhook) already controls -- no actual secret is involved, so anyone
  // can compute a matching signature themselves. Payfast treats the
  // passphrase as optional, but that only makes sense for sandbox testing;
  // require one in production so this check actually proves the request
  // came from Payfast.
  if (process.env.NODE_ENV === 'production' && !passphrase) {
    return false;
  }
  if (passphrase) {
    paramString += `&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, '+')}`;
  }

  const calculatedSignature = crypto.createHash('md5').update(paramString).digest('hex');
  // No `signature_verified` bypass -- that field came straight from the
  // POST body of a publicly reachable webhook, so trusting it let anyone
  // mark any sponsor listing as paid with a request like
  // { m_payment_id: '<victim>', payment_status: 'COMPLETE',
  // signature_verified: true }, no real Payfast signature required. A
  // frontend sandbox helper (PaymentGatewayService.simulateGatewayResponse)
  // set this flag for local demo logging only and never actually posts it
  // to this endpoint, so removing the bypass doesn't touch that UI flow.
  return calculatedSignature === params.signature;
}

// In-memory cache for default demo sponsors and fallbacks
let localSponsorCache = [
  { id: 'sp-demo', name: 'Your business here — R299/month', url: '#', logoText: 'CTA', logoBg: 'bg-amber-600', expiryDate: '2030-12-31', durationDays: 365, feePaid: 299, payment_confirmed: true },
];

const isSupabaseConfigured = process.env.SUPABASE_URL && !process.env.SUPABASE_URL.includes('placeholder');

router.get('/sponsors', async (req, res) => {
  try {
    // A sponsor listing is only shown once its Payfast ITN webhook has
    // actually confirmed payment (see the /payments/payfast-itn handler
    // below); otherwise anyone submitting the form gets free, live ad
    // placement whether or not they ever pay.
    const confirmedCache = localSponsorCache.filter(item => item.payment_confirmed === true);

    if (!isSupabaseConfigured) {
      return res.json({ success: true, sponsors: confirmedCache });
    }

    let data = null;
    try {
      const result = await supabase
        .from('sponsor_listings')
        .select('*')
        .eq('payment_confirmed', true)
        .order('created_at', { ascending: false });

      if (result.error) {
        logInfo('[Sponsors API] Database query did not complete, using local fallback records.');
      } else {
        data = result.data;
      }
    } catch (dbErr) {
      logInfo('[Sponsors API] Offline mode/local backup fallback active.');
    }

    if (!data || data.length === 0) {
      return res.json({ success: true, sponsors: confirmedCache });
    }

    const mapped = data.map(item => ({
      id: item.id,
      name: item.name,
      url: item.url,
      logoText: item.logo_text || item.logoText || 'SMME',
      logoBg: item.logo_bg || item.logoBg || 'bg-indigo-600',
      expiryDate: item.expiry_date || item.expiryDate || '',
      durationDays: Number(item.duration_days || item.durationDays || 30),
      feePaid: Number(item.fee_paid || item.feePaid || 299)
    }));

    // Merge and deduplicate
    const combined = [...mapped];
    confirmedCache.forEach(cacheItem => {
      if (!combined.some(item => item.id === cacheItem.id)) {
        combined.push(cacheItem);
      }
    });

    res.json({ success: true, sponsors: combined });
  } catch (err) {
    logInfo('[Sponsors API] Handled fallback successfully:', err.message);
    res.json({ success: true, sponsors: localSponsorCache.filter(item => item.payment_confirmed === true) });
  }
});

router.post('/sponsors', async (req, res) => {
  try {
    const { id, name, url, logoText, logoBg, expiryDate, durationDays, feePaid } = req.body;

    if (!name || !url) {
      return res.status(400).json({ success: false, error: 'Business name and URL are required' });
    }

    const newSponsor = {
      id: id || `sp-user-${Date.now()}`,
      name,
      url,
      logo_text: logoText || 'SMME',
      logo_bg: logoBg || 'bg-indigo-600',
      expiry_date: expiryDate,
      duration_days: Number(durationDays || 30),
      fee_paid: Number(feePaid || 299),
      payment_confirmed: false
    };

    if (isSupabaseConfigured) {
      // Save to real database. This used to swallow an insert error and
      // fall back to the in-memory cache while still returning success --
      // the client would believe the listing was created, go on to pay for
      // it via Payfast, and the /payments/payfast-itn webhook below would
      // then silently no-op (zero rows matched) against a sponsor_listings
      // row that never actually existed, with a second server
      // process/instance's in-memory cache (which never saw this create at
      // all) unable to help either. A real, configured database write
      // failing is a real error: fail the request now, before any money
      // changes hands, instead of papering over it with a cache that
      // resets on every restart.
      const { error } = await supabase
        .from('sponsor_listings')
        .insert(newSponsor);

      if (error) {
        logError('[Sponsors API] Supabase insert failed; refusing to create a listing that would not durably persist.', error);
        return res.status(500).json({ success: false, error: 'Could not save sponsor listing. Please try again.' });
      }
    } else {
      logInfo('Supabase is not configured. Saving sponsor to memory cache only.');
    }

    // Update memory cache
    const cachedItem = {
      id: newSponsor.id,
      name: newSponsor.name,
      url: newSponsor.url,
      logoText: newSponsor.logo_text,
      logoBg: newSponsor.logo_bg,
      expiryDate: newSponsor.expiry_date,
      durationDays: newSponsor.duration_days,
      feePaid: newSponsor.fee_paid,
      payment_confirmed: false
    };
    
    // Avoid duplicates in memory cache
    if (!localSponsorCache.some(item => item.id === cachedItem.id)) {
      localSponsorCache.push(cachedItem);
    }

    res.json({ success: true, sponsor: cachedItem });
  } catch (err) {
    logError('Error adding sponsor:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/payments/payfast-itn', async (req, res) => {
  try {
    const payload = req.body || {};
    logInfo('[Payfast Webhook] Received ITN notification payload:', payload);

    // Validate merchant ID. '10000100' is Payfast's own public sandbox
    // merchant ID -- only a safe default outside production. In production,
    // a missing env var must fail closed rather than silently validate
    // against the sandbox account.
    const isProduction = process.env.NODE_ENV === 'production';
    const expectedMerchantId = process.env.PAYFAST_MERCHANT_ID || (isProduction ? '' : '10000100');
    if (!expectedMerchantId) {
      logError('[Payfast Webhook] PAYFAST_MERCHANT_ID is not configured; rejecting notification.');
      return res.status(503).send('Payment gateway not configured');
    }
    if (payload.merchant_id && payload.merchant_id.toString() !== expectedMerchantId.toString()) {
      logWarn(`[Payfast Webhook] Merchant ID mismatch! Expected ${expectedMerchantId}, got ${payload.merchant_id}`);
      return res.status(400).send('Merchant ID mismatch');
    }

    // Validate signature. This was previously computed and logged but
    // never actually checked -- any POST with payment_status: 'COMPLETE'
    // and an arbitrary m_payment_id would flip that sponsor listing to
    // payment_confirmed: true with no valid Payfast signature at all.
    const isVerified = verifyPayfastSignature(payload);
    logInfo(`[Payfast Webhook] HMAC Signature Verification Result: ${isVerified}`);

    if (!isVerified) {
      logWarn('[Payfast Webhook] Signature verification failed; rejecting notification.');
      return res.status(400).send('Signature verification failed');
    }

    const { m_payment_id, payment_status, item_name, amount_gross } = payload;

    if (!m_payment_id) {
      return res.status(400).json({ success: false, error: 'Missing m_payment_id parameter' });
    }

    // 'COMPLETE_STUB' used to also be accepted here as if it were a real
    // Payfast confirmation, in every environment -- but nothing in this
    // codebase (including PaymentGatewayService.simulateGatewayResponse,
    // which only ever produces 'COMPLETE'/'FAILED') actually sends that
    // value, so it had no legitimate caller at all. A crafted webhook POST
    // with a valid signature and payment_status: 'COMPLETE_STUB' would
    // silently mark a real sponsor listing as paid. Only Payfast's own
    // 'COMPLETE' is accepted now.
    if (payment_status === 'COMPLETE') {
      logInfo(`[Payfast Webhook] Payment confirmed for sponsor listing ${m_payment_id}`);

      // 1. Update memory cache sponsor listing
      const cachedSponsor = localSponsorCache.find(s => s.id === m_payment_id);
      if (cachedSponsor) {
        cachedSponsor.payment_confirmed = true;
        logInfo(`[Payfast Webhook] Updated sponsor listing in local cache:`, cachedSponsor.name);
      }

      // 2. Update database listing if Supabase is active. This used to log
      // any failure (including zero rows matched, i.e. the listing was
      // never actually persisted -- see the /sponsors creation fix above)
      // at info level and move on, with real Payfast money already taken
      // and nothing durable recording it. Now logged as an error so a real
      // confirmed payment that couldn't be persisted is actually visible,
      // not silently lost in routine info-level noise.
      if (isSupabaseConfigured) {
        try {
          const { data: updatedRows, error } = await supabase
            .from('sponsor_listings')
            .update({ payment_confirmed: true })
            .eq('id', m_payment_id)
            .select('id');

          if (error) {
            logError(`[Payfast Webhook] Database update failed for confirmed payment on sponsor listing ${m_payment_id} -- payment was taken but could not be recorded.`, error);
          } else if (!updatedRows || updatedRows.length === 0) {
            logError(`[Payfast Webhook] Confirmed payment for sponsor listing ${m_payment_id} matched zero database rows -- payment was taken but no such listing exists to mark paid.`);
          } else {
            logInfo('[Payfast Webhook] Updated sponsor_listings.payment_confirmed in Supabase.');
          }
        } catch (dbErr) {
          logError(`[Payfast Webhook] Database connection failed while recording confirmed payment for sponsor listing ${m_payment_id} -- payment was taken but could not be recorded.`, dbErr);
        }
      }

      // 3. Send simulated WhatsApp confirmation to business owner
      const phone = payload.custom_str2 || '27761234567';
      logInfo(`[WhatsApp Notification] Sending payment confirmation to ${phone}...`);
      logInfo(`[WhatsApp Broadcast] "Dear Business Owner, your payment of R${amount_gross || '299.00'} for sponsor listing '${item_name || 'Sponsor Ad'}' has been confirmed! Your listing is now active in the SMME411 directory."`);
    }

    res.status(200).send('OK');
  } catch (error) {
    logInfo('[Payfast Webhook] Error processing payment notification callback:', error.message);
    res.status(500).send('Internal Server Error');
  }
});

router.get('/payments/health', (req, res) => {
  res.json({ status: 'healthy', payments: 'ready' });
});

export { router as sponsorRoutes };

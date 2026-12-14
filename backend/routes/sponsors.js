import { Router } from 'express';
import { supabase } from '../shared.js';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { verifyPayfastSignature } from '../lib/webhookAuth.js';
import { requireAdminRole } from '../middleware/adminAuth.js';

const router = Router();

// No `signature_verified` bypass anywhere below -- that field came straight
// from the POST body of a publicly reachable webhook, so trusting it let
// anyone mark any sponsor listing as paid with a request like
// { m_payment_id: '<victim>', payment_status: 'COMPLETE',
// signature_verified: true }, no real Payfast signature required. A
// frontend sandbox helper (PaymentGatewayService.simulateGatewayResponse)
// sets this flag for local demo logging only and never actually posts it
// to this endpoint, so the real verifyPayfastSignature() check below
// doesn't touch that UI flow.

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
      // Idempotent: Payfast may retry ITN delivery. Without this check, a
      // retried notification would re-run step 3 below and resend the
      // payment-confirmation message to the business owner every time.
      // Hoisted out of the try block below so the claim step further down
      // can tell a genuinely-missing row apart from a real concurrent
      // claim race.
      let existing;
      if (isSupabaseConfigured) {
        try {
          ({ data: existing } = await supabase
            .from('sponsor_listings')
            .select('payment_confirmed, fee_paid')
            .eq('id', m_payment_id)
            .maybeSingle());
          if (existing?.payment_confirmed) {
            logInfo(`[Payfast Webhook] Sponsor listing ${m_payment_id} already marked paid -- skipping re-notification.`);
            return res.status(200).send('OK');
          }

          // Unlike certificates.js/pos-gateway.js's ITN handlers, this one
          // never compared the notified amount against the listing's real
          // price -- a validly-signed ITN for any amount (e.g. R1) would
          // flip a R299 sponsor listing to payment_confirmed: true.
          if (existing && Math.abs(Number(amount_gross) - Number(existing.fee_paid)) > 0.5) {
            logWarn(`[Payfast Webhook] Amount mismatch for sponsor listing ${m_payment_id}: expected ${existing.fee_paid}, got ${amount_gross}`);
            return res.status(400).send('Amount mismatch');
          }
        } catch (checkErr) {
          logError(`[Payfast Webhook] Idempotency/amount check failed for sponsor listing ${m_payment_id}:`, checkErr);
        }
      }

      logInfo(`[Payfast Webhook] Payment confirmed for sponsor listing ${m_payment_id}`);

      // Claim this listing before doing anything user-visible below --
      // the earlier read-then-write (SELECT payment_confirmed, then a
      // plain UPDATE with no condition) let a genuinely concurrent ITN
      // redelivery pass the "already confirmed?" read above before either
      // write landed, and both would then re-log the cache update/WhatsApp
      // notification lines below. Conditioning the update on
      // payment_confirmed still being false and checking it actually
      // affected a row closes that gap, same pattern certificates.js/
      // pos-gateway.js's ITN handlers use.
      let claimed = !isSupabaseConfigured; // no DB configured -- nothing to race against
      if (isSupabaseConfigured) {
        try {
          const { data: updatedRows, error } = await supabase
            .from('sponsor_listings')
            .update({ payment_confirmed: true })
            .eq('id', m_payment_id)
            .eq('payment_confirmed', false)
            .select('id');

          if (error) {
            logError(`[Payfast Webhook] Database update failed for confirmed payment on sponsor listing ${m_payment_id} -- payment was taken but could not be recorded.`, error);
          } else if (!updatedRows || updatedRows.length === 0) {
            if (existing) {
              // The row exists and the amount check above already passed,
              // so the only way this claim can still affect zero rows is a
              // genuinely concurrent ITN delivery that flipped
              // payment_confirmed to true between the read above and this
              // write.
              logInfo(`[Payfast Webhook] Sponsor listing ${m_payment_id} already claimed by a concurrent ITN delivery; skipping duplicate confirmation.`);
            } else {
              logError(`[Payfast Webhook] Confirmed payment for sponsor listing ${m_payment_id} matched zero database rows -- payment was taken but no such listing exists to mark paid.`);
            }
          } else {
            claimed = true;
            logInfo('[Payfast Webhook] Updated sponsor_listings.payment_confirmed in Supabase.');
          }
        } catch (dbErr) {
          logError(`[Payfast Webhook] Database connection failed while recording confirmed payment for sponsor listing ${m_payment_id} -- payment was taken but could not be recorded.`, dbErr);
        }
      }

      if (claimed) {
        // Update memory cache sponsor listing
        const cachedSponsor = localSponsorCache.find(s => s.id === m_payment_id);
        if (cachedSponsor) {
          cachedSponsor.payment_confirmed = true;
          logInfo(`[Payfast Webhook] Updated sponsor listing in local cache:`, cachedSponsor.name);
        }

        // Send simulated WhatsApp confirmation to business owner
        const phone = payload.custom_str2 || '27761234567';
        logInfo(`[WhatsApp Notification] Sending payment confirmation to ${phone}...`);
        logInfo(`[WhatsApp Broadcast] "Dear Business Owner, your payment of R${amount_gross || '299.00'} for sponsor listing '${item_name || 'Sponsor Ad'}' has been confirmed! Your listing is now active in the SMME411 directory."`);
      }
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

// Admin review queue (onboarding/pipeline audit item #12). Before this,
// the only way any sponsor listing ever became visible or invisible was
// the Payfast ITN webhook above -- there was no screen anywhere for an
// operator to see unpaid/stuck listings, or to pull a listing down once
// it was live (abuse, a bad link, a refund). There is no real
// sponsor-user identity/auth system (see 432_investors_and_sponsor_
// listings.sql's own note), so this stays a platform-admin action, same
// gating as every other admin-only surface in this app.
router.get('/admin/listings', requireAdminRole, async (req, res) => {
  try {
    if (!isSupabaseConfigured) {
      return res.json({ success: true, listings: localSponsorCache, source: 'memory-cache-only' });
    }

    const { data, error } = await supabase
      .from('sponsor_listings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      logError('[Sponsors Admin] Failed to list sponsor_listings.', error);
      return res.status(500).json({ success: false, error: 'Could not load sponsor listings.' });
    }

    const listings = (data || []).map(item => ({
      id: item.id,
      name: item.name,
      url: item.url,
      feePaid: Number(item.fee_paid || 0),
      durationDays: Number(item.duration_days || 0),
      expiryDate: item.expiry_date,
      paymentConfirmed: item.payment_confirmed === true,
      createdAt: item.created_at
    }));

    res.json({ success: true, listings, source: 'database' });
  } catch (err) {
    logError('[Sponsors Admin] Unexpected error listing sponsor listings:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Lets an admin pull a live listing down (abuse, bad link, chargeback) or
// restore one -- the only lever that previously existed was the Payfast
// webhook itself, so a listing that needed manual intervention had no
// real path other than editing the database by hand.
router.post('/admin/listings/:id/set-status', requireAdminRole, async (req, res) => {
  try {
    const { confirmed } = req.body || {};
    if (typeof confirmed !== 'boolean') {
      return res.status(400).json({ success: false, error: '"confirmed" (boolean) is required' });
    }
    const { id } = req.params;

    const cachedItem = localSponsorCache.find(s => s.id === id);
    if (cachedItem) {
      cachedItem.payment_confirmed = confirmed;
    }

    if (!isSupabaseConfigured) {
      if (!cachedItem) {
        return res.status(404).json({ success: false, error: `Sponsor listing "${id}" was not found.` });
      }
      return res.json({ success: true, listing: cachedItem });
    }

    const { data, error } = await supabase
      .from('sponsor_listings')
      .update({ payment_confirmed: confirmed })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      logError(`[Sponsors Admin] Failed to update status for sponsor listing ${id}.`, error);
      return res.status(500).json({ success: false, error: 'Could not update sponsor listing status.' });
    }
    if (!data && !cachedItem) {
      return res.status(404).json({ success: false, error: `Sponsor listing "${id}" was not found.` });
    }

    logInfo(`[Sponsors Admin] Sponsor listing ${id} status set to payment_confirmed=${confirmed} by admin ${req.adminUser?.email || req.adminUser?.id}.`);
    res.json({ success: true, listing: data || cachedItem });
  } catch (err) {
    logError('[Sponsors Admin] Unexpected error updating sponsor listing status:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as sponsorRoutes };

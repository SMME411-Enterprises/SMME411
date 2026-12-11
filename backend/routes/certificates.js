// backend/routes/certificates.js
//
// Certificate issuance end-to-end, wired to a real Payfast integration --
// the one vertical explicitly chosen to move past "honestly labeled
// simulation" into an actually-working real integration:
//
// 1. POST /issue        -- free (MEMBER) tier only. Requirements are
//    re-verified server-side against the caller's OWN business (resolved
//    from their auth token, never a client-supplied businessId) before
//    anything is written.
// 2. POST /purchase/initiate -- paid tiers. Re-verifies requirements, then
//    builds a real, correctly-signed Payfast redirect URL
//    (src/lib/revenue/PaymentGateways.ts) for the FULL listed price --
//    there is no server-side concept of a subscription-tier discount, so
//    none is trusted from the client (the old client-supplied `currentTier`
//    param let anyone claim a fake enterprise discount for a free
//    certificate). Records a pending certificate_purchases row keyed by an
//    internal order id.
// 3. POST /payfast-itn  -- public webhook Payfast calls after a real
//    payment. Verifies the MD5 signature and merchant id (same pattern as
//    backend/routes/sponsors.js), confirms the paid amount matches what was
//    actually charged, re-verifies requirements one more time (the business
//    could have changed state between initiate and payment), and only then
//    issues the certificate via the service-role client -- bypassing the
//    RLS lock added in migration 407, which otherwise blocks a plain
//    authenticated client from writing certifications/badges or
//    businesses.certification_level directly.
//
// CertificateEngine itself is unchanged business logic -- this route
// instantiates it with the service-role `supabase` client instead of the
// frontend anon client, so "what counts as certified" is defined in exactly
// one place.

import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { CertificateEngine } from '../../src/lib/certificates/CertificateEngine.ts';
import { certificationLevels } from '../../src/lib/certificates/CertificationLevels.ts';
import { PaymentGatewayService } from '../../src/lib/revenue/PaymentGateways.ts';
import { upsertBusinessNode, upsertNode, upsertEdge } from '../lib/business-graph.js';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { getCertificateSigner, hasRealSigningKey } from '../lib/certificate-signing.js';
import { verifyPayfastSignature } from '../lib/webhookAuth.js';
import { maybeSendCertificateIssuedEmail } from '../lib/certificate-notifications.js';

const router = Router();
const engine = new CertificateEngine(supabase, getCertificateSigner() || undefined);
const paymentGateway = new PaymentGatewayService();

// Outside production, a missing CERT_SIGNING_PRIVATE_KEY/PUBLIC_KEY just
// means `engine` falls back to CertificateEngine's own ephemeral per-
// process signing key -- fine for local dev/test. In production, issuing
// a certificate that only *claims* to be cryptographically signed (by
// silently using a throwaway ephemeral key nobody can ever verify against)
// would be exactly the kind of fabricated trust guarantee this system
// exists to prevent, so issuance refuses outright instead.
function refuseIfSigningNotConfiguredInProduction(res) {
  if (process.env.NODE_ENV === 'production' && !hasRealSigningKey()) {
    logError('[Certificates] CERT_SIGNING_PRIVATE_KEY/CERT_SIGNING_PUBLIC_KEY not configured in production; refusing to issue an unsigned certificate.');
    res.status(503).json({ success: false, error: 'Certificate signing is not configured' });
    return true;
  }
  return false;
}

function findLevel(level) {
  return certificationLevels.find((l) => l.level === level);
}

// Best-effort: a graph-write failure should never block a real issuance
// that already succeeded, so this swallows its own errors.
async function recordCertificateInGraph(businessId, certificate) {
  try {
    const businessNodeId = await upsertBusinessNode(businessId);
    const certNodeId = await upsertNode('certificate', certificate.id, businessId, {
      level: certificate.level,
      issueDate: certificate.issueDate,
      expiryDate: certificate.expiryDate
    });
    await upsertEdge('certified_by', businessNodeId, certNodeId, { level: certificate.level });
  } catch (err) {
    logWarn('[Certificates] Failed to record certificate in business graph:', err.message);
  }
}

// POST /api/certificates/issue -- free (price === 0) tiers only.
router.post('/issue', requireAuthenticatedUser, async (req, res) => {
  try {
    const { level } = req.body || {};
    const levelDef = findLevel(level);
    if (!levelDef) {
      return res.status(400).json({ success: false, error: 'Invalid certification level' });
    }
    if (levelDef.price > 0) {
      return res.status(402).json({
        success: false,
        error: `${levelDef.name} requires payment -- use POST /api/certificates/purchase/initiate`
      });
    }

    if (refuseIfSigningNotConfiguredInProduction(res)) return;

    const business = await getOrCreateOwnBusiness(req.user.id);
    const certificate = await engine.issueCertificate(business.id, level);
    logInfo(`[Certificates] Issued free ${level} certificate for business ${business.id}`);
    maybeSendCertificateIssuedEmail(business.id, levelDef.name).catch((err) => logWarn('Certificate email notice:', err.message));
    recordCertificateInGraph(business.id, certificate);
    res.json({ success: true, certificate });
  } catch (err) {
    logWarn('[Certificates] /issue failed:', err.message);
    res.status(400).json({ success: false, error: err.message });
  }
});

// POST /api/certificates/purchase/initiate -- paid tiers, real Payfast redirect.
router.post('/purchase/initiate', requireAuthenticatedUser, async (req, res) => {
  try {
    const { level, agencyId } = req.body || {};
    const levelDef = findLevel(level);
    if (!levelDef) {
      return res.status(400).json({ success: false, error: 'Invalid certification level' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    // Re-verify requirements server-side -- the client's own readiness
    // display is informational only and is never trusted for the actual
    // gate.
    const eligible = await engine.verifyRequirements(business.id, level);
    if (!eligible) {
      return res.status(400).json({ success: false, error: `Requirements not met for ${levelDef.name} level` });
    }

    if (levelDef.price <= 0) {
      // MEMBER (or any future zero-cost tier) routed here by mistake --
      // issue directly instead of building a R0 Payfast charge.
      if (refuseIfSigningNotConfiguredInProduction(res)) return;
      const certificate = await engine.issueCertificate(business.id, level);
      maybeSendCertificateIssuedEmail(business.id, levelDef.name).catch((err) => logWarn('Certificate email notice:', err.message));
      recordCertificateInGraph(business.id, certificate);
      return res.json({ success: true, free: true, certificate });
    }

    // No client-supplied subscription-tier discount is honored here: there
    // is no real server-side subscription-tier record to check it against,
    // so trusting one (as the old CertificationRevenue.ts client code did)
    // would let anyone claim a fake "Enterprise tier" discount for a free
    // or heavily discounted certificate. Always charge the full listed
    // price until a real subscription system exists.
    const purchaseId = `certpurch-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    // 20% agency commission on the real, full-price charge -- matches the
    // rate CertificationRevenue.ts previously applied client-side, but now
    // only ever gets credited after a real confirmed payment (see the ITN
    // handler below), not the instant it's requested.
    const agencyCommission = agencyId ? Math.round(levelDef.price * 0.2 * 100) / 100 : null;

    const { error: insertErr } = await supabase.from('certificate_purchases').insert({
      id: purchaseId,
      business_id: business.id,
      level,
      amount: levelDef.price,
      currency: 'ZAR',
      gateway: 'payfast',
      agency_id: agencyId || null,
      agency_commission: agencyCommission,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    if (insertErr) {
      logError('[Certificates] Failed to record pending purchase:', insertErr.message);
      return res.status(500).json({ success: false, error: 'Could not initialize payment' });
    }

    const payment = await paymentGateway.initializePayment({
      id: purchaseId,
      amount: levelDef.price,
      itemName: `SMME411 ${levelDef.name} Certification`,
      itemDescription: `Annual ${levelDef.name} business certification fee`,
      customerName: business.owner || business.name || business.business_name || 'SMME411 Trader',
      customerEmail: req.user.email || 'trader@smme411.co.za',
      paymentMethod: 'payfast'
    });

    logInfo(`[Certificates] Initiated Payfast purchase ${purchaseId} for business ${business.id} (${level}, R${levelDef.price})`);
    res.json({ success: true, redirectUrl: payment.paymentUrl, purchaseId, amount: levelDef.price });
  } catch (err) {
    logError('[Certificates] /purchase/initiate failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/certificates/payfast-itn -- public webhook, no auth (Payfast
// itself never sends a bearer token); trust is established entirely by the
// signature + merchant id + amount checks below.
router.post('/payfast-itn', async (req, res) => {
  try {
    const payload = req.body || {};
    logInfo('[Certificates ITN] Received Payfast notification:', payload);

    const isProduction = process.env.NODE_ENV === 'production';
    // '10000100' is Payfast's own public sandbox merchant ID -- only a safe
    // default outside production. In production, a missing env var must
    // fail closed rather than silently validate against the sandbox account.
    const expectedMerchantId = process.env.PAYFAST_MERCHANT_ID || (isProduction ? '' : '10000100');
    if (!expectedMerchantId) {
      logError('[Certificates ITN] PAYFAST_MERCHANT_ID is not configured; rejecting notification.');
      return res.status(503).send('Payment gateway not configured');
    }
    if (payload.merchant_id && payload.merchant_id.toString() !== expectedMerchantId.toString()) {
      logWarn(`[Certificates ITN] Merchant ID mismatch! Expected ${expectedMerchantId}, got ${payload.merchant_id}`);
      return res.status(400).send('Merchant ID mismatch');
    }

    if (!verifyPayfastSignature(payload)) {
      logWarn('[Certificates ITN] Signature verification failed; rejecting notification.');
      return res.status(400).send('Signature verification failed');
    }

    const { m_payment_id, payment_status, amount_gross } = payload;
    if (!m_payment_id) {
      return res.status(400).json({ success: false, error: 'Missing m_payment_id' });
    }

    const { data: purchase, error: fetchErr } = await supabase
      .from('certificate_purchases')
      .select('*')
      .eq('id', m_payment_id)
      .maybeSingle();

    if (fetchErr || !purchase) {
      logWarn(`[Certificates ITN] Unknown purchase reference: ${m_payment_id}`);
      return res.status(404).json({ success: false, error: 'Unknown purchase reference' });
    }

    // Idempotent: Payfast may retry ITN delivery.
    if (purchase.status === 'completed') {
      return res.status(200).send('OK');
    }

    // 'COMPLETE_STUB' used to also be accepted here as if it were a real
    // Payfast confirmation, in every environment -- but nothing in this
    // codebase (including PaymentGatewayService.simulateGatewayResponse,
    // which only ever produces 'COMPLETE'/'FAILED') actually sends that
    // value, so it had no legitimate caller at all. A crafted webhook POST
    // with a valid signature and payment_status: 'COMPLETE_STUB' would
    // silently mark a real certificate purchase as paid. Only Payfast's own
    // 'COMPLETE' is accepted now.
    if (payment_status !== 'COMPLETE') {
      await supabase.from('certificate_purchases').update({
        status: 'failed',
        gateway_reference: payload.pf_payment_id || null,
        updated_at: new Date().toISOString()
      }).eq('id', m_payment_id);
      logInfo(`[Certificates ITN] Payment not complete for ${m_payment_id} (status: ${payment_status})`);
      return res.status(200).send('OK');
    }

    // The signature proves this notification really came from Payfast, but
    // still confirm the amount actually paid matches what we charged for --
    // defense in depth against a leaked passphrase or a manipulated amount.
    if (Math.abs(Number(amount_gross) - Number(purchase.amount)) > 0.5) {
      logWarn(`[Certificates ITN] Amount mismatch for ${m_payment_id}: expected ${purchase.amount}, got ${amount_gross}`);
      return res.status(400).send('Amount mismatch');
    }

    // Re-verify requirements one more time at the moment of issuance --
    // business state may have changed since /purchase/initiate.
    const stillEligible = await engine.verifyRequirements(purchase.business_id, purchase.level);
    if (!stillEligible) {
      await supabase.from('certificate_purchases').update({
        status: 'failed',
        gateway_reference: payload.pf_payment_id || null,
        updated_at: new Date().toISOString()
      }).eq('id', m_payment_id);
      logWarn(`[Certificates ITN] Business ${purchase.business_id} no longer eligible for ${purchase.level} at payment time; refunds must be handled manually.`);
      return res.status(200).send('OK');
    }

    // Payment is confirmed real at this point -- do NOT mark the purchase
    // 'failed' just because signing isn't configured (that would require
    // the customer to pay again). Leave it 'pending' and respond with a
    // retryable error; Payfast redelivers ITNs that don't get a 200, so
    // once a real key is configured the next retry issues the certificate
    // normally.
    if (process.env.NODE_ENV === 'production' && !hasRealSigningKey()) {
      logError(`[Certificates ITN] CERT_SIGNING_PRIVATE_KEY/CERT_SIGNING_PUBLIC_KEY not configured in production; cannot issue a signed certificate for already-paid purchase ${m_payment_id}. Will retry on next Payfast ITN redelivery.`);
      return res.status(503).send('Certificate signing not configured');
    }

    // The read-based idempotency check above (purchase.status === 'completed')
    // guards against a REDELIVERED ITN (same payload, arriving minutes
    // apart, as Payfast's own retry behavior works), but is not atomic
    // against a genuinely concurrent delivery landing within the same
    // instant -- two such deliveries could both read status: 'pending'
    // before either writes 'completed', and both would then issue a
    // certificate below. Conditioning the update on status still being
    // 'pending' and checking it actually affected a row closes that gap:
    // whichever request's UPDATE commits first wins the claim, and the
    // loser's UPDATE affects zero rows since the status has already moved.
    const { data: claimedRows, error: claimErr } = await supabase.from('certificate_purchases').update({
      status: 'completed',
      gateway_reference: payload.pf_payment_id || null,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).eq('id', m_payment_id).eq('status', 'pending').select('id');

    if (claimErr) {
      logError(`[Certificates ITN] Could not claim purchase ${m_payment_id}:`, claimErr.message);
      return res.status(500).send('Could not record payment');
    }
    if (!claimedRows || claimedRows.length === 0) {
      logInfo(`[Certificates ITN] Purchase ${m_payment_id} already claimed by a concurrent ITN delivery; skipping duplicate certificate issuance.`);
      return res.status(200).send('OK');
    }

    const certificate = await engine.issueCertificate(purchase.business_id, purchase.level);
    logInfo(`[Certificates ITN] Issued ${purchase.level} certificate for business ${purchase.business_id} after confirmed Payfast payment (${m_payment_id}).`);
    maybeSendCertificateIssuedEmail(purchase.business_id, findLevel(purchase.level)?.name || purchase.level).catch((err) =>
      logWarn('Certificate email notice:', err.message)
    );
    recordCertificateInGraph(purchase.business_id, certificate);

    // Record the debit and, only now that payment is genuinely confirmed,
    // credit any referring agency's commission. This is a write-only audit
    // record of the Payfast fee charge, not a real wallet balance mutation
    // (the fee was already collected externally via Payfast) -- see
    // certificate_fee_ledger in 407_certificate_issuance_hardening.sql,
    // which this used to collide with wallets/wallet_transactions
    // (468_wallet_and_pos_sync.sql, the real backend-synced wallet) under
    // the same table name before being renamed.
    await supabase.from('certificate_fee_ledger').insert({
      id: `cert-tx-${Date.now()}`,
      business_id: purchase.business_id,
      amount: -Number(purchase.amount),
      type: 'debit',
      category: 'Certification Fee',
      status: 'cleared',
      reference: `SMME411 ${purchase.level.toUpperCase()} Cert`,
      description: `Annual subscription fee for ${purchase.level.toUpperCase()}`,
      timestamp: new Date().toISOString()
    });

    // purchase.agency_id/agency_commission are informational only here.
    // This used to also try to live-credit an "agency_partners" row and
    // insert into a nonexistent "agency_commissions" table -- both dead
    // code paths that predated 409_agency_partners_and_referrals.sql (which
    // now creates a *real* agency_partners table with its own `commission`
    // column meaning something different: a partner's admin-set per-referral
    // rate, not a running balance). Mutating it from here would have both
    // used the wrong column semantics and trusted a client-supplied agencyId
    // with no verified relationship to this sale. Real agency commission
    // now only ever flows through backend/routes/partners.js, which
    // computes it from a verified partner_referrals row -- this purchase
    // flow does not attempt to duplicate that.
    if (purchase.agency_id && purchase.agency_commission) {
      logInfo(`[Certificates ITN] Purchase ${m_payment_id} references agency ${purchase.agency_id} (R${purchase.agency_commission}) -- recorded for audit only; no live commission system is wired to certificate purchases.`);
    }

    res.status(200).send('OK');
  } catch (err) {
    logError('[Certificates ITN] Error processing notification:', err.message);
    res.status(500).send('Internal Server Error');
  }
});

// GET /api/certificates/purchase/:id -- lets the frontend poll a pending
// purchase's status after returning from Payfast, scoped to the caller's
// own business.
router.get('/purchase/:id', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data: purchase } = await supabase
      .from('certificate_purchases')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!purchase || purchase.business_id !== business.id) {
      return res.status(404).json({ success: false, error: 'Purchase not found' });
    }

    res.json({ success: true, status: purchase.status, level: purchase.level, amount: purchase.amount });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as certificateRoutes };

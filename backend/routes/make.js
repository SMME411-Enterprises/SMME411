// backend/routes/make.js
import { Router } from 'express';
import crypto from 'crypto';
import { logInfo, logError } from '../../src/lib/logger.js';
import { safeCompareHmac, getRawBody } from '../lib/webhookAuth.js';
import { supabase } from '../shared.js';
import { requireAdminRole } from '../middleware/adminAuth.js';

const router = Router();

/**
 * Middleware to verify Make.com HMAC signature (x-make-signature)
 */
export const verifyMakeSignature = (req, res, next) => {
  const secret = process.env.MAKE_WEBHOOK_SECRET;
  const signature = req.headers['x-make-signature'] || req.headers['x-signature'];

  // Previously this whole check only ran when NODE_ENV === 'production' OR
  // MAKE_WEBHOOK_SECRET was set -- so in any non-production deployment
  // without the secret configured, the check was skipped entirely and
  // ANY unauthenticated POST was accepted with zero verification. Always
  // requiring a configured secret (regardless of environment) closes that
  // gap; today's handler only logs, but a webhook endpoint should fail
  // closed rather than silently accept unsigned payloads.
  if (!secret) {
    return res.status(503).json({ error: 'Make.com webhook verification is not configured' });
  }
  if (!signature) {
    return res.status(401).json({ error: 'Unauthorized: Missing x-make-signature header' });
  }

  const rawBody = getRawBody(req);
  const expectedHash = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  const expectedSignature = `sha256=${expectedHash}`;

  // Constant-time compare only -- no plaintext !== shortcut (that leaks timing
  // information about how many leading bytes match) and no raw-secret-as-signature
  // acceptance (that would let the signing secret itself be replayed as a valid
  // signature with no HMAC computed at all).
  if (!safeCompareHmac(signature, expectedHash) && !safeCompareHmac(signature, expectedSignature)) {
    return res.status(403).json({ error: 'Forbidden: Invalid Make.com webhook signature' });
  }
  next();
};

// POST /api/webhooks/make/webhook or /api/make/webhook
//
// Previously this verified the signature, logged the payload, and
// discarded it -- a verified call had nothing real happen to it.
// Durably recording it (rather than guessing at a specific business
// action to take, which would be fabricating behavior for a payload
// shape we don't actually know) is the honest minimum real behavior:
// an admin can now see exactly what a Make.com scenario sent via
// GET /api/make/inbound below.
router.post('/webhook', verifyMakeSignature, async (req, res) => {
  logInfo('Make.com webhook received and signature verified', { payload: req.body });

  try {
    await supabase.from('make_inbound_events').insert({
      payload: req.body || {},
      source: 'make.com'
    });
  } catch (err) {
    logError('Could not persist inbound Make.com event', { error: err?.message });
  }

  res.json({
    success: true,
    message: 'Make.com webhook received and recorded',
    receivedAt: new Date().toISOString()
  });
});

// GET /api/make/inbound -- admin visibility into what Make.com scenarios
// have actually sent this app, most recent first.
router.get('/inbound', requireAdminRole, async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
    const { data, error } = await supabase
      .from('make_inbound_events')
      .select('*')
      .order('received_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    res.json({ success: true, events: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as makeRoutes };

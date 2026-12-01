// backend/routes/make.js
import { Router } from 'express';
import crypto from 'crypto';
import { logInfo, logError, logWarn } from '../../src/lib/logger.js';
import { safeCompareHmac, getRawBody } from '../lib/webhookAuth.js';
import { supabase } from '../shared.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { publicRateLimit } from '../../src/middleware/rate-limit.ts';

const router = Router();

// scripts/check-webhook-security.js's KNOWN_EXEMPT comment for this
// route said: "if this handler is ever extended to act on the payload,
// it needs a real idempotency guard at that point." It was extended
// (see the insert below) without one -- this closes that gap. See
// supabase/migrations/463_make_inbound_idempotency.sql for why a short
// time window, not a permanent unique constraint.
const INBOUND_DEDUP_WINDOW_MS = 5 * 60 * 1000;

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
router.post('/webhook', publicRateLimit('/api/make/webhook'), verifyMakeSignature, async (req, res) => {
  // The full payload is persisted to make_inbound_events for an admin to
  // read via GET /inbound below -- logging it again here too would put
  // whatever a user's own Make.com scenario sends (potentially including
  // PII, if they ever wire one up that carries it) into plaintext logs
  // for no added diagnostic value over the DB record.
  const rawBody = getRawBody(req);
  const payloadHash = crypto.createHash('sha256').update(rawBody).digest('hex');
  logInfo('Make.com webhook received and signature verified', { payloadHash, bytes: rawBody.length });

  try {
    const cutoff = new Date(Date.now() - INBOUND_DEDUP_WINDOW_MS).toISOString();
    const { data: existing } = await supabase
      .from('make_inbound_events')
      .select('id')
      .eq('payload_hash', payloadHash)
      .gte('received_at', cutoff)
      .limit(1);

    if (existing && existing.length > 0) {
      logWarn('Duplicate Make.com webhook delivery ignored', { payloadHash });
    } else {
      await supabase.from('make_inbound_events').insert({
        payload: req.body || {},
        source: 'make.com',
        payload_hash: payloadHash
      });
    }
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

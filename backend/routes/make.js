// backend/routes/make.js
import { Router } from 'express';
import crypto from 'crypto';
import { logInfo, logError } from '../../src/lib/logger.js';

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

  const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  const expectedHash = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  const expectedSignature = `sha256=${expectedHash}`;

  // Constant-time compare only -- no plaintext !== shortcut (that leaks timing
  // information about how many leading bytes match) and no raw-secret-as-signature
  // acceptance (that would let the signing secret itself be replayed as a valid
  // signature with no HMAC computed at all). Matches payments.js's safeCompare.
  const safeCompare = (a, b) => {
    if (!a || !b) return false;
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  };

  if (!safeCompare(signature, expectedHash) && !safeCompare(signature, expectedSignature)) {
    return res.status(403).json({ error: 'Forbidden: Invalid Make.com webhook signature' });
  }
  next();
};

// POST /api/webhooks/make/webhook or /api/make/webhook
router.post('/webhook', verifyMakeSignature, (req, res) => {
  logInfo('Make.com webhook received and signature verified', { payload: req.body });
  res.json({
    success: true,
    message: 'Make.com webhook processed successfully',
    receivedAt: new Date().toISOString()
  });
});

export { router as makeRoutes };

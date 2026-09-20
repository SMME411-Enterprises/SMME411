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

  if (process.env.NODE_ENV === 'production' || process.env.MAKE_WEBHOOK_SECRET) {
    if (!signature) {
      return res.status(401).json({ error: 'Unauthorized: Missing x-make-signature header' });
    }
    if (!secret) {
      return res.status(500).json({ error: 'Server misconfiguration: MAKE_WEBHOOK_SECRET missing' });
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

// backend/routes/trust/payments.js
import { Router } from 'express';
import crypto from 'crypto';
import { supabase } from '../../shared.js';
import { runSql } from '../../db/sqlite.js';
import { logInfo, logWarn, logError } from '../../../src/lib/logger.js';
import { TRUST_PRICING, calculateRevenueProjection } from '../../../src/lib/pricing/trust-pricing.js';
import { requireAuthenticatedUser } from '../../middleware/adminAuth.js';

const router = Router();

// GET /api/trust/pricing -- canonical price list for verifications/certificates/membership/bundles
router.get('/pricing', (req, res) => {
  res.json({ success: true, pricing: TRUST_PRICING });
});

// GET /api/trust/pricing/projection?businesses=5000&averagePrice=500
router.get('/pricing/projection', (req, res) => {
  const businesses = req.query.businesses ? Number(req.query.businesses) : undefined;
  const averagePrice = req.query.averagePrice ? Number(req.query.averagePrice) : undefined;
  res.json({ success: true, projection: calculateRevenueProjection(businesses, averagePrice) });
});

// None of the four payment-initiation routes below ever call a real
// gateway -- they always returned a fabricated checkout URL/reference and
// (worse) an unconditional `verified: true` for /eft/verify-reference
// regardless of input, indistinguishable from a real integration. No
// Paystack/Ozow/DebiCheck credentials exist anywhere in this codebase, so
// wiring a real provider is out of scope here; instead these now fail
// closed in production and clearly label themselves as simulation
// elsewhere, matching the pattern already used for ID verification
// (backend/routes/trust/verification.js) and CRM AI recommendations.
const isProduction = process.env.NODE_ENV === 'production';

router.post('/payments/paystack/initialize', requireAuthenticatedUser, (req, res) => {
  if (isProduction) {
    return res.status(503).json({ success: false, error: 'Paystack payments are not configured for production.' });
  }
  const { email, amount, packType } = req.body;
  res.json({
    success: true,
    simulated: true,
    data: {
      authorization_url: `https://checkout.paystack.com/test-verify-auth-${Math.random().toString(36).substring(2, 11)}`,
      reference: `SIMULATED-PAYSTACK-REF-${Date.now()}`
    }
  });
});

router.post('/payments/ozow/initialize', requireAuthenticatedUser, (req, res) => {
  if (isProduction) {
    return res.status(503).json({ success: false, error: 'Ozow payments are not configured for production.' });
  }
  const { amount, businessId, accountId } = req.body;
  const reference = accountId ? `OZOW-VERIFY-${accountId}-${Date.now()}` : `OZOW-PAY-${Date.now()}`;
  res.json({
    success: true,
    simulated: true,
    url: `https://pay.ozow.com/test-auth-${Math.random().toString(36).substring(2, 11)}?ref=${reference}&businessId=${businessId}`
  });
});

router.post('/payments/eft/verify-reference', requireAuthenticatedUser, (req, res) => {
  if (isProduction) {
    return res.status(503).json({ success: false, error: 'EFT reference verification is not configured for production.' });
  }
  const { reference } = req.body;
  res.json({ success: true, simulated: true, verified: true, reference });
});

router.post('/payments/debicheck/initiate', requireAuthenticatedUser, (req, res) => {
  if (isProduction) {
    return res.status(503).json({ success: false, error: 'DebiCheck mandates are not configured for production.' });
  }
  const { mandateId } = req.body;
  res.json({ success: true, simulated: true, mandateId, status: 'initiated' });
});

// Secure Ozow Callback and webhook with signature verification!
router.post('/payments/ozow/notify', async (req, res) => {
  try {
    const payload = req.body || {};
    logInfo('[Ozow Webhook] Received notification:', payload);

    // No hardcoded fallback key -- a committed literal here would let
    // anyone who reads this repo forge a valid signature. Without a real
    // OZOW_PRIVATE_KEY configured, there is no legitimate way to verify a
    // webhook call, so it must fail closed rather than fall back to a
    // guessable secret.
    const privateKey = process.env.OZOW_PRIVATE_KEY;
    if (!privateKey) {
      logWarn('[Ozow Webhook] OZOW_PRIVATE_KEY is not configured; rejecting webhook.');
      return res.status(503).send('Ozow webhook verification is not configured');
    }

    // Validate signature
    const isVerified = (() => {
      const siteCode = payload.SiteCode || payload.siteCode || '';
      const transactionId = payload.TransactionId || payload.transactionId || '';
      const transactionReference = payload.TransactionReference || payload.transactionReference || payload.reference || '';
      const amount = payload.Amount || payload.amount || '';
      const status = payload.Status || payload.status || '';
      const subStatus = payload.SubStatus || payload.subStatus || '';
      const netAmount = payload.NetAmount || payload.netAmount || '';
      const bankName = payload.BankName || payload.bankName || '';
      const accountName = payload.AccountName || payload.accountName || '';
      const accountNumber = payload.AccountNumber || payload.accountNumber || '';
      const optional1 = payload.Optional1 || payload.optional1 || '';
      const optional2 = payload.Optional2 || payload.optional2 || '';
      const optional3 = payload.Optional3 || payload.optional3 || '';
      const optional4 = payload.Optional4 || payload.optional4 || '';
      const optional5 = payload.Optional5 || payload.optional5 || '';
      const currencyCode = payload.CurrencyCode || payload.currencyCode || '';
      const isTest = payload.IsTest !== undefined ? payload.IsTest : (payload.isTest !== undefined ? payload.isTest : '');
      const statusMessage = payload.StatusMessage || payload.statusMessage || '';
      const incomingHash = payload.Hash || payload.hash || '';

      if (!incomingHash) return false;

      // Ozow Standard Notification Hash Formats:
      // Primary Format: SiteCode + TransactionId + TransactionReference + Amount + Status + SubStatus + Optional1 + Optional2 + Optional3 + Optional4 + Optional5 + CurrencyCode + IsTest + StatusMessage + PrivateKey
      const formatPrimary = (
        siteCode +
        transactionId +
        transactionReference +
        amount +
        status +
        subStatus +
        optional1 +
        optional2 +
        optional3 +
        optional4 +
        optional5 +
        currencyCode +
        isTest +
        statusMessage +
        privateKey
      ).toLowerCase();

      // Alternate Bank Details Format: TransactionId + SiteCode + TransactionReference + Amount + Status + SubStatus + NetAmount + BankName + AccountName + AccountNumber + PrivateKey
      const formatBank = (
        transactionId +
        siteCode +
        transactionReference +
        amount +
        status +
        subStatus +
        netAmount +
        bankName +
        accountName +
        accountNumber +
        privateKey
      ).toLowerCase();

      const hash1 = crypto.createHash('sha512').update(formatPrimary).digest('hex').toLowerCase();
      const hash2 = crypto.createHash('sha512').update(formatBank).digest('hex').toLowerCase();
      const targetHash = incomingHash.toLowerCase();

      const safeCompare = (a, b) => {
        if (!a || !b) return false;
        const bufA = Buffer.from(a);
        const bufB = Buffer.from(b);
        if (bufA.length !== bufB.length) return false;
        return crypto.timingSafeEqual(bufA, bufB);
      };

      return safeCompare(hash1, targetHash) || safeCompare(hash2, targetHash);
    })();
    
    if (!isVerified) {
      logWarn('[Ozow Webhook] Hash signature verification failed!');
      return res.status(400).send('Signature verification failed');
    }
    
    const TransactionReference = payload.TransactionReference || payload.transactionReference || payload.reference;
    const Status = payload.Status || payload.status;
    
    // If it is a bank account verification, verify the account!
    if (TransactionReference && TransactionReference.startsWith('OZOW-VERIFY-')) {
      const parts = TransactionReference.split('-');
      const accountId = parts[2]; // OZOW-VERIFY-acc_id-timestamp
      
      if (Status === 'Complete' || Status === 'COMPLETE' || Status === 'Success') {
        logInfo(`[Ozow Webhook] Bank Account Ownership Verified via EFT payment for ID: ${accountId}`);
        
        // Update in-memory bankAccounts store if present
        if (global.bankAccounts) {
          Object.keys(global.bankAccounts).forEach(bizId => {
            const acc = global.bankAccounts[bizId].find(a => a.id === accountId);
            if (acc) {
              acc.verification_status = 'verified';
              acc.micro_deposit_verified = true;
              acc.verified_at = new Date().toISOString();
              logInfo(`[Ozow Webhook] Marked account ${accountId} as verified for business ${bizId}`);
            }
          });
        }

        // Update persistent table
        try {
          await runSql("UPDATE bank_accounts SET verification_status = 'verified' WHERE id = ?", [accountId]);
        } catch (sqErr) {
          logError('[Ozow Webhook] Local store update error:', sqErr);
        }
        
        // Also update Supabase database table if active
        try {
          const { error } = await supabase
            .from('bank_accounts')
            .update({
              verification_status: 'verified',
              verified_at: new Date().toISOString()
            })
            .eq('id', accountId);
          if (error) {
            logError('[Ozow Webhook] Supabase update error:', error);
          }
        } catch (dbErr) {
          logError('[Ozow Webhook] DB error updating bank_accounts:', dbErr);
        }
      }
    }
    
    res.json({ success: true, message: 'Notification received and processed' });
  } catch (error) {
    logError('[Ozow Webhook] Internal server error:', error);
    res.status(500).json({ success: false, error: 'Internal processing error' });
  }
});

export { router as paymentsRoutes };

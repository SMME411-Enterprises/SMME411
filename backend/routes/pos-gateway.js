// backend/routes/pos-gateway.js
//
// Real "Pay by Link/QR" checkout for the POS (src/lib/commerce/POSEngine.ts),
// wired to the same real Payfast integration already proven end-to-end for
// certificate purchases (backend/routes/certificates.js). POSEngine's
// existing 'card'/'mobile' payment methods stay as-is (they honestly model
// a trader who already has their own card machine / mobile money app --
// settlement genuinely already happened on that external channel by the
// time they record the sale here). This adds a distinct 'gateway_link'
// method for a trader who does NOT have their own card machine: this app
// itself becomes the payment channel, so unlike the other methods, the
// local transaction stays 'pending' until Payfast's own signed ITN webhook
// confirms the money actually arrived -- there is no "trust the client"
// shortcut here, because there's no external channel to defer to.

import { Router } from 'express';
import crypto from 'crypto';
import { supabase } from '../shared.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { PaymentGatewayService } from '../../src/lib/revenue/PaymentGateways.ts';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';

const router = Router();
const paymentGateway = new PaymentGatewayService();

// Same real Payfast ITN signature algorithm as backend/routes/certificates.js
// and backend/routes/sponsors.js -- Payfast's own documented scheme.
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
  return !!params.signature && calculatedSignature === params.signature;
}

// POST /api/pos-gateway/initiate -- starts a real Payfast payment link for
// one POS sale. The amount is whatever the trader's own basket totalled
// client-side (POSEngine already computes 15% VAT correctly); this route
// doesn't re-derive it from a product catalogue because the POS basket is
// per-device and not itself synced to any backend table.
router.post('/initiate', requireAuthenticatedUser, async (req, res) => {
  try {
    const { amount, localTransactionId } = req.body || {};
    const amountNum = Number(amount);
    if (!localTransactionId || !amountNum || amountNum <= 0) {
      return res.status(400).json({ success: false, error: 'localTransactionId and a positive amount are required' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);
    const paymentId = `pos-pay-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;

    const { error: insertErr } = await supabase.from('pos_gateway_payments').insert({
      id: paymentId,
      business_id: business.id,
      local_transaction_id: localTransactionId,
      amount: amountNum,
      currency: 'ZAR',
      gateway: 'payfast',
      status: 'pending'
    });
    if (insertErr) {
      logError('[POS Gateway] Failed to record pending payment:', insertErr.message);
      return res.status(500).json({ success: false, error: 'Could not initialize payment' });
    }

    const payment = await paymentGateway.initializePayment({
      id: paymentId,
      amount: amountNum,
      itemName: 'SMME411 POS Sale',
      itemDescription: `In-store purchase (ref ${localTransactionId})`,
      customerName: business.business_name || business.name || 'SMME411 Customer',
      customerEmail: req.user.email || 'customer@smme411.co.za',
      paymentMethod: 'payfast'
    });

    logInfo(`[POS Gateway] Initiated Payfast pay-by-link ${paymentId} for business ${business.id} (local tx ${localTransactionId}, R${amountNum})`);
    res.json({ success: true, redirectUrl: payment.paymentUrl, paymentId });
  } catch (err) {
    logError('[POS Gateway] /initiate failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/pos-gateway/payfast-itn -- public webhook, no auth (Payfast
// never sends a bearer token); trust comes entirely from the signature +
// merchant id + amount checks below, same as certificates.js/sponsors.js.
router.post('/payfast-itn', async (req, res) => {
  try {
    const payload = req.body || {};
    logInfo('[POS Gateway ITN] Received Payfast notification:', payload);

    const isProduction = process.env.NODE_ENV === 'production';
    // '10000100' is Payfast's own public sandbox merchant ID -- only a safe
    // default outside production. In production, a missing env var must
    // fail closed rather than silently validate against the sandbox account.
    const expectedMerchantId = process.env.PAYFAST_MERCHANT_ID || (isProduction ? '' : '10000100');
    if (!expectedMerchantId) {
      logError('[POS Gateway ITN] PAYFAST_MERCHANT_ID is not configured; rejecting notification.');
      return res.status(503).send('Payment gateway not configured');
    }
    if (payload.merchant_id && payload.merchant_id.toString() !== expectedMerchantId.toString()) {
      logWarn(`[POS Gateway ITN] Merchant ID mismatch! Expected ${expectedMerchantId}, got ${payload.merchant_id}`);
      return res.status(400).send('Merchant ID mismatch');
    }

    if (!verifyPayfastSignature(payload)) {
      logWarn('[POS Gateway ITN] Signature verification failed; rejecting notification.');
      return res.status(400).send('Signature verification failed');
    }

    const { m_payment_id, payment_status, amount_gross } = payload;
    if (!m_payment_id) {
      return res.status(400).json({ success: false, error: 'Missing m_payment_id' });
    }

    const { data: payment, error: fetchErr } = await supabase
      .from('pos_gateway_payments')
      .select('*')
      .eq('id', m_payment_id)
      .maybeSingle();

    if (fetchErr || !payment) {
      logWarn(`[POS Gateway ITN] Unknown payment reference: ${m_payment_id}`);
      return res.status(404).json({ success: false, error: 'Unknown payment reference' });
    }

    // Idempotent: Payfast may retry ITN delivery.
    if (payment.status === 'completed') {
      return res.status(200).send('OK');
    }

    // 'COMPLETE_STUB' used to also be accepted here as if it were a real
    // Payfast confirmation, in every environment -- but nothing in this
    // codebase (including PaymentGatewayService.simulateGatewayResponse,
    // which only ever produces 'COMPLETE'/'FAILED') actually sends that
    // value, so it had no legitimate caller at all. A crafted webhook POST
    // with a valid signature and payment_status: 'COMPLETE_STUB' would
    // silently mark a real POS sale as paid. Only Payfast's own 'COMPLETE'
    // is accepted now.
    if (payment_status !== 'COMPLETE') {
      await supabase.from('pos_gateway_payments').update({
        status: 'failed',
        gateway_reference: payload.pf_payment_id || null,
        updated_at: new Date().toISOString()
      }).eq('id', m_payment_id);
      logInfo(`[POS Gateway ITN] Payment not complete for ${m_payment_id} (status: ${payment_status})`);
      return res.status(200).send('OK');
    }

    if (Math.abs(Number(amount_gross) - Number(payment.amount)) > 0.5) {
      logWarn(`[POS Gateway ITN] Amount mismatch for ${m_payment_id}: expected ${payment.amount}, got ${amount_gross}`);
      return res.status(400).send('Amount mismatch');
    }

    await supabase.from('pos_gateway_payments').update({
      status: 'completed',
      gateway_reference: payload.pf_payment_id || null,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).eq('id', m_payment_id);

    logInfo(`[POS Gateway ITN] Confirmed real payment for local POS transaction ${payment.local_transaction_id} (${m_payment_id}, R${payment.amount})`);
    res.status(200).send('OK');
  } catch (err) {
    logError('[POS Gateway ITN] Error processing notification:', err.message);
    res.status(500).send('Internal Server Error');
  }
});

// GET /api/pos-gateway/status/:localTransactionId -- the trader's device
// polls this after showing the customer the payment link/QR, to learn
// whether Payfast has actually confirmed the money arrived yet.
router.get('/status/:localTransactionId', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data: payment } = await supabase
      .from('pos_gateway_payments')
      .select('*')
      .eq('local_transaction_id', req.params.localTransactionId)
      .eq('business_id', business.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!payment) {
      return res.status(404).json({ success: false, error: 'No gateway payment found for this transaction' });
    }

    res.json({ success: true, status: payment.status, amount: Number(payment.amount), paymentId: payment.id });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/pos-gateway/transactions -- real per-business Payfast "Pay by
// Link" summary for the Distribution Channels dashboard, scoped the same
// way as /status/:localTransactionId above. POSEngine's 'card'/'mobile'
// sales never touch this table (they settle on an external channel the
// trader already owns), so this intentionally reports only the
// gateway_link rail this table actually tracks.
router.get('/transactions', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: payments, error } = await supabase
      .from('pos_gateway_payments')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }

    const completed = (payments || []).filter(p => p.status === 'completed');
    res.json({
      success: true,
      payments: payments || [],
      summary: {
        totalPayments: (payments || []).length,
        completedPayments: completed.length,
        totalVolume: completed.reduce((sum, p) => sum + Number(p.amount || 0), 0)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as posGatewayRoutes };

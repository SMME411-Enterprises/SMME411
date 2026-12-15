// backend/routes/pos-transactions.js
//
// Real backend for POS sales history. src/lib/commerce/POSEngine.ts used
// to keep every transaction in browser localStorage only -- a trader
// using the POS from a phone and a tablet got two entirely separate
// sales histories, and clearing site data (or switching devices)
// permanently wiped the trader's whole sales history with no
// server-side recovery path. pos_transactions (468_wallet_and_pos_sync.sql)
// is the real durable store; this is the only way any of it is ever
// written now. (Payfast's own gateway-link payment flow stays in
// backend/routes/pos-gateway.js, which this route's ITN handler also
// updates -- see the comment on PATCH /:id/gateway-status below.)
import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { logError } from '../../src/lib/logger.js';

const router = Router();
router.use(requireAuthenticatedUser);

function serializeTransaction(row) {
  return {
    id: row.id,
    items: row.items || [],
    subtotal: Number(row.subtotal),
    tax: Number(row.tax),
    total: Number(row.total),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    gatewayPaymentId: row.gateway_payment_id || undefined,
    customerName: row.customer_name || undefined,
    createdAt: row.created_at,
    completedAt: row.completed_at || undefined
  };
}

router.get('/', async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const limit = Math.min(Math.max(Number(req.query.limit) || 200, 1), 1000);

    const { data, error } = await supabase
      .from('pos_transactions')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);

    res.json({ success: true, transactions: (data || []).map(serializeTransaction) });
  } catch (err) {
    logError('[POS Transactions] GET / failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Creates a real POS transaction row. subtotal/tax/total are computed
// server-side from the submitted items (same 15% VAT rule the client used
// to apply alone) rather than trusted verbatim from the request body.
//
// x-idempotency-key (src/lib/api/APIClient.ts's offline queue attaches one
// to every queued mutating request, stable across every retry of that
// same logical action): a sale recorded while offline can be sent, have
// its row written, and then lose the response on a flaky reconnect --
// the client then resubmits, with no way of knowing the first attempt
// actually succeeded. Checking for an existing row with the same
// (business_id, idempotency_key) pair first means a retried submission
// returns the original sale instead of recording it twice.
router.post('/', async (req, res) => {
  try {
    const { items, paymentMethod, customerName } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Transaction basket cannot be empty.' });
    }
    const validMethods = ['cash', 'card', 'mobile', 'wallet', 'credit', 'gateway_link'];
    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({ success: false, error: `paymentMethod must be one of ${validMethods.join(', ')}` });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);
    const idempotencyKey = req.get('x-idempotency-key') || null;

    if (idempotencyKey) {
      const { data: existing, error: existingError } = await supabase
        .from('pos_transactions')
        .select('*')
        .eq('business_id', business.id)
        .eq('idempotency_key', idempotencyKey)
        .maybeSingle();
      if (existingError) throw new Error(existingError.message);
      if (existing) {
        return res.json({ success: true, transaction: serializeTransaction(existing), deduplicated: true });
      }
    }

    const subtotal = items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0);
    const tax = Math.round(subtotal * 0.15 * 100) / 100;
    const total = subtotal + tax;

    // Settlement status depends on the method -- see POSEngine.createTransaction's
    // own comment for the full reasoning (cash/card/mobile/wallet settle on a
    // channel outside this app at the moment the trader records the sale;
    // credit is an IOU; gateway_link waits for Payfast's own webhook).
    const isPending = paymentMethod === 'credit' || paymentMethod === 'gateway_link';

    const row = {
      id: `TX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      business_id: business.id,
      items,
      subtotal,
      tax,
      total,
      payment_method: paymentMethod,
      payment_status: isPending ? 'pending' : 'completed',
      customer_name: customerName || 'Walk-In Customer',
      completed_at: isPending ? null : new Date().toISOString(),
      idempotency_key: idempotencyKey
    };

    const { data, error } = await supabase.from('pos_transactions').insert(row).select('*').single();
    if (error) {
      // A race between two near-simultaneous retries of the same queued
      // sale (both missed the maybeSingle() check above) hits the unique
      // index from 498_pos_transactions_idempotency.sql instead of
      // creating a duplicate -- treat that the same as finding it above.
      if (idempotencyKey && error.code === '23505') {
        const { data: raceWinner, error: raceError } = await supabase
          .from('pos_transactions')
          .select('*')
          .eq('business_id', business.id)
          .eq('idempotency_key', idempotencyKey)
          .maybeSingle();
        if (!raceError && raceWinner) {
          return res.json({ success: true, transaction: serializeTransaction(raceWinner), deduplicated: true });
        }
      }
      throw new Error(error.message);
    }

    res.json({ success: true, transaction: serializeTransaction(data) });
  } catch (err) {
    logError('[POS Transactions] POST / failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Records the Payfast payment id once a gateway_link checkout is
// initiated (backend/routes/pos-gateway.js POST /initiate) -- scoped to
// the caller's own business so one trader can't attach a payment id to
// another's transaction.
router.post('/:id/gateway-payment-id', async (req, res) => {
  try {
    const { gatewayPaymentId } = req.body || {};
    if (!gatewayPaymentId) {
      return res.status(400).json({ success: false, error: 'gatewayPaymentId is required' });
    }
    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data, error } = await supabase
      .from('pos_transactions')
      .update({ gateway_payment_id: gatewayPaymentId })
      .eq('id', req.params.id)
      .eq('business_id', business.id)
      .select('*')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return res.status(404).json({ success: false, error: 'Transaction not found' });

    res.json({ success: true, transaction: serializeTransaction(data) });
  } catch (err) {
    logError('[POS Transactions] POST /:id/gateway-payment-id failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as posTransactionsRoutes };

// backend/routes/wallet.js
//
// Real backend for the digital wallet. src/lib/wallet/WalletEngine.ts used
// to run entirely on browser localStorage -- there was no backend table
// backing wallet balance or transaction history at all, so a trader using
// two devices got two separate, never-reconciled wallet balances, and
// clearing site data (or switching devices) permanently wiped it with no
// server-side recovery path. wallets/wallet_transactions
// (468_wallet_and_pos_sync.sql) are the real durable store; this is the
// only way any of it is ever written now.
import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { logWarn, logError } from '../../src/lib/logger.js';

const router = Router();
router.use(requireAuthenticatedUser);

// Lazily creates the caller's own wallet on first real use -- never on
// account creation, so a business that never touches the wallet/POS
// feature carries no dead row.
async function getOrCreateOwnWallet(businessId) {
  const { data: existing, error: findErr } = await supabase
    .from('wallets')
    .select('*')
    .eq('business_id', businessId)
    .maybeSingle();
  if (findErr) throw new Error(findErr.message);
  if (existing) return existing;

  const walletId = `W-${businessId.slice(0, 8)}`;
  const { data: created, error: insertErr } = await supabase
    .from('wallets')
    .insert({ id: walletId, business_id: businessId })
    .select('*')
    .single();
  if (insertErr) {
    // A concurrent first-touch from another request/device can race this
    // insert -- if it lost, the winner's row already exists; re-read it
    // rather than erroring out.
    if (insertErr.code === '23505') {
      const { data: raceWinner } = await supabase.from('wallets').select('*').eq('business_id', businessId).maybeSingle();
      if (raceWinner) return raceWinner;
    }
    throw new Error(insertErr.message);
  }
  return created;
}

function serializeWallet(wallet) {
  return {
    id: wallet.id,
    balance: Number(wallet.balance),
    currency: wallet.currency,
    status: wallet.status,
    createdAt: wallet.created_at,
    lastTransactionAt: wallet.updated_at
  };
}

router.get('/', async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const wallet = await getOrCreateOwnWallet(business.id);
    res.json({ success: true, wallet: serializeWallet(wallet), cashDrawerBalance: Number(wallet.cash_drawer_balance) });
  } catch (err) {
    logError('[Wallet] GET / failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/transactions', async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const wallet = await getOrCreateOwnWallet(business.id);
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);

    const { data, error } = await supabase
      .from('wallet_transactions')
      .select('*')
      .eq('wallet_id', wallet.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);

    res.json({
      success: true,
      transactions: (data || []).map((t) => ({
        id: t.id,
        walletId: t.wallet_id,
        type: t.type,
        amount: Number(t.amount),
        status: t.status,
        description: t.description,
        reference: t.reference,
        paymentMethod: t.payment_method || undefined,
        createdAt: t.created_at,
        completedAt: t.completed_at || undefined
      }))
    });
  } catch (err) {
    logError('[Wallet] GET /transactions failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Refuels the wallet. This balance gates real fulfillment elsewhere (POS
// checkout, wholesale purchase order settlement), so an "online gateway"
// deposit must not credit the balance before a real payment is actually
// confirmed -- no backend endpoint exists to receive a Payfast/Ozow
// webhook and credit THIS wallet on confirmed payment (the real path for
// an online top-up is PayFast's POS pay-by-link rail, pos-gateway.js, not
// a direct wallet credit), so this refuses rather than take credit for a
// payment nobody has actually verified. cash/eft stay self-attested and
// credit immediately, same as a trader logging cash already in their
// till on any point-of-sale system -- there's no gateway claim to be
// honest about there.
router.post('/deposit', async (req, res) => {
  try {
    const { amount, method } = req.body || {};
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      return res.status(400).json({ success: false, error: 'A positive deposit amount is required' });
    }
    if (!['eft', 'payfast', 'ozow', 'cash'].includes(method)) {
      return res.status(400).json({ success: false, error: "method must be one of 'eft', 'payfast', 'ozow', 'cash'" });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);
    const wallet = await getOrCreateOwnWallet(business.id);
    const isOnlineGateway = method === 'payfast' || method === 'ozow';

    if (isOnlineGateway) {
      const transaction = {
        id: `WTX-${Date.now()}-DEP`,
        wallet_id: wallet.id,
        business_id: business.id,
        type: 'deposit',
        amount: numAmount,
        status: 'failed',
        description: `Refuel Deposit via ${method.toUpperCase()} (not available)`,
        reference: `${method.toUpperCase()}-REF-${Math.floor(1000 + Math.random() * 9000)}`,
        payment_method: method
      };
      const { error: insertErr } = await supabase.from('wallet_transactions').insert(transaction);
      if (insertErr) logWarn('[Wallet] Could not record refused online deposit:', insertErr.message);
      return res.json({
        success: true,
        transaction: {
          id: transaction.id, walletId: wallet.id, type: 'deposit', amount: numAmount, status: 'failed',
          description: transaction.description, reference: transaction.reference, paymentMethod: method,
          createdAt: new Date().toISOString()
        },
        pending: true,
        message: `Online ${method === 'ozow' ? 'Ozow' : 'Payfast'} wallet top-ups aren't available yet -- no payment confirmation is connected. Please use a Cash or EFT deposit instead.`
      });
    }

    const { data: rpcData, error: rpcErr } = await supabase.rpc('apply_wallet_balance_delta', {
      p_wallet_id: wallet.id,
      p_delta: numAmount,
      p_allow_negative: true
    });
    if (rpcErr) throw new Error(rpcErr.message);

    const transaction = {
      id: `WTX-${Date.now()}-DEP`,
      wallet_id: wallet.id,
      business_id: business.id,
      type: 'deposit',
      amount: numAmount,
      status: 'completed',
      description: `Refuel Deposit via ${method.toUpperCase()}`,
      reference: `${method.toUpperCase()}-REF-${Math.floor(1000 + Math.random() * 9000)}`,
      payment_method: method,
      completed_at: new Date().toISOString()
    };
    const { error: insertErr } = await supabase.from('wallet_transactions').insert(transaction);
    if (insertErr) logWarn('[Wallet] Could not record completed deposit (balance already updated):', insertErr.message);

    res.json({
      success: true,
      transaction: {
        id: transaction.id, walletId: wallet.id, type: 'deposit', amount: numAmount, status: 'completed',
        description: transaction.description, reference: transaction.reference, paymentMethod: method,
        createdAt: new Date().toISOString(), completedAt: transaction.completed_at
      },
      newBalance: Number(rpcData)
    });
  } catch (err) {
    logError('[Wallet] POST /deposit failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Debits money from the digital wallet (e.g. for POS checkout or
// wholesale purchase order settlement). Atomic via apply_wallet_balance_delta
// -- two concurrent debits from two devices can't both succeed against a
// balance that only covers one of them.
router.post('/debit', async (req, res) => {
  try {
    const { amount, description } = req.body || {};
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      return res.status(400).json({ success: false, error: 'A positive debit amount is required' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);
    const wallet = await getOrCreateOwnWallet(business.id);

    const { data: rpcData, error: rpcErr } = await supabase.rpc('apply_wallet_balance_delta', {
      p_wallet_id: wallet.id,
      p_delta: -numAmount,
      p_allow_negative: false
    });
    if (rpcErr) {
      if (String(rpcErr.message || '').includes('insufficient_funds')) {
        return res.status(400).json({ success: false, error: `Insufficient funds inside your SMME411 wallet. Available: R${Number(wallet.balance).toFixed(2)}` });
      }
      throw new Error(rpcErr.message);
    }

    const transaction = {
      id: `WTX-${Date.now()}-DEB`,
      wallet_id: wallet.id,
      business_id: business.id,
      type: 'withdrawal',
      amount: -numAmount,
      status: 'completed',
      description: description || 'Wallet debit',
      reference: `DEB-${Date.now().toString().slice(-6)}`,
      completed_at: new Date().toISOString()
    };
    const { error: insertErr } = await supabase.from('wallet_transactions').insert(transaction);
    if (insertErr) logWarn('[Wallet] Could not record completed debit (balance already updated):', insertErr.message);

    res.json({
      success: true,
      transaction: {
        id: transaction.id, walletId: wallet.id, type: 'withdrawal', amount: -numAmount, status: 'completed',
        description: transaction.description, reference: transaction.reference,
        createdAt: new Date().toISOString(), completedAt: transaction.completed_at
      },
      newBalance: Number(rpcData)
    });
  } catch (err) {
    logError('[Wallet] POST /debit failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/cash-drawer', async (req, res) => {
  try {
    const { amount } = req.body || {};
    const numAmount = Number(amount);
    if (Number.isNaN(numAmount) || numAmount < 0) {
      return res.status(400).json({ success: false, error: 'A non-negative cash drawer amount is required' });
    }
    const business = await getOrCreateOwnBusiness(req.user.id);
    const wallet = await getOrCreateOwnWallet(business.id);

    const { error } = await supabase.from('wallets').update({ cash_drawer_balance: numAmount, updated_at: new Date().toISOString() }).eq('id', wallet.id);
    if (error) throw new Error(error.message);

    res.json({ success: true, cashDrawerBalance: numAmount });
  } catch (err) {
    logError('[Wallet] POST /cash-drawer failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Reconciles raw cash drawer with expected POS reports -- same logic
// WalletEngine.reconcileCash used to run entirely client-side.
router.post('/reconcile', async (req, res) => {
  try {
    const { expectedAmount, actualAmount } = req.body || {};
    const expected = Number(expectedAmount);
    const actual = Number(actualAmount);
    if (Number.isNaN(expected) || Number.isNaN(actual)) {
      return res.status(400).json({ success: false, error: 'expectedAmount and actualAmount are required' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);
    const wallet = await getOrCreateOwnWallet(business.id);

    const difference = actual - expected;
    const tolerance = 15; // R15 standard retail grace range for coins change leeway

    await supabase.from('wallets').update({ cash_drawer_balance: actual, updated_at: new Date().toISOString() }).eq('id', wallet.id);

    if (Math.abs(difference) <= tolerance) {
      return res.json({ success: true, status: 'matched', difference: 0, message: 'Physical drawer and digital sales logs matched perfectly within the tolerance limit.' });
    }

    const isOverage = difference > 0;
    const transaction = {
      id: `WTX-${Date.now()}-REC`,
      wallet_id: wallet.id,
      business_id: business.id,
      type: isOverage ? 'deposit' : 'withdrawal',
      amount: difference,
      status: 'completed',
      description: isOverage ? 'Cash Reconciliation Overage adjustment' : 'Cash discrepancy deficit (Shortage identified during count)',
      reference: `RECON-${isOverage ? 'OVER' : 'SHORT'}-${Date.now().toString().slice(-5)}`,
      completed_at: new Date().toISOString()
    };
    const { error: insertErr } = await supabase.from('wallet_transactions').insert(transaction);
    if (insertErr) logWarn('[Wallet] Could not record reconciliation adjustment:', insertErr.message);

    res.json({
      success: true,
      status: isOverage ? 'adjusted' : 'alert',
      difference,
      message: isOverage
        ? `Surplus of R${difference.toFixed(2)} identified. Recorded automatically as cashover adjustment.`
        : `WARNING: A shortage of R${Math.abs(difference).toFixed(2)} detected in the physical register. Under investigation.`
    });
  } catch (err) {
    logError('[Wallet] POST /reconcile failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as walletRoutes };

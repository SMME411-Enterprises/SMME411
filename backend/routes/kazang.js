// backend/routes/kazang.js
import { Router } from 'express';
import crypto from 'crypto';
import { supabase } from '../shared.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { TrustScoreEngine } from '../../src/lib/trust/TrustScoreEngine.js';
import { safeCompareHmac, getRawBody } from '../lib/webhookAuth.js';
import { maybeSendTrustScoreUpdateEmail } from '../lib/trust-score-notifications.js';
import { getFinancialTrustCentre } from '../../src/lib/financial/financial-trust-centre.js';
import { withRetry } from '../../src/lib/resilience/withRetry.ts';
import { integrationHealth } from '../../src/lib/resilience/integrationHealth.ts';

const router = Router();
const trustScoreEngine = new TrustScoreEngine();

// supabase.rpc() isn't wrapped by backend/shared.js's createSafeSupabaseClient
// proxy (that Proxy only intercepts .from() chains), so a transient
// connection error here throws straight out, unlike every other query in
// this file. Every wallet-balance call below goes through this instead of
// a bare supabase.rpc() so a brief Supabase blip during a real money debit/
// credit/rollback self-heals rather than failing the whole /vas/sell call.
async function applyKazangWalletBalanceDelta(params) {
  return withRetry(() => supabase.rpc('apply_kazang_wallet_balance_delta', params), {
    delaysMs: [300, 900]
  });
}

const isProductionEnv = process.env.NODE_ENV === 'production';

// renderKazangReceipt() interpolates cell/network/kazangRef -- which, on
// the pending-confirmation branch of GET /success, come straight from
// req.query with no DB round-trip to override them -- directly into an
// HTML response with no escaping. A crafted
// ?cell=<script>...</script> query string was reflected verbatim into
// the page, a real XSS vector. Same escaping convention already used in
// backend/config/email-templates.js.
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Same default used client-side (src/lib/kazang/kazang.service.ts) -- kept
// here too because the real-gateway call below now happens server-side,
// where KAZANG_API_KEY actually lives. A browser can never read that
// secret, so the old client-side "real API" branch could never fire in
// practice; only this backend can actually reach Kazang's live gateway.
const KAZANG_BASE_URL = process.env.KAZANG_BASE_URL || 'https://realtime.abc.co.zm:8443/KazangPaymentGateway/api/GateWay';

const VAS_SERVICE_TYPES = ['airtime', 'electricity', 'dstv', 'bill_payment', 'card_payment', 'cash_withdrawal', 'supplier_payment'];

// No real Kazang gateway is integrated anywhere in this codebase -- GET /pay
// below renders a self-contained mock terminal that manufactures its own
// "kazang_ref" and redirects to /success with no signature at all, so that
// unauthenticated GET carries no proof any money changed hands. In
// production, only a genuinely HMAC-signed POST /webhook (see below) may
// complete a transaction and credit a wallet/trust score; GET /success
// there only displays whatever state the webhook already reached.
//
// Matches the fail-closed pattern already established for Make.com/WhatsApp
// webhooks: always require a configured secret (not just in production),
// and use a constant-time compare rather than a plaintext !==.
function verifyKazangSignature(req) {
  const secret = process.env.KAZANG_WEBHOOK_SECRET;
  const headerSignature = req.headers['x-kazang-signature'];
  const signature = headerSignature || req.body?.signature;
  if (!secret) {
    return { ok: false, status: 503, error: 'Kazang webhook verification is not configured' };
  }
  if (!signature) {
    return { ok: false, status: 401, error: 'Unauthorized: Missing Kazang webhook signature' };
  }

  // When the signature arrives as its own header, every byte Express
  // received is exactly what was signed, so getRawBody() (the real bytes,
  // captured before JSON.parse ran) is provably correct. When it's
  // embedded in the body instead (a signature necessarily computed over
  // the payload WITHOUT itself in it, then inserted afterward), there is
  // no way to recover the sender's exact original byte layout from our
  // own re-parsed object -- re-serializing with the signature field
  // excluded remains the best available fallback for that case.
  const rawBody = headerSignature
    ? getRawBody(req)
    : (typeof req.body === 'string' ? req.body : JSON.stringify({ ...req.body, signature: undefined }));
  const expectedHash = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedSignature = `sha256=${expectedHash}`;

  if (!safeCompareHmac(signature, expectedHash) && !safeCompareHmac(signature, expectedSignature)) {
    return { ok: false, status: 403, error: 'Forbidden: Invalid Kazang webhook signature' };
  }
  return { ok: true };
}

// Shared by /success and /webhook, which used to independently re-implement this
// (with two different hardcoded fallback balances, 1450.50 vs 0). Also guards
// against crediting the same transaction twice: /success is reached by browser
// redirect (reloadable) and /webhook can retry, so without this a replay
// double-credits the wallet and re-awards trust points for one real sale.
async function completeKazangTransaction(id, { customerCell, customerNetwork, kazangRef }) {
  // The real Kazang gateway was only ever given our `client_reference` (see
  // POST /vas/sell's CreateTransaction call) and its own transaction id
  // (stored back on our row as `kazang_ref`) -- never our internal row
  // `id`. A real webhook callback's `transaction_id` field is therefore
  // more likely to echo one of those than our own primary key. Try all
  // three identifiers rather than assuming the webhook's field name maps
  // directly onto our internal id.
  let { data: tx, error: txError } = await supabase
    .from('kazang_transactions')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!tx && !txError) {
    // `id` is embedded directly into a raw PostgREST filter string here --
    // supabase-js's .or() takes that string as-is, with no parameterization
    // of its own. A comma/dot/paren in `id` (e.g. from a crafted
    // ?id=x,status.eq.completed callback) could widen or rewrite the
    // filter instead of just matching this one row. Real ids/refs are
    // always simple tokens (our own UUIDs, or "KZG-123456"-style refs),
    // so stripping anything outside that shape removes the injection
    // surface without rejecting any legitimate value.
    const safeId = String(id).replace(/[^A-Za-z0-9_-]/g, '');
    ({ data: tx, error: txError } = await supabase
      .from('kazang_transactions')
      .select('*')
      .or(`client_reference.eq.${safeId},kazang_ref.eq.${safeId}`)
      .maybeSingle());
  }

  if (txError) {
    console.error('Failed to look up Kazang transaction:', txError);
    throw new Error(`Kazang transaction lookup failed: ${txError.message}`);
  }

  if (!tx) {
    // No matching row anywhere -- this must never fall through to a
    // hardcoded demo business/amount (that would silently fabricate a
    // completed sale for the wrong business on every unrecognized
    // callback). Fail closed and let the caller return an honest error.
    throw new Error(`No Kazang transaction found matching identifier "${id}"`);
  }

  const businessId = tx.business_id;
  const amount = Number(tx.amount || 0);
  const commission = Number((amount * 0.05).toFixed(2));
  const txType = tx.transaction_type || 'airtime';

  if (tx?.status === 'completed') {
    // Already processed -- return the existing state instead of crediting again.
    const { data: existingWallet } = await supabase
      .from('kazang_wallets')
      .select('balance')
      .eq('business_id', businessId)
      .maybeSingle();
    return {
      businessId, amount, commission, txType,
      newBalance: Number(existingWallet?.balance || 0),
      nextScore: null,
      alreadyProcessed: true
    };
  }

  const updatedTx = {
    status: 'completed',
    customer_cell: customerCell || '0825550192',
    customer_network: customerNetwork || 'MTN',
    kazang_ref: kazangRef || `KZG-${Math.floor(100000 + Math.random() * 900000)}`,
    commission,
    completed_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  // Conditioned on status still not being 'completed' (not just matched on
  // id) and checked for an affected row, same claim-then-process pattern as
  // certificates.js/pos-gateway.js's Payfast ITN handlers -- without this,
  // a retried or genuinely concurrent webhook delivery for the same
  // transaction could both pass the `tx.status === 'completed'` check above
  // before either write lands, and both then credit the wallet commission
  // and award trust points a second time for one real sale. Matches on
  // `tx.id` (the row this function actually resolved above, possibly via
  // the client_reference/kazang_ref fallback) rather than the raw `id`
  // parameter, which may not be the row's real primary key in that case.
  const { data: claimedRows, error: updateError } = await supabase
    .from('kazang_transactions')
    .update(updatedTx)
    .eq('id', tx.id)
    .neq('status', 'completed')
    .select('id');

  if (updateError) {
    console.error('Failed to update Kazang transaction status:', updateError);
  }

  if (!updateError && (!claimedRows || claimedRows.length === 0)) {
    // Already claimed by a concurrent/retried delivery -- return the
    // now-current state instead of crediting the commission/trust points
    // a second time.
    const { data: existingWallet } = await supabase
      .from('kazang_wallets')
      .select('balance')
      .eq('business_id', businessId)
      .maybeSingle();
    return {
      businessId, amount, commission, txType,
      newBalance: Number(existingWallet?.balance || 0),
      nextScore: null,
      alreadyProcessed: true
    };
  }

  // Atomic, row-locked credit (apply_kazang_wallet_balance_delta,
  // 471_kazang_wallet_atomic_balance.sql) -- the previous read-then-write
  // (SELECT balance, add commission in JS, separate UPDATE/INSERT) let two
  // near-simultaneous distinct Kazang completions for the same business
  // race and silently lose one commission credit. p_allow_negative=true
  // because a commission credit is always a positive delta and must never
  // be blocked by the function's own insufficient-funds floor -- it also
  // creates the wallet row on first touch, starting at 0, same as the
  // replaced insert-if-missing branch.
  const { data: newBalanceRaw, error: creditErr } = await applyKazangWalletBalanceDelta({
    p_business_id: businessId,
    p_amount: commission,
    p_allow_negative: true
  });
  if (creditErr) {
    console.error('Failed to credit Kazang wallet commission:', creditErr.message);
  }
  const newBalance = Number(Number(newBalanceRaw ?? commission).toFixed(2));

  let nextScore = null;
  try {
    const { data: biz } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .maybeSingle();

    const currentScore = biz ? (biz.trust_score || biz.trustScore || 420) : 420;
    nextScore = Math.min(1000, currentScore + 5);

    if (biz) {
      await supabase
        .from('businesses')
        .update({ trust_score: nextScore, updated_at: new Date().toISOString() })
        .eq('id', businessId);
    }

    await supabase
      .from('trust_score_audit')
      .insert({
        business_id: businessId,
        component: 'platformActivity',
        points_added: 5,
        new_score: nextScore,
        reason: `Lesaka sale completed! ${txType.toUpperCase()} of R${amount} processed (Ref: ${updatedTx.kazang_ref})`,
        created_at: new Date().toISOString()
      });
  } catch (trustErr) {
    console.error('Failed to process trust points for Kazang transaction:', trustErr);
  }

  await updateKazangDailySummary(businessId);
  await mirrorKazangTransactionToFinancials(businessId, commission, txType, updatedTx.kazang_ref);

  return { businessId, amount, commission, txType, newBalance, nextScore, alreadyProcessed: false, kazangRef: updatedTx.kazang_ref };
}

// Banking Intelligence's real SQL function (calculate_financial_health,
// migration 033) has never had real data to compute over --
// financial_transactions had zero real write paths. A completed Kazang
// sale is real money moving for a real business, so mirroring it here
// gives that function its first real data source. Wrapped so a failure
// here can never break the real Kazang completion it's attached to.
async function mirrorKazangTransactionToFinancials(businessId, amount, txType, reference) {
  try {
    const financialTrustCentre = getFinancialTrustCentre();
    await financialTrustCentre.addTransaction(businessId, null, {
      amount,
      type: 'credit',
      description: `Lesaka ${txType} sale commission`,
      reference,
      category: 'kazang',
      transactionDate: new Date()
    });
  } catch (err) {
    console.error('[Kazang] Failed to mirror transaction into financial_transactions:', err.message);
  }
}

// Shared by completeKazangTransaction (real signed webhook / mock terminal
// demo flow) and POST /vas/sell below -- previously duplicated inline in
// just the first of those two call sites.
async function updateKazangDailySummary(businessId) {
  try {
    const dateStr = new Date().toISOString().split('T')[0];
    const { data: txs } = await supabase
      .from('kazang_transactions')
      .select('*')
      .eq('business_id', businessId)
      .eq('status', 'completed');

    if (!txs) return;

    const todayTxs = txs.filter(t => t.created_at && t.created_at.startsWith(dateStr));
    const totalAmount = todayTxs.reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const totalCommission = todayTxs.reduce((sum, t) => sum + Number(t.commission || 0), 0);
    const byType = {};
    for (const t of todayTxs) {
      byType[t.transaction_type] = (byType[t.transaction_type] || 0) + 1;
    }

    await supabase
      .from('kazang_daily_summary')
      .upsert({
        business_id: businessId,
        date: dateStr,
        total_transactions: todayTxs.length,
        total_amount: Number(totalAmount.toFixed(2)),
        total_commission: Number(totalCommission.toFixed(2)),
        by_type: byType
      });
  } catch (summaryErr) {
    console.error('Failed to compile Kazang daily summary:', summaryErr);
  }
}

// 1. GET /pay - Renders the mock Kazang mobile payment terminal interface
router.get('/pay', (req, res) => {
  const { id, amount, desc, success, cancel } = req.query;

  if (isProductionEnv) {
    return res.status(503).send('Kazang VAS payment is not configured for production yet.');
  }

  // Render a high-fidelity mock Kazang Terminal
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lesaka Secure Merchant Terminal</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Inter', sans-serif;
    }
    .font-mono {
      font-family: 'JetBrains Mono', monospace;
    }
  </style>
</head>
<body class="bg-slate-950 text-white min-h-screen flex items-center justify-center p-4">
  <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl shadow-indigo-500/5 overflow-hidden flex flex-col">
    <!-- Header -->
    <div class="bg-gradient-to-r from-emerald-600 to-indigo-600 px-6 py-5 flex items-center justify-between border-b border-slate-800">
      <div class="flex items-center gap-3">
        <div class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
        <span class="text-xs font-mono font-bold uppercase tracking-widest text-emerald-100">Lesaka Online Gateway</span>
      </div>
      <span class="text-[10px] font-mono bg-black/30 px-2 py-0.5 rounded text-indigo-200 border border-indigo-500/20">v3.8 Secure</span>
    </div>

    <!-- Body -->
    <div class="p-6 flex-1 space-y-6">
      <!-- Title & Merchant -->
      <div class="text-center space-y-1">
        <h1 class="text-xl font-extrabold tracking-tight">Terminal Authorization</h1>
        <p class="text-xs text-slate-400">SMME411 Integrated Spaza Portal</p>
      </div>

      <!-- Transaction details -->
      <div class="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 space-y-3">
        <div class="flex justify-between items-center pb-2.5 border-b border-slate-900">
          <span class="text-xs text-slate-400">Transaction ID</span>
          <span class="text-xs font-mono text-slate-300 font-bold">${escapeHtml(id || 'PENDING')}</span>
        </div>
        <div class="flex justify-between items-center pb-2.5 border-b border-slate-900">
          <span class="text-xs text-slate-400">Service Request</span>
          <span class="text-xs text-slate-200 font-semibold text-right">${escapeHtml(desc || 'Value Added Service')}</span>
        </div>
        <div class="flex justify-between items-center">
          <span class="text-xs text-slate-400">Amount</span>
          <span class="text-lg font-mono font-black text-emerald-400">R ${(Number(amount) || 0.00).toFixed(2)} ZAR</span>
        </div>
      </div>

      <!-- Live Inputs for phone and network selection -->
      <div class="space-y-4">
        <div>
          <label class="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1.5">Select Mobile Network</label>
          <select id="network-select" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 font-medium">
            <option value="MTN">MTN South Africa</option>
            <option value="Vodacom">Vodacom</option>
            <option value="Cell C">Cell C</option>
            <option value="Telkom">Telkom Mobile</option>
            <option value="Eskom">Eskom Electricity Prepaid</option>
            <option value="DStv">DStv Multichoice</option>
          </select>
        </div>

        <div>
          <label class="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1.5">Recipient Cell Phone / Meter ID</label>
          <input type="text" id="cell-input" value="0825550192" class="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20" placeholder="e.g. 0825550192 or Meter Number">
        </div>
      </div>

      <!-- Security PIN entry simulation -->
      <div class="space-y-3">
        <div class="flex justify-between items-center">
          <label class="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Authorize with Terminal PIN</label>
          <span class="text-[9px] font-mono text-indigo-400">Required</span>
        </div>
        <div class="flex justify-center gap-3 py-1">
          <div class="pin-dot w-3.5 h-3.5 rounded-full border border-slate-700 bg-transparent transition-all"></div>
          <div class="pin-dot w-3.5 h-3.5 rounded-full border border-slate-700 bg-transparent transition-all"></div>
          <div class="pin-dot w-3.5 h-3.5 rounded-full border border-slate-700 bg-transparent transition-all"></div>
          <div class="pin-dot w-3.5 h-3.5 rounded-full border border-slate-700 bg-transparent transition-all"></div>
        </div>

        <!-- Virtual Keypad -->
        <div class="grid grid-cols-3 gap-2 max-w-[240px] mx-auto pt-1">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => `
            <button onclick="pressKey('${num}')" class="bg-slate-950 hover:bg-slate-800 border border-slate-850 active:scale-95 text-slate-200 py-1.5 rounded-lg text-xs font-mono font-bold transition-all">${num}</button>
          `).join('')}
          <button onclick="clearPin()" class="bg-slate-950 hover:bg-slate-800 border border-slate-850 text-red-400 py-1.5 rounded-lg text-xs font-mono font-bold transition-all">CLR</button>
          <button onclick="pressKey('0')" class="bg-slate-950 hover:bg-slate-800 border border-slate-850 text-slate-200 py-1.5 rounded-lg text-xs font-mono font-bold transition-all">0</button>
          <button onclick="pressKey('*')" class="bg-slate-950 hover:bg-slate-800 border border-slate-850 text-slate-400 py-1.5 rounded-lg text-xs font-mono font-bold transition-all">*</button>
        </div>
      </div>
    </div>

    <!-- Actions Footer -->
    <div class="px-6 py-5 bg-slate-950 border-t border-slate-850/60 flex flex-col gap-2.5">
      <button id="btn-authorize" onclick="authorizeTx()" class="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 text-xs font-extrabold uppercase py-3 rounded-xl tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10 cursor-pointer">
        ⚡ Authorize Transaction
      </button>
      <button onclick="declineTx()" class="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.99] border border-slate-800 text-slate-450 hover:text-white text-xs font-bold uppercase py-2.5 rounded-xl tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer">
        ✕ Decline / Cancel
      </button>
    </div>
  </div>

  <script>
    let enteredPin = '';
    const maxPinLength = 4;

    function pressKey(val) {
      if (enteredPin.length < maxPinLength) {
        enteredPin += val;
        updatePinDots();
      }
    }

    function clearPin() {
      enteredPin = '';
      updatePinDots();
    }

    function updatePinDots() {
      const dots = document.querySelectorAll('.pin-dot');
      dots.forEach((dot, idx) => {
        if (idx < enteredPin.length) {
          dot.classList.remove('bg-transparent', 'border-slate-700');
          dot.classList.add('bg-indigo-500', 'border-indigo-400', 'shadow-md', 'shadow-indigo-500/35');
        } else {
          dot.classList.remove('bg-indigo-500', 'border-indigo-400', 'shadow-md', 'shadow-indigo-500/35');
          dot.classList.add('bg-transparent', 'border-slate-700');
        }
      });
    }

    // Auto load network selection from description
    const descText = decodeURIComponent("${encodeURIComponent(desc || '')}").toLowerCase();
    const netSelect = document.getElementById('network-select');
    if (descText.includes('mtn')) netSelect.value = 'MTN';
    else if (descText.includes('voda')) netSelect.value = 'Vodacom';
    else if (descText.includes('cell')) netSelect.value = 'Cell C';
    else if (descText.includes('telkom')) netSelect.value = 'Telkom';
    else if (descText.includes('eskom') || descText.includes('elec')) netSelect.value = 'Eskom';
    else if (descText.includes('dstv') || descText.includes('multi')) netSelect.value = 'DStv';

    function authorizeTx() {
      if (enteredPin.length < 4) {
        alert('Please enter your 4-digit terminal authorization security PIN before submitting.');
        return;
      }
      
      const btn = document.getElementById('btn-authorize');
      btn.disabled = true;
      btn.innerText = 'Communicating with Host...';
      
      const cell = document.getElementById('cell-input').value;
      const network = document.getElementById('network-select').value;
      
      // Simulate terminal communication delay
      setTimeout(() => {
        const successBase = ${JSON.stringify(success || '/api/kazang/success')};
        const successUrl = new URL(successBase, window.location.origin);
        successUrl.searchParams.set('id', ${JSON.stringify(id || '')});
        successUrl.searchParams.set('cell', cell);
        successUrl.searchParams.set('network', network);
        successUrl.searchParams.set('kazang_ref', 'KZG-' + Math.floor(100000 + Math.random() * 900000));
        
        window.location.href = successUrl.toString();
      }, 1200);
    }

    function declineTx() {
      const cancelBase = ${JSON.stringify(cancel || '/api/kazang/cancel')};
      const cancelUrl = new URL(cancelBase, window.location.origin);
      cancelUrl.searchParams.set('id', ${JSON.stringify(id || '')});
      window.location.href = cancelUrl.toString();
    }
  </script>
</body>
</html>
  `;
  res.send(html);
});

// 2. GET /success - Browser return page after the (mock) terminal flow.
// In production this is an unauthenticated GET with no signature, so it must
// never itself complete a transaction -- only a verified POST /webhook can.
// It just reports whatever state the transaction is already in.
router.get('/success', async (req, res) => {
  const { id, cell, network, kazang_ref } = req.query;

  if (!id) {
    return res.status(400).send('Missing transaction ID');
  }

  if (isProductionEnv) {
    // No signature accompanies this browser redirect, so it must never
    // itself complete/credit a transaction in production -- only report
    // whatever state a verified POST /webhook already reached.
    try {
      const { data: tx } = await supabase.from('kazang_transactions').select('*').eq('id', id).maybeSingle();

      if (tx?.status === 'completed') {
        const { data: wallet } = await supabase.from('kazang_wallets').select('balance').eq('business_id', tx.business_id).maybeSingle();
        return res.send(renderKazangReceipt({
          kazangRef: tx.kazang_ref || kazang_ref,
          cell: tx.customer_cell || cell,
          network: tx.customer_network || network,
          amount: Number(tx.amount || 0),
          commission: Number(tx.commission || 0),
          newBalance: Number(wallet?.balance || 0),
          pending: false
        }));
      }

      return res.send(renderKazangReceipt({ kazangRef: kazang_ref, cell, network, pending: true }));
    } catch (error) {
      console.error('Success handler internal error:', error);
      return res.type('text/plain').status(500).send(`Success handler error: ${error.message}`);
    }
  }

  // Non-production: keep the existing simulated end-to-end demo flow, since
  // no real Kazang server exists anywhere to ever POST the webhook below.
  try {
    const { businessId, amount, commission, newBalance, nextScore, kazangRef } =
      await completeKazangTransaction(id, { customerCell: cell, customerNetwork: network, kazangRef: kazang_ref });

    if (global.fallbackLogs) {
      global.fallbackLogs.unshift({
        id: `log-kazang-${Date.now()}`,
        request_id: `req-kazang-${id}`,
        action: 'KAZANG_TRANSACTION_SUCCESS',
        status_before: 'pending',
        status_after: 'completed',
        message: `Lesaka terminal sale authorized! +5 Trust Score Points allocated. Recipient: ${cell || 'N/A'}.`,
        metadata: { businessId, amount, commission },
        created_at: new Date().toISOString()
      });
    }

    res.send(renderKazangReceipt({ kazangRef, cell, network, amount, commission, newBalance, nextScore, pending: false }));
  } catch (error) {
    console.error('Success handler internal error:', error);
    res.type('text/plain').status(500).send(`Success handler error: ${error.message}`);
  }
});

// Shared receipt template for GET /success, in both its "already confirmed"
// and "awaiting confirmation" (production, pre-webhook) states.
function renderKazangReceipt({ kazangRef, cell, network, amount, commission, newBalance, nextScore, pending }) {
  const body = pending
    ? `
    <div class="mx-auto w-16 h-16 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-full flex items-center justify-center font-bold text-3xl shadow-lg shadow-amber-500/5">
      ⏳
    </div>
    <div class="space-y-1">
      <h2 class="text-xl font-extrabold text-white">Awaiting Confirmation</h2>
      <p class="text-xs text-slate-450">We're waiting on Lesaka's payment confirmation. Your commission and wallet balance will update automatically once it lands.</p>
    </div>
    <div class="bg-slate-950 border border-slate-850 p-4 rounded-2xl text-left space-y-3 font-mono text-xs">
      <div class="flex justify-between">
        <span class="text-slate-450">TERMINAL REF:</span>
        <span class="text-slate-200 font-bold">${escapeHtml(kazangRef || 'PENDING')}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-slate-450">RECIPIENT:</span>
        <span class="text-slate-200">${escapeHtml(cell || 'N/A')} (${escapeHtml(network || 'N/A')})</span>
      </div>
    </div>`
    : `
    <div class="mx-auto w-16 h-16 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center font-bold text-3xl shadow-lg shadow-emerald-500/5">
      ✓
    </div>
    <div class="space-y-1">
      <h2 class="text-xl font-extrabold text-white">Transaction Successful</h2>
      <p class="text-xs text-slate-450">Commission has been credited to your Spaza Wallet</p>
    </div>
    <div class="bg-slate-950 border border-slate-850 p-4 rounded-2xl text-left space-y-3 font-mono text-xs">
      <div class="flex justify-between">
        <span class="text-slate-450">TERMINAL REF:</span>
        <span class="text-slate-200 font-bold">${escapeHtml(kazangRef || 'KZG-99238')}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-slate-450">RECIPIENT:</span>
        <span class="text-slate-200">${escapeHtml(cell || '0825550192')} (${escapeHtml(network || 'MTN')})</span>
      </div>
      <div class="flex justify-between border-t border-slate-900 pt-2 text-slate-300">
        <span>TRANSACTION VALUE:</span>
        <span class="font-bold">R ${Number(amount || 0).toFixed(2)}</span>
      </div>
      <div class="flex justify-between text-emerald-400 font-bold">
        <span>COMMISSION EARNED (5%):</span>
        <span>+R ${Number(commission || 0).toFixed(2)}</span>
      </div>
      <div class="flex justify-between border-t border-slate-900 pt-2 text-indigo-400 font-bold">
        <span>NEW WALLET BALANCE:</span>
        <span>R ${Number(newBalance || 0).toFixed(2)}</span>
      </div>
      <div class="flex justify-between text-yellow-500 font-bold">
        <span>TRUST SCORE BOOSTER:</span>
        <span>+5 Points (New: ${nextScore != null ? nextScore : 'unchanged'})</span>
      </div>
    </div>`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lesaka Receipt</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;850&family=JetBrains+Mono:wght@400;750&display=swap" rel="stylesheet">
</head>
<body class="bg-slate-950 text-white min-h-screen flex items-center justify-center p-4">
  <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 text-center">
    ${body}
    <div class="space-y-4">
      <p class="text-[10px] font-mono text-slate-500">
        Auto-redirecting back to SMME411 OS Workspace in <span id="counter" class="text-indigo-400 font-black">5</span> seconds...
      </p>
      <a href="/" class="block w-full bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white text-xs font-bold uppercase py-3 rounded-xl tracking-wider transition-all shadow-lg shadow-indigo-600/10 cursor-pointer">
        Return to SMME411 Workspace
      </a>
    </div>
  </div>
  <script>
    let secondsLeft = 5;
    const timer = setInterval(() => {
      secondsLeft--;
      document.getElementById('counter').innerText = secondsLeft;
      if (secondsLeft <= 0) {
        clearInterval(timer);
        window.location.href = '/';
      }
    }, 1000);
  </script>
</body>
</html>
  `;
}

// 3. GET /cancel - Cancel transaction and display error
router.get('/cancel', async (req, res) => {
  const { id } = req.query;

  if (id) {
    try {
      await supabase
        .from('kazang_transactions')
        .update({
          status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('id', id);
    } catch (e) {
      console.error('Failed to cancel transaction in DB:', e);
    }
  }

  const cancelHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lesaka Transaction Aborted</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;750&display=swap" rel="stylesheet">
</head>
<body class="bg-slate-950 text-white min-h-screen flex items-center justify-center p-4">
  <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 text-center">
    
    <!-- Big Cancel Icon -->
    <div class="mx-auto w-16 h-16 bg-red-500/10 text-red-400 border border-red-500/30 rounded-full flex items-center justify-center font-bold text-2xl shadow-lg shadow-red-500/5">
      ✕
    </div>

    <!-- Titles -->
    <div class="space-y-1">
      <h2 class="text-xl font-extrabold text-white">Transaction Cancelled</h2>
      <p class="text-xs text-slate-450">The request was aborted. No funds have been debited from your wallet.</p>
    </div>

    <!-- Auto-redirect warning -->
    <div class="space-y-4">
      <p class="text-[10px] font-mono text-slate-500">
        Redirecting back to SMME411 OS Workspace in <span id="counter" class="text-indigo-400 font-black">5</span> seconds...
      </p>
      
      <a href="/" class="block w-full bg-slate-800 hover:bg-slate-700 active:scale-[0.99] text-slate-200 text-xs font-bold uppercase py-3 rounded-xl tracking-wider transition-all cursor-pointer">
        Return to SMME411 Workspace
      </a>
    </div>

  </div>

  <script>
    let secondsLeft = 5;
    const timer = setInterval(() => {
      secondsLeft--;
      document.getElementById('counter').innerText = secondsLeft;
      if (secondsLeft <= 0) {
        clearInterval(timer);
        window.location.href = '/';
      }
    }, 1000);
  </script>
</body>
</html>
  `;
  res.send(cancelHtml);
});

// 4. POST /webhook - Receives server-to-server notifications of transaction status changes
router.post('/webhook', async (req, res) => {
  const { transaction_id, status, customer_cell, customer_network, kazang_ref, amount, client_reference } = req.body;

  if (!transaction_id) {
    return res.status(400).json({ success: false, error: 'Missing transaction_id' });
  }

  const verification = verifyKazangSignature(req);
  if (!verification.ok) {
    console.warn(`[Kazang Webhook] Rejected: ${verification.error}`);
    return res.status(verification.status).json({ success: false, error: verification.error });
  }

  try {
    console.log(`[Kazang Webhook] Received status callback for ${transaction_id}: status=${status}`);

    if (status === 'success' || status === 'completed') {
      await completeKazangTransaction(transaction_id, {
        customerCell: customer_cell,
        customerNetwork: customer_network,
        kazangRef: kazang_ref
      });
    } else if (status === 'cancelled' || status === 'failed') {
      await supabase
        .from('kazang_transactions')
        .update({
          status: 'failed',
          updated_at: new Date().toISOString()
        })
        .eq('id', transaction_id);
    }

    return res.json({ success: true, message: 'Webhook processed successfully' });
  } catch (error) {
    console.error('[Kazang Webhook Error]:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// 5. POST /terminal/link - Links a physical/virtual Kazang merchant terminal
// to the caller's OWN business. Moved server-side (service role) because
// kazang_merchants only has a SELECT policy for authenticated users --
// INSERT/UPDATE is service-role only, same as kazang_wallets/kazang_transactions
// (see 405_fix_rls_gaps.sql) -- so the client-side upsert this used to do
// was always rejected by RLS, and the ownership check now also can't be
// spoofed by passing someone else's businessId.
//
// No real Kazang merchant-verification API is called here -- this is
// self-service registration, the same "known gap" posture used elsewhere
// (e.g. funder_profiles/agency_partners) where no real identity/relationship
// verification exists yet. It does not fabricate an api_key_hash, and a
// newly linked business's wallet starts at zero like any other new account.
router.post('/terminal/link', requireAuthenticatedUser, async (req, res) => {
  try {
    const { merchantCode, terminalId, terminalType } = req.body || {};
    if (!merchantCode || !String(merchantCode).trim() || !terminalId || !String(terminalId).trim()) {
      return res.status(400).json({ success: false, error: 'merchantCode and terminalId are required' });
    }
    if (!['vas', 'card', 'both'].includes(terminalType)) {
      return res.status(400).json({ success: false, error: 'Invalid terminal type' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: merchant, error } = await supabase
      .from('kazang_merchants')
      .upsert({
        business_id: business.id,
        merchant_code: String(merchantCode).trim(),
        api_key_hash: null,
        terminal_id: String(terminalId).trim(),
        terminal_type: terminalType,
        is_active: true,
        metadata: { registered_by: 'SMME411 OS Web', verified_with_kazang: false },
        updated_at: new Date().toISOString()
      }, { onConflict: 'business_id' })
      .select('*')
      .single();

    if (error) {
      console.error('[Kazang] Failed to link terminal:', error.message);
      return res.status(500).json({ success: false, error: `Failed to link Kazang merchant: ${error.message}` });
    }

    const { data: existingWallet } = await supabase
      .from('kazang_wallets')
      .select('id')
      .eq('business_id', business.id)
      .maybeSingle();

    if (!existingWallet) {
      await supabase.from('kazang_wallets').insert({
        business_id: business.id,
        balance: 0.00,
        pending_balance: 0.00,
        last_sync_at: new Date().toISOString()
      });
    }

    res.json({ success: true, merchant });
  } catch (err) {
    console.error('[Kazang] POST /terminal/link failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. POST /vas/sell - Sells a Value-Added Service (airtime, electricity,
// DStv, bill payment, etc.) against the caller's OWN business wallet.
// Moved server-side for the same RLS reason as /terminal/link above: a
// real signed-in user's wallet debit/credit could never actually persist
// when performed directly from the browser. This also closes the one
// real financial risk in bringing that logic here -- wallet balance is now
// only ever mutated by this service-role route (and the webhook-driven
// completeKazangTransaction above), never by a value an authenticated
// client could set directly.
router.post('/vas/sell', requireAuthenticatedUser, async (req, res) => {
  try {
    const { serviceType, amount, customerCell, details } = req.body || {};
    const amountNum = Number(amount);

    if (!VAS_SERVICE_TYPES.includes(serviceType)) {
      return res.status(400).json({ success: false, error: 'Invalid service type' });
    }
    if (!amountNum || amountNum <= 0) {
      return res.status(400).json({ success: false, error: 'VAS transaction amount must be greater than zero' });
    }
    if (!customerCell || !String(customerCell).trim()) {
      return res.status(400).json({ success: false, error: 'Recipient details (cell phone or account ID) must be provided' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const localId = `TXN-${Date.now().toString().slice(-6)}`;
    const clientRef = `REF-${localId}`;
    const apiKey = process.env.KAZANG_API_KEY;

    // Atomic, row-locked debit (apply_kazang_wallet_balance_delta,
    // 471_kazang_wallet_atomic_balance.sql) -- the previous
    // read-balance-then-separately-write pattern let two concurrent
    // /vas/sell calls for the same business both read the same stale
    // balance, both pass the "enough funds" check against it, and both
    // then overwrite the balance (a lost update that could debit a
    // wallet for more than it actually held, with nothing stopping the
    // stored balance from going negative). This locks the row, checks
    // and applies the debit in one statement, and creates the wallet row
    // on first touch (starting at 0) if it doesn't exist yet.
    const { data: debitedBalanceRaw, error: debitErr } = await applyKazangWalletBalanceDelta({
      p_business_id: business.id,
      p_amount: -amountNum,
      p_allow_negative: false
    });
    if (debitErr) {
      if (String(debitErr.message || '').includes('insufficient_funds')) {
        const { data: wallet } = await supabase.from('kazang_wallets').select('balance').eq('business_id', business.id).maybeSingle();
        const currentBalance = Number(wallet?.balance || 0);
        return res.status(400).json({
          success: false,
          error: `Insufficient wallet balance. Available: R${currentBalance.toFixed(2)}, Required: R${amountNum.toFixed(2)}`
        });
      }
      console.error('[Kazang] Failed to debit wallet for VAS sale:', debitErr.message);
      return res.status(500).json({ success: false, error: 'Failed to debit wallet' });
    }
    const debitedBalance = Number(Number(debitedBalanceRaw).toFixed(2));

    const serviceDescription = `${serviceType.toUpperCase()} Sale for ${customerCell}`;
    const { data: txRow, error: txInsertError } = await supabase
      .from('kazang_transactions')
      .insert({
        business_id: business.id,
        transaction_type: serviceType,
        amount: amountNum,
        commission: 0,
        local_id: localId,
        client_reference: clientRef,
        customer_cell: customerCell,
        status: apiKey ? 'pending' : 'completed',
        metadata: { ...(details || {}), service_description: serviceDescription }
      })
      .select('*')
      .single();

    if (txInsertError || !txRow) {
      // Roll back the debit -- there's no transaction record to reconcile
      // it against otherwise. Credits the amount back atomically rather
      // than resetting to the pre-debit snapshot, which could otherwise
      // stomp over a concurrent, unrelated balance change that landed in
      // between.
      const { error: rollbackErr } = await applyKazangWalletBalanceDelta({
        p_business_id: business.id,
        p_amount: amountNum,
        p_allow_negative: true
      });
      if (rollbackErr) console.error('[Kazang] Failed to roll back debit after transaction record failure:', rollbackErr.message);
      console.error('[Kazang] Failed to record VAS transaction:', txInsertError?.message);
      return res.status(500).json({ success: false, error: 'Failed to record transaction' });
    }

    // Real gateway path: only reachable when a real KAZANG_API_KEY is
    // configured, which (unlike the old client-side check) is actually
    // possible here since this is server-side. Completion then waits for
    // POST /webhook's real, signed callback -- never assumed here.
    if (apiKey) {
      try {
        const response = await fetch(`${KAZANG_BASE_URL}/CreateTransaction`, {
          method: 'POST',
          headers: { 'API_KEY': apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            API_KEY: apiKey,
            amount: amountNum,
            service_description: serviceDescription,
            client_reference: clientRef,
            cancel_url: `${req.protocol}://${req.get('host')}/api/kazang/cancel`,
            success_url: `${req.protocol}://${req.get('host')}/api/kazang/success`
          }),
          // The wallet was already debited above -- a hung Kazang call
          // must not stall this request indefinitely.
          signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {
          throw new Error(`Kazang API error: ${response.statusText} (${response.status})`);
        }
        const gatewayResp = await response.json();
        integrationHealth.recordSuccess('kazang');

        await supabase.from('kazang_transactions').update({
          kazang_ref: gatewayResp.ID || null,
          updated_at: new Date().toISOString()
        }).eq('id', txRow.id);

        return res.json({
          success: true,
          simulated: false,
          pending: true,
          transactionId: txRow.id,
          paymentUrl: gatewayResp.url,
          clientReference: clientRef,
          newBalance: debitedBalance
        });
      } catch (gatewayErr) {
        // A configured API key means this business expects a real
        // transaction -- restore the debit and surface the failure instead
        // of silently completing as if a sale happened. Same atomic
        // credit-back as the rollback above, not a reset to a stale
        // snapshot.
        const { error: rollbackErr } = await applyKazangWalletBalanceDelta({
          p_business_id: business.id,
          p_amount: amountNum,
          p_allow_negative: true
        });
        if (rollbackErr) console.error('[Kazang] Failed to roll back debit after gateway failure:', rollbackErr.message);
        integrationHealth.recordFailure('kazang', gatewayErr);
        await supabase.from('kazang_transactions').update({
          status: 'failed',
          updated_at: new Date().toISOString()
        }).eq('id', txRow.id);
        console.error('[Kazang] Real gateway call failed:', gatewayErr.message);
        return res.status(502).json({ success: false, error: 'Kazang payment gateway request failed' });
      }
    }

    // Simulation path (no KAZANG_API_KEY configured): this function itself
    // is the entire "transaction" -- complete immediately, credit the 5%
    // commission, and award real trust score points via the same
    // TrustScoreEngine every other route uses (not a raw businesses.trust_score
    // bump).
    const kazangRef = `KZG-${Math.floor(100000 + Math.random() * 900000)}`;
    const commission = Number((amountNum * 0.05).toFixed(2));
    // Was picking a random network name (MTN/Vodacom/...) out of thin air
    // whenever the caller didn't supply one, and writing that fabricated
    // value into customer_network as if it were real -- null is the
    // honest value for "not provided", not a guess that happens to look
    // like a real network.
    const network = details?.network || null;

    await supabase.from('kazang_transactions').update({
      status: 'completed',
      kazang_ref: kazangRef,
      commission,
      customer_network: network,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).eq('id', txRow.id);

    // Atomic credit of the 5% commission on top of the already-debited
    // balance -- same RPC as the debit above, rather than a plain
    // read-then-write that could race against another concurrent
    // operation on this wallet.
    const { data: creditedBalanceRaw, error: creditErr } = await applyKazangWalletBalanceDelta({
      p_business_id: business.id,
      p_amount: commission,
      p_allow_negative: true
    });
    if (creditErr) console.error('[Kazang] Failed to credit simulated VAS commission:', creditErr.message);
    const creditedBalance = Number(Number(creditedBalanceRaw ?? (debitedBalance + commission)).toFixed(2));

    try {
      const trustResult = await trustScoreEngine.addPoints(
        business.id,
        'platformActivity',
        5,
        `Lesaka ${serviceType.toUpperCase()} sales volume R${amountNum} validated`,
        { transactionId: txRow.id, amount: amountNum }
      );
      maybeSendTrustScoreUpdateEmail(business.id, trustResult).catch((err) =>
        console.error('[Kazang] Trust score email notice:', err.message)
      );
    } catch (trustErr) {
      console.error('[Kazang] Failed to award trust points:', trustErr.message);
    }

    await updateKazangDailySummary(business.id);
    await mirrorKazangTransactionToFinancials(business.id, commission, serviceType, kazangRef);

    res.json({
      success: true,
      simulated: true,
      transactionId: txRow.id,
      kazangRef,
      clientReference: clientRef,
      commissionEarned: commission,
      newBalance: creditedBalance
    });
  } catch (err) {
    console.error('[Kazang] POST /vas/sell failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/kazang/transactions -- real per-business VAS sales summary for
// the Distribution Channels dashboard, scoped server-side the same way as
// /vas/sell (no client-supplied businessId). Reads the actual
// kazang_transactions/kazang_wallets rows those routes write to, rather
// than fabricating a channel figure.
router.get('/transactions', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: transactions, error: txError } = await supabase
      .from('kazang_transactions')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false })
      .limit(200);

    if (txError) {
      return res.status(500).json({ success: false, error: txError.message });
    }

    const { data: wallet } = await supabase
      .from('kazang_wallets')
      .select('*')
      .eq('business_id', business.id)
      .maybeSingle();

    const completed = (transactions || []).filter(t => t.status === 'completed');
    res.json({
      success: true,
      transactions: transactions || [],
      wallet: wallet || null,
      summary: {
        totalTransactions: (transactions || []).length,
        completedTransactions: completed.length,
        totalVolume: completed.reduce((sum, t) => sum + Number(t.amount || 0), 0),
        totalCommission: completed.reduce((sum, t) => sum + Number(t.commission || 0), 0)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as kazangRoutes };

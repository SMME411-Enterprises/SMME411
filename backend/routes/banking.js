// backend/routes/banking.js
import { Router } from 'express';
import { supabase } from '../shared.js';
import { logInfo, logError } from '../../src/lib/logger.js';
import { TRUST_SCORE_BASELINE, clampTrustScore } from '../../src/lib/score/trustScale.js';
import { allSql, runSql, getSql } from '../db/sqlite.js';
import { BankOperatingLayer } from '../../src/lib/banking/bank-operating-layer.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';

const router = Router();
const bankOperatingLayer = new BankOperatingLayer();

// Every route here touches a specific business's bank account records or
// nudges its trust score -- previously fully unauthenticated, trusting a
// client-supplied businessId/accountId with no ownership check at all, so
// anyone could delete, "verify", or fabricate bank data for any business.
router.use(requireAuthenticatedUser);

// Verifies the caller owns the account being acted on, deriving ownership
// from the account's stored business_id rather than trusting the request.
async function assertOwnsAccount(req, res, accountId) {
  const own = await getOrCreateOwnBusiness(req.user.id);
  let account = await getSql('SELECT * FROM bank_accounts WHERE id = ?', [accountId]);
  if (!account) {
    try {
      const { data } = await supabase.from('bank_accounts').select('*').eq('id', accountId).single();
      account = data;
    } catch { /* fall through to not-found below */ }
  }
  if (!account) {
    res.status(404).json({ success: false, message: 'Bank account not found' });
    return null;
  }
  if (account.business_id !== own.id) {
    res.status(403).json({ success: false, message: 'Forbidden: not your account' });
    return null;
  }
  return account;
}

async function assertOwnsBusiness(req, res, businessId) {
  const own = await getOrCreateOwnBusiness(req.user.id);
  if (own.id !== businessId) {
    res.status(403).json({ success: false, message: 'Forbidden: not your business' });
    return false;
  }
  return true;
}

// GET /api/banking/accounts - always scoped to the caller's own business,
// never a client-supplied businessId.
router.get('/accounts', async (req, res) => {
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;
  const sanitize = (list) => (list || []).map(acc => {
    const { micro_deposit_1, micro_deposit_2, micro_deposit_amounts, ...safe } = acc;
    return safe;
  });

  try {
    let query = supabase.from('bank_accounts').select('*');
    if (businessId) {
      query = query.eq('business_id', businessId);
    }
    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      return res.json(sanitize(data));
    }
  } catch (err) {
    logError(err, { context: 'Supabase bank_accounts query' });
  }

  // In-memory fallback retrieval (not persistent -- see backend/db/sqlite.js)
  try {
    let sqliteSql = 'SELECT * FROM bank_accounts';
    let params = [];
    if (businessId) {
      sqliteSql += ' WHERE business_id = ?';
      params.push(businessId);
    }
    const accounts = await allSql(sqliteSql, params);
    return res.json(sanitize(accounts));
  } catch (sqErr) {
    logError(sqErr, { context: 'SQLite bank_accounts query' });
    return res.json([]);
  }
});

// DELETE /api/banking/accounts/:id - Secure server-side deletion of bank account record
router.delete('/accounts/:id', async (req, res) => {
  const { id } = req.params;
  if (!(await assertOwnsAccount(req, res, id))) return;
  try {
    const { error } = await supabase.from('bank_accounts').delete().eq('id', id);
    if (error) {
      logError(error, { context: 'Supabase bank account deletion error' });
    }
    await runSql('DELETE FROM bank_accounts WHERE id = ?', [id]);
    res.json({ success: true, message: `Bank account ${id} deleted successfully` });
  } catch (err) {
    logError(err, { context: 'Bank account deletion error' });
    res.status(500).json({ success: false, message: 'Failed to delete bank account record' });
  }
});

// PUT /api/banking/accounts/:id - Update bank account record. Only
// display fields are editable here -- verification_status used to be
// settable to 'verified' by the caller directly with zero proof; that can
// only happen for real now, via the micro-deposit match in POST
// /verify-amounts or the document review flow in POST /verify-document.
router.put('/accounts/:id', async (req, res) => {
  const { id } = req.params;
  if (!(await assertOwnsAccount(req, res, id))) return;
  const updates = req.body || {};
  const bankName = updates.bank_name;
  const accountType = updates.account_type;
  try {
    await runSql('UPDATE bank_accounts SET bank_name = COALESCE(?, bank_name), account_type = COALESCE(?, account_type) WHERE id = ?', [
      bankName || null,
      accountType || null,
      id
    ]);
    const safeUpdates = {};
    if (bankName) safeUpdates.bank_name = bankName;
    if (accountType) safeUpdates.account_type = accountType;
    if (Object.keys(safeUpdates).length > 0) {
      await supabase.from('bank_accounts').update(safeUpdates).eq('id', id);
    }
    res.json({ success: true, message: `Bank account ${id} updated successfully` });
  } catch (err) {
    logError(err, { context: 'Bank account update error' });
    res.status(500).json({ success: false, message: 'Failed to update bank account record' });
  }
});

// POST /api/banking/verify
router.post('/verify', async (req, res) => {
  const { businessId, accountHolderName, bankName, accountNumber, branchCode, accountType } = req.body;
  if (!businessId || !accountHolderName || !bankName || !accountNumber) {
    return res.status(400).json({ success: false, message: 'Missing required bank details' });
  }
  if (!(await assertOwnsBusiness(req, res, businessId))) return;

  // Execute real bank account verification provider HTTP API request if provider configured
  let providerResult = null;
  const providerApiUrl = process.env.BANK_VERIFICATION_API_URL || process.env.STITCH_API_URL;
  const providerApiKey = process.env.BANK_VERIFICATION_API_KEY || process.env.STITCH_CLIENT_SECRET;

  if (providerApiUrl && providerApiKey) {
    try {
      const resp = await fetch(providerApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${providerApiKey}`
        },
        body: JSON.stringify({
          accountNumber,
          branchCode,
          accountHolderName,
          bankName,
          accountType
        }),
        signal: AbortSignal.timeout(15000)
      });
      if (resp.ok) {
        providerResult = await resp.json();
        logInfo('Provider bank verification response received', { providerResult });
      }
    } catch (fetchErr) {
      logError(fetchErr, { context: 'Bank verification provider fetch call' });
    }
  }

  const amounts = [
    Math.floor(Math.random() * 90 + 10) / 100,
    Math.floor(Math.random() * 90 + 10) / 100
  ];

  const accountId = `acc-${Date.now()}`;
  const now = new Date().toISOString();
  
  // Mirror to the in-memory fallback store (not persistent -- see
  // backend/db/sqlite.js) so a Supabase outage still has a same-process
  // read path; the Supabase write below is the durable copy.
  try {
    // sqlite.js's INSERT handler maps columns to params purely by position
    // (it has no SQL parser, just a column-list/VALUES-list zip) -- a
    // literal like 'processing' mixed into an otherwise all-? VALUES list
    // doesn't consume a param slot, so every column after it silently
    // shifts by one and micro_deposit_2 ends up holding `now` instead of
    // amounts[1], permanently breaking the micro-deposit match whenever
    // this fallback store is the one actually read from. verification_status
    // is passed as an explicit param instead, so every column lines up.
    await runSql(
      `INSERT INTO bank_accounts (id, business_id, bank_name, account_number, account_type, branch_code, verification_status, micro_deposit_1, micro_deposit_2, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [accountId, businessId, bankName, accountNumber, accountType || 'business', branchCode || '', 'processing', amounts[0], amounts[1], now]
    );
  } catch (sqErr) {
    logError(sqErr, { context: 'SQLite bank_accounts insert' });
  }

  try {
    await supabase.from('bank_accounts').insert({
      id: accountId,
      business_id: businessId,
      account_holder_name: accountHolderName,
      bank_name: bankName,
      account_number: accountNumber,
      branch_code: branchCode || '',
      account_type: accountType || 'business',
      verification_status: 'processing',
      verification_method: 'micro_deposit',
      micro_deposit_1: amounts[0],
      micro_deposit_2: amounts[1],
      micro_deposit_amounts: amounts,
      created_at: now
    });
  } catch (err) {
    logError(err, { context: 'Supabase bank_accounts insert on verify' });
  }

  // Execute financial transfer order for micro-deposit payouts via banking gateway
  const payoutBatchRef = `EFT-ZA-${Date.now()}-${Math.floor(Math.random() * 8999 + 1000)}`;
  const isLiveProvider = !!(providerApiUrl && providerApiKey);
  let payoutStatus = isLiveProvider ? 'dispatched_to_interbank_clearing' : 'simulated_sandbox_deposit';
  
  if (isLiveProvider) {
    try {
      const payoutResp = await fetch(`${providerApiUrl}/payouts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${providerApiKey}`
        },
        body: JSON.stringify({
          recipientAccountNumber: accountNumber,
          branchCode,
          accountHolderName,
          bankName,
          transfers: [
            { amount: amounts[0], reference: `VER1-${payoutBatchRef}` },
            { amount: amounts[1], reference: `VER2-${payoutBatchRef}` }
          ]
        }),
        signal: AbortSignal.timeout(15000)
      });
      if (payoutResp.ok) {
        const payoutData = await payoutResp.json();
        payoutStatus = payoutData.status || 'settled';
        logInfo('Real bank payout transfer dispatched via provider API', { payoutData });
      } else {
        payoutStatus = 'provider_api_failed';
        logInfo('Bank payout provider API call returned non-ok status', { status: payoutResp.status });
      }
    } catch (payoutErr) {
      payoutStatus = 'provider_api_error';
      logError(payoutErr, { context: 'Bank verification payout dispatch error' });
    }
  } else {
    logInfo('Sandbox micro-deposit payout simulation logged (Live provider API credentials not configured in environment)', {
      batchRef: payoutBatchRef,
      accountNumber: accountNumber.slice(-4),
      amount1: amounts[0],
      amount2: amounts[1]
    });
  }

  logInfo(`Bank account submitted for verification`, { businessId, accountNumber, payoutBatchRef, providerStatus: isLiveProvider ? 'live_provider' : 'sandbox_simulation' });

  // CRITICAL: DO NOT leak microDepositAmounts in JSON response!
  res.json({
    success: true,
    accountId,
    payoutBatchRef,
    payoutStatus,
    providerResult: isLiveProvider ? { status: 'initiated' } : { status: 'simulated' },
    message: isLiveProvider
      ? 'Bank account submitted for verification. Micro-deposit payouts (2 random cent transfers) have been dispatched via South African EFT banking rails. Check your official bank statement or banking app for exact deposit amounts to complete verification.'
      : 'Bank account submitted for sandbox verification. Micro-deposit simulation active (Live interbank EFT gateway not configured in this environment). Check your verification portal or local sandbox ledger.'
  });
});

// POST /api/banking/verify-document -- no document parsing/OCR service is
// integrated here (see the identical fix already applied to
// backend/routes/trust/verification.js's own /banking/verify-document
// earlier this session; this is a separate, duplicate route that drifted
// out of sync). This can only format-validate the submitted account
// details; it cannot confirm the document's contents. Status is left
// 'processing' rather than an instant 'verified', and no trust score bump
// happens until a human or the real micro-deposit match actually confirms
// the account (POST /verify-amounts).
router.post('/verify-document', async (req, res) => {
  const { businessId, accountHolderName, bankName, accountNumber, branchCode, accountType, documentName } = req.body;
  if (!businessId || !accountHolderName || !bankName || !accountNumber) {
    return res.status(400).json({ success: false, message: 'Missing required bank details' });
  }
  if (!(await assertOwnsBusiness(req, res, businessId))) return;
  if (!/^\d{6,11}$/.test(String(accountNumber).trim())) {
    return res.status(400).json({ success: false, message: 'Account number must be 6-11 digits' });
  }
  if (branchCode && !/^\d{6}$/.test(String(branchCode).trim())) {
    return res.status(400).json({ success: false, message: 'Branch code must be exactly 6 digits' });
  }

  const accountId = `acc-${Date.now()}`;
  const now = new Date().toISOString();

  try {
    const existing = await getSql('SELECT * FROM bank_accounts WHERE business_id = ? AND account_number = ?', [businessId, accountNumber]);
    if (existing) {
      await runSql(
        `UPDATE bank_accounts SET verification_status = 'processing', bank_name = ?, account_type = ? WHERE id = ?`,
        [bankName, accountType || 'business', existing.id]
      );
    } else {
      // Same positional-mapping hazard as POST /verify's insert above --
      // verification_status passed as an explicit param, not a literal
      // mixed into the VALUES list, so created_at doesn't shift into null.
      await runSql(
        `INSERT INTO bank_accounts (id, business_id, bank_name, account_number, account_type, branch_code, verification_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [accountId, businessId, bankName, accountNumber, accountType || 'business', branchCode || '', 'processing', now]
      );
    }
  } catch (sqErr) {
    logError(sqErr, { context: 'SQLite verify-document' });
  }

  try {
    const { data: raw } = await supabase
      .from('bank_accounts')
      .select('*')
      .eq('business_id', businessId)
      .eq('account_number', accountNumber)
      .single();

    if (raw) {
      await supabase
        .from('bank_accounts')
        .update({
          verification_status: 'processing',
          verification_method: 'document_upload'
        })
        .eq('id', raw.id);
    } else {
      await supabase.from('bank_accounts').insert({
        id: accountId,
        business_id: businessId,
        account_holder_name: accountHolderName,
        bank_name: bankName,
        account_number: accountNumber,
        branch_code: branchCode || '',
        account_type: accountType || 'business',
        verification_status: 'processing',
        verification_method: 'document_upload',
        created_at: now
      });
    }

    await supabase.from('businesses').update({
      bank_account_opened: true,
      bankAccountOpened: true,
      bank_name: bankName,
      bankName: bankName,
      bank_account_number: accountNumber,
      bankAccountNumber: accountNumber
    }).eq('id', businessId);
  } catch (err) {
    logError(err, { context: 'Supabase DB sync on verify-document' });
  }

  res.json({
    success: true,
    accountId,
    status: 'processing',
    message: (documentName)
      ? 'Bank statement received and queued for manual review. Account and branch code format checks passed; this has not yet been confirmed against your actual bank or CIPC records.'
      : 'Bank details submitted and queued for manual review. Account and branch code format checks passed; no statement document was attached, and this has not yet been confirmed against your actual bank or CIPC records.',
    auditTrails: [
      documentName ? `Bank statement document "${documentName}" received... [DONE]` : 'No bank statement document was attached.',
      `Account number format validated (${accountNumber.length} digits)... [DONE]`,
      branchCode ? 'Branch code format validated (6 digits)... [DONE]' : 'No branch code supplied, skipped.',
      'Queued for manual review -- no automated document parsing or registry cross-check is configured.'
    ].filter(Boolean)
  });
});

// POST /api/banking/verify-amounts
router.post('/verify-amounts', async (req, res) => {
  const { businessId, accountId, amount1, amount2 } = req.body;
  if (!businessId || !accountId || amount1 === undefined || amount2 === undefined) {
    return res.status(400).json({ success: false, message: 'Missing required parameters' });
  }
  if (!(await assertOwnsBusiness(req, res, businessId))) return;

  let account = await getSql('SELECT * FROM bank_accounts WHERE id = ?', [accountId]);

  if (!account) {
    try {
      const { data: dbAcc } = await supabase.from('bank_accounts').select('*').eq('id', accountId).single();
      if (dbAcc) {
        account = dbAcc;
      }
    } catch (e) {
      logError(e, { context: 'Supabase bank_account fetch in verify-amounts' });
    }
  }

  if (!account) {
    return res.status(404).json({ success: false, message: 'Bank account not found' });
  }

  // Idempotent: without this, an account owner who already knows the
  // correct micro-deposit amounts (having verified once already) could
  // keep resubmitting them and collect another +150 trust-score bump on
  // every call -- the brute-force throttle above limits wrong guesses, but
  // did nothing to stop repeated CORRECT submissions from re-awarding
  // points for a verification that already happened.
  if (account.verification_status === 'verified') {
    return res.json({ success: true, message: 'Bank account already verified.', alreadyVerified: true });
  }

  // Retrieve stored micro-deposit amounts from database record
  let exp1 = account.micro_deposit_1 ?? account.micro_deposit_amount1 ?? account.micro_deposit_amounts?.[0];
  let exp2 = account.micro_deposit_2 ?? account.micro_deposit_amount2 ?? account.micro_deposit_amounts?.[1];

  if (exp1 === undefined || exp2 === undefined || exp1 === null || exp2 === null) {
    return res.status(400).json({
      success: false,
      message: 'No pending micro-deposits found for this account. Please initiate bank verification.'
    });
  }

  const userAmt1 = parseFloat(amount1);
  const userAmt2 = parseFloat(amount2);

  if (isNaN(userAmt1) || isNaN(userAmt2)) {
    return res.status(400).json({ success: false, message: 'Invalid verification amounts submitted.' });
  }

  // Two random amounts in [0.10, 0.99] is only ~8,100 combinations -- with
  // no throttle, that's brute-forceable, and a successful guess grants a
  // real +150 trust-score bump. bank_accounts.verification_attempts
  // already exists in the schema for exactly this but was never read or
  // incremented anywhere; wired up here instead of adding a new column.
  const MAX_VERIFICATION_ATTEMPTS = 5;
  const attemptsSoFar = Number(account.verification_attempts) || 0;
  if (attemptsSoFar >= MAX_VERIFICATION_ATTEMPTS) {
    return res.status(423).json({
      success: false,
      message: 'Too many incorrect verification attempts. Please re-initiate bank verification to receive new micro-deposit amounts.'
    });
  }

  const expected1 = Number(exp1);
  const expected2 = Number(exp2);

  // Strictly check user amounts against stored randomly generated micro deposits
  const isMatch = (Math.abs(userAmt1 - expected1) < 0.005 && Math.abs(userAmt2 - expected2) < 0.005) ||
                  (Math.abs(userAmt1 - expected2) < 0.005 && Math.abs(userAmt2 - expected1) < 0.005);

  if (isMatch) {
    try {
      await runSql("UPDATE bank_accounts SET verification_status = 'verified' WHERE id = ?", [accountId]);
      await supabase.from('bank_accounts').update({
        verification_status: 'verified',
        verification_method: 'micro_deposit',
        verified_at: new Date().toISOString()
      }).eq('id', accountId);

      const { data: biz } = await supabase.from('businesses').select('*').eq('id', businessId).single();
      if (biz) {
        const currentScore = biz.trust_score || biz.trustScore || TRUST_SCORE_BASELINE;
        await supabase.from('businesses').update({
          bank_account_opened: true,
          bankAccountOpened: true,
          bank_name: account.bank_name,
          bankName: account.bank_name,
          bank_account_number: account.account_number,
          bankAccountNumber: account.account_number,
          trust_score: clampTrustScore(currentScore + 150),
          trustScore: clampTrustScore(currentScore + 150)
        }).eq('id', businessId);
      }
    } catch (err) {
      logError(err, { context: 'SQLite / Supabase DB sync on verify-amounts' });
    }

    res.json({
      success: true,
      message: 'Bank account verified successfully'
    });
  } else {
    try {
      await supabase.from('bank_accounts').update({ verification_attempts: attemptsSoFar + 1 }).eq('id', accountId);
    } catch (err) {
      logError(err, { context: 'Incrementing verification_attempts on failed verify-amounts' });
    }
    res.status(400).json({
      success: false,
      message: 'Incorrect verification amounts. Please try again.'
    });
  }
});

// GET /api/banking/underwriting/:businessId
router.get('/underwriting/:businessId', async (req, res) => {
  if (!(await assertOwnsBusiness(req, res, req.params.businessId))) return;
  try {
    const data = await bankOperatingLayer.getUnderwritingData(req.params.businessId);
    res.json({ success: true, ...data });
  } catch (err) {
    logError(err, { context: 'banking underwriting data' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/banking/credit-score/:businessId
router.get('/credit-score/:businessId', async (req, res) => {
  if (!(await assertOwnsBusiness(req, res, req.params.businessId))) return;
  try {
    const creditScore = await bankOperatingLayer.generateCreditScore(req.params.businessId);
    res.json({ success: true, ...creditScore });
  } catch (err) {
    logError(err, { context: 'banking credit score generation' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/banking/score/:businessId - the real bank_trust_scores row
// (supabase/migrations/030_bank_verification.sql), matching the shape
// src/components/verification/BankVerification.tsx renders. Nothing in
// this app currently populates this table (no bank transaction sync
// exists yet to feed calculate_bank_trust_score()), so an honest "no
// score yet" is the correct response for every business today -- not a
// fabricated default the way BankOperatingLayer's fallbacks were.
router.get('/score/:businessId', async (req, res) => {
  if (!(await assertOwnsBusiness(req, res, req.params.businessId))) return;
  try {
    const { data, error } = await supabase
      .from('bank_trust_scores')
      .select('*')
      .eq('business_id', req.params.businessId)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      return res.json({ success: true, score: null, message: 'No bank trust score calculated yet -- connect and verify a bank account first.' });
    }
    res.json({
      success: true,
      score: {
        overallScore: data.overall_score,
        accountAgeScore: data.account_age_score,
        transactionVolumeScore: data.transaction_volume_score,
        transactionConsistencyScore: data.transaction_consistency_score,
        averageBalanceScore: data.average_balance_score,
        overdraftScore: data.overdraft_score,
        accountAgeMonths: data.account_age_months,
        transactionCount3Months: data.transaction_count_3months,
        averageBalance: data.average_balance,
        verificationLevel: data.verification_level,
        lastVerifiedAt: data.last_verified_at,
        expiresAt: data.expires_at
      }
    });
  } catch (err) {
    logError(err, { context: 'banking bank trust score lookup' });
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as bankingRoutes };

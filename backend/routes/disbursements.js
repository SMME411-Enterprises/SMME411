// backend/routes/disbursements.js
//
// Real loan disbursement rail. No live bank payout API is integrated here
// (Payfast/Ozow are collection-only gateways -- neither can push money to an
// arbitrary beneficiary bank account), so "real" here means the same thing
// it means at real fintechs without a payout API: generate a genuine,
// bank-compatible bulk-EFT batch file for a human to execute via their own
// online banking, then require a real bank reference number before the
// ledger (business.funding_received, funder_profiles.total_disbursed) is
// ever credited. This replaces the previous behaviour of either faking an
// instant disbursement or refusing outright with no path forward.
//
// Two-phase, matching how real payment ops teams work under dual control:
// 1. POST /disbursements/:applicationId/generate-batch -- validates the
//    application is approved and not yet disbursed, resolves real
//    beneficiary bank details from business_identities (never fabricated),
//    and returns a downloadable CSV batch file + creates a
//    loan_disbursements row (status: pending_confirmation).
// 2. POST /disbursements/:id/confirm -- requires a real bank confirmation
//    reference (the admin actually ran the payment through their bank and
//    is recording what it gave back). Only this step credits real money
//    numbers and marks the application 'disbursed'.
//
// Gated to admins: there is no real funder-user identity mapping in this
// schema yet (funder_profiles has no user_id/auth linkage), so disbursement
// authorization is treated as a platform-admin action for now rather than
// a self-service funder portal action -- a known, separate gap.

import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { impactWarehouse } from '../../src/lib/warehouse/ImpactWarehouse.ts';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { funderTierPricing } from '../../src/lib/funders/FunderTypes.ts';

const router = Router();

router.use(requireAdminRole);

function csvEscape(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildBatchCsv(rows) {
  const header = ['Beneficiary Name', 'Bank Name', 'Account Number', 'Branch Code', 'Account Type', 'Amount', 'Payment Reference'];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push([
      csvEscape(row.beneficiaryName),
      csvEscape(row.bankName),
      csvEscape(row.accountNumber),
      csvEscape(row.branchCode),
      csvEscape('Current/Cheque'),
      csvEscape(row.amount.toFixed(2)),
      csvEscape(row.reference)
    ].join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

// Rounds to the nearest cent -- every value actually stored in the
// schedule or shown to the trader/funder goes through this, rather than
// carrying raw floating-point division results (e.g. R833.333333333333)
// through the loop below unrounded.
function round2(n) {
  return Math.round(n * 100) / 100;
}

// Simple interest amortization schedule, ported from the previous
// client-side ApplicationProcessor.disburseLoan so it can run server-side
// against the service-role client.
//
// This used to accumulate `remainingBalance -= monthlyPayment` (both
// unrounded floats) across up to `approvedTerm` loop iterations with no
// rounding at any step -- real floating-point error compounds with each
// iteration, so a 60-month schedule could end with a remaining balance
// of something like -0.0000000003 instead of exactly 0, and every stored
// payment/fraction carried many more decimal digits than a real cent
// amount ever has. Rounding each per-month fraction once up front bounds
// any residual drift to at most a cent or two across the whole schedule
// (the same reason a real loan's amortization table rounds its final
// instalment) -- the last month then clears the exact rounded remaining
// balance instead of letting that residual compound invisibly.
function buildRepaymentSchedule(approvedAmount, approvedRate, approvedTerm) {
  const totalInterest = round2(approvedAmount * (approvedRate / 100) * (approvedTerm / 12));
  const totalRepay = round2(approvedAmount + totalInterest);
  const monthlyPayment = round2(totalRepay / approvedTerm);
  const interestFraction = round2(totalInterest / approvedTerm);
  const principalFraction = round2(approvedAmount / approvedTerm);

  const schedule = [];
  let remainingBalance = totalRepay;
  for (let i = 1; i <= approvedTerm; i++) {
    const isLastMonth = i === approvedTerm;
    const thisPayment = isLastMonth ? round2(remainingBalance) : monthlyPayment;
    remainingBalance = round2(remainingBalance - thisPayment);
    schedule.push({
      month: i,
      dueDate: new Date(Date.now() + i * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      totalPayment: thisPayment,
      principalPayment: isLastMonth ? round2(thisPayment - interestFraction) : principalFraction,
      interestPayment: interestFraction,
      remainingBalance: Math.max(0, remainingBalance)
    });
  }
  return { schedule, totalRepay };
}

router.post('/:applicationId/generate-batch', async (req, res) => {
  try {
    const { applicationId } = req.params;

    const { data: application, error: appErr } = await supabase
      .from('funding_applications')
      .select('*')
      .eq('id', applicationId)
      .maybeSingle();

    if (appErr || !application) {
      return res.status(404).json({ success: false, error: 'Application not found' });
    }
    if (application.status !== 'approved') {
      return res.status(400).json({ success: false, error: `Application must be 'approved' to disburse (currently '${application.status}')` });
    }

    const { data: existing } = await supabase
      .from('loan_disbursements')
      .select('*')
      .eq('application_id', applicationId)
      .eq('status', 'pending_confirmation')
      .maybeSingle();
    if (existing) {
      return res.status(409).json({ success: false, error: 'A batch is already pending confirmation for this application', disbursementId: existing.id });
    }

    // Defense in depth alongside the application.status === 'approved'
    // check above (which ApplicationSnapshot.ts's reviewApplication() now
    // also never downgrades back from 'disbursed') -- a confirmed
    // disbursement for this application, however it happened, must always
    // block a second real EFT batch from being generated.
    const { data: existingConfirmed } = await supabase
      .from('loan_disbursements')
      .select('id')
      .eq('application_id', applicationId)
      .eq('status', 'confirmed')
      .maybeSingle();
    if (existingConfirmed) {
      return res.status(409).json({ success: false, error: 'This application has already been disbursed and confirmed', disbursementId: existingConfirmed.id });
    }

    const { data: business } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', application.business_id)
      .maybeSingle();
    if (!business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    // Real beneficiary bank details, sourced only from business_identities
    // -- never fabricated. If missing, this fails closed rather than
    // inventing an account to pay out to.
    const { data: identity } = await supabase
      .from('business_identities')
      .select('bank_account_number, bank_name, bank_branch_code')
      .eq('business_id', application.business_id)
      .maybeSingle();

    if (!identity || !identity.bank_account_number || !identity.bank_name) {
      return res.status(400).json({
        success: false,
        error: 'This business has no verified bank account on file (business_identities) -- cannot generate a real disbursement batch until one is added.'
      });
    }

    const decision = application.funder_decision || {};
    const approvedAmount = Number(decision.approvedAmount || application.amount);

    const disbursementId = `disb-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    const batchReference = `SMME411-BATCH-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${disbursementId.slice(-6)}`;

    const csv = buildBatchCsv([{
      beneficiaryName: business.business_name || business.name || 'SMME411 Business',
      bankName: identity.bank_name,
      accountNumber: identity.bank_account_number,
      branchCode: identity.bank_branch_code || '',
      amount: approvedAmount,
      reference: batchReference
    }]);

    const { error: insertErr } = await supabase.from('loan_disbursements').insert({
      id: disbursementId,
      application_id: applicationId,
      business_id: application.business_id,
      funder_id: application.funder_id,
      amount: approvedAmount,
      beneficiary_name: business.business_name || business.name || 'SMME411 Business',
      beneficiary_bank: identity.bank_name,
      beneficiary_account_number: identity.bank_account_number,
      beneficiary_branch_code: identity.bank_branch_code || null,
      batch_reference: batchReference,
      status: 'pending_confirmation'
    });
    if (insertErr) {
      // 23505 (unique_violation) means idx_loan_disbursements_one_active_per_application
      // (464_disbursement_idempotency.sql) caught a concurrent request that
      // raced past the application-level checks above -- this is the real
      // guard against double-disbursement, not just a redundant error path.
      if (insertErr.code === '23505') {
        return res.status(409).json({ success: false, error: 'A disbursement batch was just generated for this application by a concurrent request' });
      }
      logError('[Disbursements] Failed to record pending disbursement:', insertErr.message);
      return res.status(500).json({ success: false, error: 'Could not create disbursement record' });
    }

    logInfo(`[Disbursements] Generated batch ${batchReference} for application ${applicationId} (R${approvedAmount})`);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${batchReference}.csv"`);
    res.setHeader('X-Disbursement-Id', disbursementId);
    res.status(200).send(csv);
  } catch (err) {
    logError('[Disbursements] /generate-batch failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { bankReference } = req.body || {};

    if (!bankReference || !String(bankReference).trim()) {
      return res.status(400).json({ success: false, error: 'A real bank confirmation reference is required to confirm disbursement.' });
    }

    const { data: disbursement, error: fetchErr } = await supabase
      .from('loan_disbursements')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !disbursement) {
      return res.status(404).json({ success: false, error: 'Disbursement not found' });
    }
    if (disbursement.status === 'confirmed') {
      return res.status(200).json({ success: true, alreadyConfirmed: true });
    }
    if (disbursement.status !== 'pending_confirmation') {
      return res.status(400).json({ success: false, error: `Disbursement is '${disbursement.status}', cannot confirm` });
    }

    const { data: application } = await supabase
      .from('funding_applications')
      .select('*')
      .eq('id', disbursement.application_id)
      .maybeSingle();
    if (!application) {
      return res.status(404).json({ success: false, error: 'Associated application not found' });
    }

    const decision = application.funder_decision || {};
    const approvedAmount = Number(decision.approvedAmount || application.amount);
    const approvedRate = Number(decision.approvedRate || application.interest_rate);
    const approvedTerm = Number(decision.approvedTerm || application.term_months);

    const { schedule, totalRepay } = buildRepaymentSchedule(approvedAmount, approvedRate, approvedTerm);

    // Atomically claim this disbursement before writing any of the real
    // money side-effects below. The status === 'confirmed' / !== 'pending_
    // confirmation' checks above only guard against a REDELIVERED/retried
    // request (read, then act), not a genuinely concurrent one landing in
    // the same instant -- two such requests (double-click, a client retry
    // after a slow/ambiguous response) could both read 'pending_confirmation'
    // before either write lands, and both would then double-credit
    // business.funding_received / funder.total_disbursed and insert two
    // funder_transactions success-fee rows below. Conditioning this UPDATE
    // on status still being 'pending_confirmation' and checking it actually
    // affected a row closes that gap -- same atomic-claim pattern already
    // used by certificates.js's and pos-gateway.js's Payfast ITN handlers,
    // and by this file's own idx_loan_disbursements_one_active_per_application
    // constraint for generate-batch.
    const { data: claimedRows, error: claimErr } = await supabase.from('loan_disbursements').update({
      status: 'confirmed',
      bank_confirmation_reference: bankReference,
      confirmed_by: req.adminUser.id,
      confirmed_at: new Date().toISOString()
    }).eq('id', id).eq('status', 'pending_confirmation').select('id');

    if (claimErr) {
      logError(`[Disbursements] Could not claim disbursement ${id}:`, claimErr.message);
      return res.status(500).json({ success: false, error: 'Could not confirm disbursement' });
    }
    if (!claimedRows || claimedRows.length === 0) {
      // Lost the race to a concurrent confirm -- the winner already ran
      // every side-effect below exactly once; respond the same way the
      // read-based idempotency check above would have.
      logInfo(`[Disbursements] Disbursement ${id} already claimed by a concurrent confirm request; skipping duplicate credit.`);
      return res.status(200).json({ success: true, alreadyConfirmed: true });
    }

    await supabase.from('funding_applications').update({
      status: 'disbursed',
      repayment_schedule: schedule,
      next_payment_date: schedule[0].dueDate,
      total_remaining: totalRepay,
      updated_at: new Date().toISOString()
    }).eq('id', application.id);

    // Only now, with a real bank reference in hand, do the ledger numbers
    // investor/funder dashboards trust actually change.
    const { data: business } = await supabase.from('businesses').select('funding_received').eq('id', disbursement.business_id).maybeSingle();
    const currentFunding = Number(business?.funding_received || 0);
    await supabase.from('businesses').update({ funding_received: currentFunding + approvedAmount }).eq('id', disbursement.business_id);

    if (application.funder_id) {
      const { data: funder } = await supabase.from('funder_profiles').select('*').eq('id', application.funder_id).maybeSingle();
      if (funder) {
        await supabase.from('funder_profiles').update({
          total_disbursed: Number(funder.total_disbursed || 0) + approvedAmount,
          updated_at: new Date().toISOString()
        }).eq('id', funder.id);

        // funderTierPricing (src/lib/funders/FunderTypes.ts) defines a
        // distinct successFee per funder tier (0.5% micro_lender through 2%
        // impact_fund/corporate), and FunderHub.tsx shows the funder this
        // exact rate as their contractual "Success Fee Rate" before they
        // onboard -- but this real money-moving code used to always charge
        // a flat 1% regardless of tier, undercharging DFI/impact_fund/
        // corporate funders and overcharging micro_lender funders relative
        // to what they were actually shown. 0.01 stays only as a fallback
        // for a funder row with no (or an unrecognized) tier.
        const feeRate = funderTierPricing[funder.tier]?.successFee ?? 0.01;
        await supabase.from('funder_transactions').insert({
          id: `tx-${Date.now()}`,
          funder_id: funder.id,
          amount: Math.round(approvedAmount * feeRate * 100) / 100,
          type: 'success_fee',
          description: `Success fee for R${approvedAmount.toLocaleString()} loan disbursed (bank ref: ${bankReference})`
        });
      }
    }

    // Real cross-vertical link: a confirmed disbursement is a real capital
    // inflow, so it counts toward the same investor-facing traction numbers
    // (GET /api/impact/investor-evidence) that a confirmed investor
    // commitment does -- both flow through the one real ledger.
    try {
      await impactWarehouse.recordFunding(disbursement.business_id, application.funder_id || null, approvedAmount, 'approved');
    } catch (warehouseErr) {
      logWarn('[Disbursements] Could not record impact-warehouse funding event:', warehouseErr.message);
    }

    // Real cross-vertical link: if this business was originally brought in
    // through a verified agency referral, its referral now legitimately
    // graduates to 'funded' (unlocking the 1% funding-bonus commission) --
    // computed from this real disbursement, not a guess.
    try {
      await supabase
        .from('partner_referrals')
        .update({ status: 'funded', updated_at: new Date().toISOString() })
        .eq('business_id', disbursement.business_id)
        .eq('status', 'onboarded');
    } catch (linkErr) {
      logWarn('[Disbursements] Could not update partner_referrals to funded:', linkErr.message);
    }

    logInfo(`[Disbursements] Confirmed disbursement ${id} for application ${application.id} (bank ref: ${bankReference})`);
    res.json({ success: true, applicationStatus: 'disbursed', amount: approvedAmount });
  } catch (err) {
    logError('[Disbursements] /confirm failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { data: disbursement } = await supabase.from('loan_disbursements').select('*').eq('id', req.params.id).maybeSingle();
    if (!disbursement) {
      return res.status(404).json({ success: false, error: 'Disbursement not found' });
    }
    res.json({ success: true, disbursement });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as disbursementRoutes };

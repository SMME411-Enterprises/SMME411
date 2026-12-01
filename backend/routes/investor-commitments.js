// backend/routes/investor-commitments.js
//
// The investor vertical (src/components/investor/InvestorDashboard.tsx,
// InvestorHub.tsx) had a real NDA-signing gate but nothing behind it once
// signed: no way for an investor to express real capital interest in a
// specific underwritten business, and no way for that interest to ever
// become a real, ledgered funding event. This is the same two-phase
// pattern already proven for loan disbursement and POS gateway payments:
//
// 1. POST /            -- public (there is no real investor identity/auth
//    system yet, the same known, documented gap as funder_profiles/
//    agency_partners). Records an expression of interest as 'pending' --
//    not money, and businesses.funding_received is untouched. Mirrors the
//    existing capital-introduction-request pattern in
//    PublicBusinessProfile.tsx, which already records unmatched investor
//    interest for manual follow-up rather than pretending to auto-contact
//    anyone.
// 2. POST /:id/confirm  -- admin-gated. Requires a real bank confirmation
//    reference (the finance team actually saw the wire land), and only
//    then credits businesses.funding_received and records a real
//    fact_business_funding event (src/lib/warehouse/ImpactWarehouse.ts) so
//    the investor-facing traction numbers (GET /api/impact/investor-evidence)
//    reflect a real capital inflow, not a submission.
// 3. POST /:id/decline  -- admin-gated, for interest that won't convert.

import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { impactWarehouse } from '../../src/lib/warehouse/ImpactWarehouse.ts';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { publicRateLimit } from '../../src/middleware/rate-limit.ts';

const router = Router();

function toCommitmentJson(row) {
  return {
    id: row.id,
    businessId: row.business_id,
    investorName: row.investor_name,
    investorEmail: row.investor_email,
    investorCompany: row.investor_company,
    amount: Number(row.amount),
    instrument: row.instrument,
    note: row.note,
    status: row.status,
    bankConfirmationReference: row.bank_confirmation_reference,
    declineReason: row.decline_reason,
    confirmedAt: row.confirmed_at,
    createdAt: row.created_at
  };
}

router.post('/', publicRateLimit('/api/investor-commitments'), async (req, res) => {
  try {
    const body = req.body || {};
    const { investorName, investorEmail, investorCompany, amount } = body;
    if (!investorName || !investorEmail || !investorCompany) {
      return res.status(400).json({ success: false, error: 'investorName, investorEmail and investorCompany are required' });
    }
    const amountNum = Number(amount);
    if (!amountNum || amountNum <= 0) {
      return res.status(400).json({ success: false, error: 'A positive commitment amount is required' });
    }

    const instrument = ['equity', 'debt', 'revenue_share'].includes(body.instrument) ? body.instrument : 'equity';

    if (body.businessId) {
      const { data: business } = await supabase.from('businesses').select('id').eq('id', body.businessId).maybeSingle();
      if (!business) {
        return res.status(404).json({ success: false, error: 'No business found with that ID' });
      }
    }

    const id = `invcommit-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    const { data, error } = await supabase.from('investor_commitments').insert({
      id,
      business_id: body.businessId || null,
      investor_name: investorName,
      investor_email: investorEmail,
      investor_company: investorCompany,
      amount: amountNum,
      instrument,
      note: body.note || null,
      status: 'pending'
    }).select('*').single();

    if (error) {
      logError('[InvestorCommitments] Failed to record commitment:', error.message);
      return res.status(500).json({ success: false, error: 'Could not record your expression of interest' });
    }

    logInfo(`[InvestorCommitments] New ${instrument} commitment ${id} from ${investorCompany} (R${amountNum}) -- pending, no funds moved yet.`);
    res.json({ success: true, commitment: toCommitmentJson(data) });
  } catch (err) {
    logError('[InvestorCommitments] POST / failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/', requireAdminRole, async (req, res) => {
  try {
    const { data, error } = await supabase.from('investor_commitments').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, commitments: (data || []).map(toCommitmentJson) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/confirm', requireAdminRole, async (req, res) => {
  try {
    const { bankReference } = req.body || {};
    if (!bankReference || !String(bankReference).trim()) {
      return res.status(400).json({ success: false, error: 'A real bank confirmation reference is required to confirm this commitment.' });
    }

    const { data: commitment, error: fetchErr } = await supabase.from('investor_commitments').select('*').eq('id', req.params.id).maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!commitment) return res.status(404).json({ success: false, error: 'Commitment not found' });
    if (commitment.status === 'confirmed') return res.json({ success: true, alreadyConfirmed: true });
    if (commitment.status !== 'pending') {
      return res.status(400).json({ success: false, error: `Commitment is '${commitment.status}', cannot confirm` });
    }

    await supabase.from('investor_commitments').update({
      status: 'confirmed',
      bank_confirmation_reference: bankReference,
      confirmed_by: req.adminUser.id,
      confirmed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).eq('id', commitment.id);

    if (commitment.business_id) {
      const { data: business } = await supabase.from('businesses').select('funding_received').eq('id', commitment.business_id).maybeSingle();
      const current = Number(business?.funding_received || 0);
      await supabase.from('businesses').update({ funding_received: current + Number(commitment.amount) }).eq('id', commitment.business_id);

      try {
        await impactWarehouse.recordFunding(commitment.business_id, null, Number(commitment.amount), 'approved', commitment.id);
      } catch (warehouseErr) {
        logWarn('[InvestorCommitments] Could not record impact-warehouse funding event:', warehouseErr.message);
      }
    }

    logInfo(`[InvestorCommitments] Confirmed ${commitment.instrument} commitment ${commitment.id} (R${commitment.amount}, bank ref: ${bankReference})`);
    res.json({ success: true, amount: Number(commitment.amount) });
  } catch (err) {
    logError('[InvestorCommitments] /confirm failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/decline', requireAdminRole, async (req, res) => {
  try {
    const { reason } = req.body || {};
    const { data: commitment, error: fetchErr } = await supabase.from('investor_commitments').select('*').eq('id', req.params.id).maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!commitment) return res.status(404).json({ success: false, error: 'Commitment not found' });
    if (commitment.status !== 'pending') {
      return res.status(400).json({ success: false, error: `Commitment is '${commitment.status}', cannot decline` });
    }

    const { data, error } = await supabase.from('investor_commitments').update({
      status: 'declined',
      decline_reason: reason || null,
      updated_at: new Date().toISOString()
    }).eq('id', commitment.id).select('*').single();
    if (error) throw error;

    res.json({ success: true, commitment: toCommitmentJson(data) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as investorCommitmentRoutes };

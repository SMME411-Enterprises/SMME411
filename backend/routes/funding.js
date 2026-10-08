// backend/routes/funding.js
//
// FundingApplicationService (src/lib/funding/ApplicationSnapshot.ts) constructs a privileged
// (service-role) Supabase client -- it locks a snapshot of a business's trust/compliance state
// at application time and auto-decides approve/refer/decline from that frozen snapshot, so the
// decision logic must run server-side where it can't be re-run or tampered with from the client.
import { Router } from 'express';
import { fundingApplicationService } from '../../src/lib/funding/ApplicationSnapshot.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';

const router = Router();

// This route IS live: src/components/ai/AIBusinessManager.tsx's "Prepare
// SEFA Funding Package" high-stakes action (triggerSEFAFundingHighStakes)
// calls POST /apply then POST /:applicationId/review as a real, two-step
// SMME-side auto-decisioned quick-application flow. It's a different
// product from src/components/funding/FunderHub.tsx, which is a
// funder-side manual review/disbursement tool writing to the same
// funding_applications table via a separate client-side service
// (src/lib/funders/ApplicationProcessor.ts) -- that overlap is legitimate
// (two entry points into one applications table: automated SEFA
// micro-grant decisioning here, human-underwritten institutional loans
// there), not a stray duplicate. ApplicationSnapshot.ts's insert/update
// calls here used to write camelCase keys (businessId, snapshot,
// createdAt) and a 'referred' status against a real table that only has
// snake_case columns and a status CHECK constraint of
// pending/approved/rejected/disbursed -- guaranteed to fail against a
// real database on every call. Fixed to match the real schema.
router.use(requireAuthenticatedUser);

router.post('/apply', async (req, res) => {
  try {
    const { amount } = req.body || {};
    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ success: false, error: 'A positive numeric amount is required' });
    }
    const own = await getOrCreateOwnBusiness(req.user.id);
    const application = await fundingApplicationService.submitApplication(own.id, amount);
    res.json({ success: true, application });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:applicationId/review', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const result = await fundingApplicationService.reviewApplication(req.params.applicationId, own.id);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as fundingRoutes };

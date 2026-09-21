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

// This tamper-resistant, server-side snapshot service is currently NOT
// the path the real funding UI uses -- src/components/funding/FunderHub.tsx
// calls a separate, client-side src/lib/funders/ApplicationProcessor.ts
// instead, which is exactly the trust-tamperable pattern this file's own
// header comment says it exists to avoid. That's a larger architectural
// gap (which UI to point at this route) beyond an auth fix; adding auth
// here in the meantime since the route was otherwise fully open to
// submitting/deciding a funding application for any businessId.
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
    const result = await fundingApplicationService.reviewApplication(req.params.applicationId);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as fundingRoutes };

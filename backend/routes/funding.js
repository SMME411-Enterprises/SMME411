// backend/routes/funding.js
//
// FundingApplicationService (src/lib/funding/ApplicationSnapshot.ts) constructs a privileged
// (service-role) Supabase client -- it locks a snapshot of a business's trust/compliance state
// at application time and auto-decides approve/refer/decline from that frozen snapshot, so the
// decision logic must run server-side where it can't be re-run or tampered with from the client.
import { Router } from 'express';
import { fundingApplicationService } from '../../src/lib/funding/ApplicationSnapshot.js';

const router = Router();

router.post('/apply', async (req, res) => {
  try {
    const { businessId, amount } = req.body || {};
    if (!businessId || typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ success: false, error: 'businessId and a positive numeric amount are required' });
    }
    const application = await fundingApplicationService.submitApplication(businessId, amount);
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

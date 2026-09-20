// backend/routes/referrals.js
import { Router } from 'express';
import { ReferralSystem } from '../../src/lib/acquisition/referral-system.js';

const router = Router();
const referralSystem = new ReferralSystem();

router.post('/agents/:agentId/code', async (req, res) => {
  try {
    const code = await referralSystem.generateReferralCode(req.params.agentId);
    res.json({ success: true, code });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/track', async (req, res) => {
  try {
    const { referralCode, businessId } = req.body || {};
    if (!referralCode || !businessId) {
      return res.status(400).json({ success: false, error: 'referralCode and businessId are required' });
    }
    await referralSystem.trackReferral(referralCode, businessId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:referralId/convert', async (req, res) => {
  try {
    await referralSystem.convertReferral(req.params.referralId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/partnerships', async (req, res) => {
  try {
    const partnership = await referralSystem.createPartnership(req.body || {});
    res.json({ success: true, partnership });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/partnerships', async (req, res) => {
  try {
    const partnerships = await referralSystem.getPartnerships();
    res.json({ success: true, partnerships });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/agents/:agentId/performance', async (req, res) => {
  try {
    const performance = await referralSystem.getAgentPerformance(req.params.agentId);
    if (!performance) {
      return res.status(404).json({ success: false, error: 'Agent not found' });
    }
    res.json({ success: true, ...performance });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as referralRoutes };

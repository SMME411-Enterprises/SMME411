// backend/routes/coach.js
import { Router } from 'express';
import { AutomaticBusinessCoach } from '../../src/lib/coach/automatic-business-coach.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';

const router = Router();
const automaticBusinessCoach = new AutomaticBusinessCoach();

// Previously fully unauthenticated, trusting a client-supplied businessId
// with no ownership check, so anyone could pull another business's
// monitoring alerts.
router.post('/:businessId/monitor', requireAuthenticatedUser, async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    if (own.id !== req.params.businessId) {
      return res.status(403).json({ success: false, error: 'Forbidden: not your business' });
    }
    const alerts = await automaticBusinessCoach.monitorBusiness(req.params.businessId);
    res.json({ success: true, alerts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as coachRoutes };

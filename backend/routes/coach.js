// backend/routes/coach.js
import { Router } from 'express';
import { AutomaticBusinessCoach } from '../../src/lib/coach/automatic-business-coach.js';

const router = Router();
const automaticBusinessCoach = new AutomaticBusinessCoach();

router.post('/:businessId/monitor', async (req, res) => {
  try {
    const alerts = await automaticBusinessCoach.monitorBusiness(req.params.businessId);
    res.json({ success: true, alerts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as coachRoutes };

// backend/routes/trust.js
import { Router } from 'express';
import { scoringRoutes } from './trust/scoring.js';
import { paymentsRoutes } from './trust/payments.js';
import { verificationRoutes } from './trust/verification.js';

const router = Router();

router.use('/', scoringRoutes);
router.use('/', verificationRoutes);
router.use('/', paymentsRoutes);

export { router as trustRoutes, scoringRoutes, paymentsRoutes, verificationRoutes };
export default router;

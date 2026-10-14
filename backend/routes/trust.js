// backend/routes/trust.js
import { Router } from 'express';
import { scoringRoutes } from './trust/scoring.js';
import { paymentsRoutes } from './trust/payments.js';
import { verificationRoutes } from './trust/verification.js';

const router = Router();

// Mount order matters here. scoringRoutes and verificationRoutes both apply
// a blanket `router.use(requireAuthenticatedUser)` with no path restriction
// -- that middleware runs for EVERY request that enters their sub-router
// (since it's mounted at '/' with no path filter), not just requests that
// match one of their own routes. If either were mounted before
// paymentsRoutes, an unauthenticated request to one of paymentsRoutes' own
// public routes (e.g. GET /pricing, or the Ozow webhook at
// POST /payments/ozow/notify, which authenticates via its own HMAC
// signature check rather than a bearer token) would be rejected with 401
// before Express ever got a chance to try paymentsRoutes at all. Mounting
// paymentsRoutes first lets its own routes match (and its own, more
// granular per-route auth apply) before either blanket-auth router gets a
// chance to intercept the request.
router.use('/', paymentsRoutes);
router.use('/', scoringRoutes);
router.use('/', verificationRoutes);

export { router as trustRoutes, scoringRoutes, paymentsRoutes, verificationRoutes };
export default router;

// backend/middleware/cronAuth.js
//
// Shared by every route a scheduled GitHub Actions job calls with no
// Supabase session at all, only a shared secret (backend/cron/
// activate-cron-jobs.sh). Previously duplicated inline in
// backend/routes/advisor-business.js; extracted here so a second (and
// now third) cron-facing route doesn't re-copy the same security-
// sensitive check. Fails closed if CRON_SECRET isn't configured, rather
// than leaving an unauthenticated endpoint reachable.
import { safeCompareHmac } from '../lib/webhookAuth.js';

export function requireCronSecret(req, res, next) {
  const configured = process.env.CRON_SECRET;
  if (!configured) {
    return res.status(503).json({ success: false, error: 'CRON_SECRET is not configured for this deployment.' });
  }
  const provided = req.headers['x-cron-secret'];
  if (!provided || !safeCompareHmac(String(provided), String(configured))) {
    return res.status(401).json({ success: false, error: 'Unauthorized: invalid or missing cron secret.' });
  }
  return next();
}

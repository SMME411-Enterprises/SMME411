// backend/routes/scheduled-emails.js
//
// Cron-facing routes for the two remaining backend/config/email-templates.js
// templates that needed a brand-new scheduled job rather than an existing
// event to hook into (see docs/email_plan.md Phase 5.1) -- called by
// backend/cron/activate-cron-jobs.sh, which has no Supabase session at
// all, only the shared CRON_SECRET (requireCronSecret, backend/
// middleware/cronAuth.js).
import { Router } from 'express';
import { requireCronSecret } from '../middleware/cronAuth.js';
import { sendCertificateExpiryReminders } from '../lib/certificate-expiry-reminders.js';
import { sendMonthlyPerformanceReports } from '../lib/monthly-performance-reports.js';
import { sendInvestorWeeklyReports } from '../lib/investor-weekly-report.js';
import { sendFunderPortfolioReports } from '../lib/funder-portfolio-report.js';
import { escalateUnacknowledgedAlerts } from '../lib/alert-escalation.js';
import { logError } from '../../src/lib/logger.js';

const router = Router();

// All three routes below shared the same try/{run, respond}/catch/logError
// shape, differing only in which function they ran and the context label
// on a failure -- one small wrapper instead of three copies of it.
function cronRoute(label, fn) {
  return async (req, res) => {
    try {
      const result = await fn();
      res.json({ success: true, ...result });
    } catch (err) {
      logError(err, { context: `scheduled-emails ${label}` });
      res.status(500).json({ success: false, error: err.message });
    }
  };
}

// POST /api/scheduled-emails/certificate-expiry-reminders -- intended
// cadence: once daily. Checks every active certification for one at
// exactly 30/14/7 days from expiry and sends complianceAlert.
router.post('/certificate-expiry-reminders', requireCronSecret, cronRoute('certificate-expiry-reminders', sendCertificateExpiryReminders));

// POST /api/scheduled-emails/monthly-performance-reports -- intended
// cadence: once monthly (1st of the month). Sends monthlyPerformance to
// every business with a resolvable email, covering the month that just
// ended.
router.post('/monthly-performance-reports', requireCronSecret, cronRoute('monthly-performance-reports', sendMonthlyPerformanceReports));

// POST /api/scheduled-emails/investor-weekly-report -- intended cadence:
// once weekly. Sends investorWeeklyReport to every active row in
// investor_report_subscriptions, covering the 7 days that just ended.
router.post('/investor-weekly-report', requireCronSecret, cronRoute('investor-weekly-report', sendInvestorWeeklyReports));

// POST /api/scheduled-emails/funder-portfolio-report -- intended cadence:
// once monthly (1st of the month). Sends funderPortfolioReport to every
// active, emailable row in funder_profiles, covering the month that just
// ended, computed from that funder's own funding_applications rows.
router.post('/funder-portfolio-report', requireCronSecret, cronRoute('funder-portfolio-report', sendFunderPortfolioReports));

// POST /api/scheduled-emails/alert-escalation -- intended cadence: every
// 15 minutes. Finds every 'critical' system_alerts row unacknowledged for
// more than 15 minutes and emails ALERT_ESCALATION_EMAIL (skips honestly
// if that env var isn't set -- no real recipient to email yet).
router.post('/alert-escalation', requireCronSecret, cronRoute('alert-escalation', escalateUnacknowledgedAlerts));

export { router as scheduledEmailsRoutes };

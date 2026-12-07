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
import { logError } from '../../src/lib/logger.js';

const router = Router();

// POST /api/scheduled-emails/certificate-expiry-reminders -- intended
// cadence: once daily. Checks every active certification for one at
// exactly 30/14/7 days from expiry and sends complianceAlert.
router.post('/certificate-expiry-reminders', requireCronSecret, async (req, res) => {
  try {
    const result = await sendCertificateExpiryReminders();
    res.json({ success: true, ...result });
  } catch (err) {
    logError(err, { context: 'scheduled-emails certificate-expiry-reminders' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/scheduled-emails/monthly-performance-reports -- intended
// cadence: once monthly (1st of the month). Sends monthlyPerformance to
// every business with a resolvable email, covering the month that just
// ended.
router.post('/monthly-performance-reports', requireCronSecret, async (req, res) => {
  try {
    const result = await sendMonthlyPerformanceReports();
    res.json({ success: true, ...result });
  } catch (err) {
    logError(err, { context: 'scheduled-emails monthly-performance-reports' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/scheduled-emails/investor-weekly-report -- intended cadence:
// once weekly. Sends investorWeeklyReport to every active row in
// investor_report_subscriptions, covering the 7 days that just ended.
router.post('/investor-weekly-report', requireCronSecret, async (req, res) => {
  try {
    const result = await sendInvestorWeeklyReports();
    res.json({ success: true, ...result });
  } catch (err) {
    logError(err, { context: 'scheduled-emails investor-weekly-report' });
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as scheduledEmailsRoutes };

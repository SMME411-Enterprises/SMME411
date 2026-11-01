// backend/routes/advisor-business.js
//
// Owner-facing Business Advisor for the Command Centre -- distinct from
// /api/advisor/chat (ai.js), which coaches SMME411's end-user traders
// about THEIR OWN business. This advises SMME411's founder about
// SMME411 the company, running the six standing instructions from
// backend/lib/business-advisor.js on a schedule (see backend/cron/
// activate-cron-jobs.sh) so the founder finds fresh analysis waiting each
// morning instead of monitoring dashboards and having to ask for it.
import { Router } from 'express';
import { supabase } from '../shared.js';
import { logInfo, logError, logWarn } from '../../src/lib/logger.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { rateLimitMiddleware } from '../../src/lib/rate-limit/RateLimiter.ts';
import { safeCompareHmac } from '../lib/webhookAuth.js';
import {
  generateAdvisorReport,
  getReportDefinition,
  ADVISOR_REPORT_TYPES,
  DAILY_REPORT_TYPES,
  WEEKLY_REPORT_TYPES
} from '../lib/business-advisor.js';

const router = Router();

async function persistReport(report, triggeredBy) {
  const { error } = await supabase.from('business_advisory_reports').insert({
    report_type: report.type,
    label: report.label,
    cadence: report.cadence,
    content: report.content,
    model: report.model,
    metrics_snapshot: report.metricsSnapshot,
    triggered_by: triggeredBy,
    generated_at: report.generatedAt
  });
  if (error) {
    // The report was still generated successfully -- surface it to the
    // caller either way, but log loudly, since a persistence failure here
    // means tomorrow's "latest report" read will silently fall back to an
    // older one instead of today's.
    logError(error, { context: 'business_advisory_reports insert', reportType: report.type });
  }
}

async function latestReportFor(type) {
  const { data, error } = await supabase
    .from('business_advisory_reports')
    .select('*')
    .eq('report_type', type)
    .order('generated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    logWarn('[Advisor] Failed to read latest report:', error.message);
    return null;
  }
  return data;
}

// -------------------------------------------------------------------------
// Admin-facing routes (Command Centre UI) -- gated the same way every
// other Command Centre surface is: a real Supabase session whose
// profiles.role is 'admin'.
// -------------------------------------------------------------------------

// GET /api/advisor/business/latest -- the latest stored report for every
// type in one call, so the Command Centre tab can render all six without
// six round trips. Deliberately a cheap DB read, never a live Gemini call.
router.get('/latest', requireAdminRole, async (req, res) => {
  try {
    const reports = await Promise.all(ADVISOR_REPORT_TYPES.map((type) => latestReportFor(type)));
    const byType = {};
    ADVISOR_REPORT_TYPES.forEach((type, i) => { byType[type] = reports[i]; });
    res.json({ success: true, reports: byType, configured: !!process.env.GEMINI_API_KEY });
  } catch (err) {
    logError(err, { context: 'advisor latest' });
    res.status(500).json({ success: false, error: 'Could not load advisor reports.' });
  }
});

// POST /api/advisor/business/:type/generate -- force a fresh report right
// now (e.g. "Regenerate" in the UI). Rate-limited since each call is a
// real, billed Gemini request.
router.post('/:type/generate', requireAdminRole, rateLimitMiddleware('/api/advisor/business/generate'), async (req, res) => {
  const { type } = req.params;
  if (!getReportDefinition(type)) {
    return res.status(400).json({ success: false, error: `Unknown advisor report type: "${type}"` });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      success: false,
      configured: false,
      error: 'The Business Advisor is not configured for this deployment (missing GEMINI_API_KEY).'
    });
  }

  try {
    const report = await generateAdvisorReport(type);
    await persistReport(report, 'manual');
    logInfo(`[Advisor] Generated "${type}" report on demand (model: ${report.model}).`);
    res.json({ success: true, report });
  } catch (err) {
    logError(err, { context: 'advisor generate', reportType: type });
    res.status(502).json({ success: false, error: `Could not generate the "${type}" report: ${err.message}` });
  }
});

// -------------------------------------------------------------------------
// Cron-facing routes -- called by backend/cron/activate-cron-jobs.sh, which
// has no Supabase session at all, only a shared secret. Fails closed if
// CRON_SECRET isn't configured, rather than leaving an unauthenticated
// endpoint that can trigger billed Gemini calls on request.
// -------------------------------------------------------------------------

function requireCronSecret(req, res, next) {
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

async function runReportBatch(types, res, batchLabel) {
  const results = [];
  for (const type of types) {
    try {
      const report = await generateAdvisorReport(type);
      await persistReport(report, 'cron');
      results.push({ type, success: true });
      logInfo(`[Advisor] Cron-generated "${type}" report (model: ${report.model}).`);
    } catch (err) {
      logError(err, { context: `advisor cron ${batchLabel}`, reportType: type });
      results.push({ type, success: false, error: err.message });
    }
  }
  const allOk = results.every((r) => r.success);
  res.status(allOk ? 200 : 207).json({ success: allOk, results });
}

// POST /api/advisor/business/run-daily -- the five daily instructions
// (strategist, market opportunities, marketing strategy, bottleneck
// diagnosis, revenue growth plan).
router.post('/run-daily', requireCronSecret, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ success: false, error: 'GEMINI_API_KEY is not configured.' });
  }
  await runReportBatch(DAILY_REPORT_TYPES, res, 'run-daily');
});

// POST /api/advisor/business/run-weekly -- the weekly business-advisor
// review.
router.post('/run-weekly', requireCronSecret, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ success: false, error: 'GEMINI_API_KEY is not configured.' });
  }
  await runReportBatch(WEEKLY_REPORT_TYPES, res, 'run-weekly');
});

export { router as advisorBusinessRoutes };
export default router;

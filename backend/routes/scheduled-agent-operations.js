// backend/routes/scheduled-agent-operations.js
//
// Cron-facing route for the AI agent workforce's daily/weekly reports
// (src/lib/agents/agent-orchestrator.ts), mirroring backend/routes/
// scheduled-emails.js's pattern: called by backend/cron/
// activate-cron-jobs.sh via .github/workflows/scheduled-jobs.yml, which
// has no Supabase session at all, only the shared CRON_SECRET
// (requireCronSecret, backend/middleware/cronAuth.js).
//
// This used to run from an in-process setInterval/setTimeout inside
// backend/server.js instead -- the one scheduled task in this codebase
// not driven by the same GitHub Actions cron every other scheduled job
// uses. That's both an architectural inconsistency and a real reliability
// gap: an in-process timer only fires if the same long-lived Node process
// stays running continuously, so on any restart-heavy host (serverless,
// autoscaled, or just a redeploy) the daily/weekly agent-workforce report
// would silently stop firing, with nothing surfacing that failure (unlike
// a GitHub Actions run, which goes red and is visible in the Actions tab).
import { Router } from 'express';
import { requireCronSecret } from '../middleware/cronAuth.js';
import { orchestrator } from './agents.js';
import { logError } from '../../src/lib/logger.js';

const router = Router();

// POST /api/scheduled-agent-operations/run -- intended cadence: once
// daily. Runs both the platform-wide daily operations report and that
// day's themed weekly-workforce report (Monday: Leadership, Tuesday:
// Product, ... -- see weekly-operations.ts) so all seven themes rotate
// through across a week, same as the in-process version this replaces.
router.post('/run', requireCronSecret, async (req, res) => {
  try {
    const [dailyResult, weeklyResult] = await Promise.allSettled([
      orchestrator.runDailyOperations('scheduler'),
      orchestrator.runWeeklyOperations('scheduler')
    ]);

    if (dailyResult.status === 'rejected') {
      logError(dailyResult.reason, { context: 'scheduled-agent-operations daily' });
    }
    if (weeklyResult.status === 'rejected') {
      logError(weeklyResult.reason, { context: 'scheduled-agent-operations weekly' });
    }

    const anyFailed = dailyResult.status === 'rejected' || weeklyResult.status === 'rejected';
    res.status(anyFailed ? 500 : 200).json({
      success: !anyFailed,
      daily: dailyResult.status === 'fulfilled' ? dailyResult.value : { error: dailyResult.reason?.message },
      weekly: weeklyResult.status === 'fulfilled' ? weeklyResult.value : { error: weeklyResult.reason?.message }
    });
  } catch (err) {
    logError(err, { context: 'scheduled-agent-operations run' });
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as scheduledAgentOperationsRoutes };

// backend/routes/health.js
import { Router } from 'express';
import { pool } from '../shared.js';
import { EmailService, transporter, emailConfig } from '../config/email.js';
import { logError } from '../../src/lib/logger.js';
import { captureException, isSentryConfigured } from '../lib/sentry.js';
import { getMockFallbackStats } from '../shared.js';

const router = Router();

// POST /api/sentry-ingest -- landing point for src/lib/sentry.ts's
// client-side error reports. This used to only call logError() locally
// despite claiming to "sync with Sentry SaaS dashboard ingestion API" --
// captureException now actually POSTs to Sentry's real store endpoint when
// SENTRY_DSN is configured (backend/lib/sentry.js), and still logs locally
// either way.
router.post('/sentry-ingest', async (req, res) => {
  const { error, stack, environment, extra } = req.body || {};
  const err = new Error(error || 'Unknown client error');
  err.stack = stack || err.stack;
  const result = await captureException(err, { context: 'sentry-ingest', environment, ...extra });
  res.json({ success: true, forwarded: result.sent });
});

async function checkHealthResponse() {
  let dbStatus = 'unknown';
  try {
    await pool.query('SELECT 1');
    dbStatus = 'healthy';
  } catch (error) {
    dbStatus = 'unhealthy';
  }

  // Previously reported fixed `routes: {trust: true, verification: true, ...}`
  // booleans regardless of whether anything was actually reachable, and no
  // real signal at all. Reports what's actually known instead: real DB
  // connectivity, whether error reporting is actually wired to a real
  // Sentry project, and how many times the Supabase client has silently
  // fallen back to its in-memory mock (see backend/shared.js) -- a
  // persistently non-zero count means real database calls are failing in
  // this environment right now.
  return {
    status: dbStatus === 'healthy' ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    version: '5.2.0',
    database: dbStatus,
    errorReporting: isSentryConfigured() ? 'connected' : 'local-log-only',
    mockFallbacks: getMockFallbackStats()
  };
}

router.get('/', async (req, res) => {
  res.json(await checkHealthResponse());
});

router.get('/health', async (req, res) => {
  res.json(await checkHealthResponse());
});

router.get('/db', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy', database: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'unhealthy', error: error.message });
  }
});

router.get('/email', async (req, res) => {
  try {
    const emailService = new EmailService();
    const stats = emailService.getStats();
    
    if (transporter && emailConfig.auth.user && emailConfig.auth.pass) {
      try {
        await transporter.verify();
      } catch (e) {
        console.warn('Transporter verify failed:', e.message);
      }
    }
    
    res.json({
      status: 'healthy',
      provider: 'GoDaddy Pro Plus',
      dailyLimit: stats.maxPerDay || 500,
      dailyUsed: stats.dailyCount || 0,
      remaining: (stats.maxPerDay || 500) - (stats.dailyCount || 0),
      mode: stats.isSMTPConfigured ? 'live' : 'simulated'
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// This used to report fixed, fabricated status/latency numbers for every
// component (database, whatsapp, ai, payments) regardless of whether they
// were actually reachable, plus invented aggregate request/error-rate
// metrics that no part of this app tracks. The database check below is
// real (mirrors GET /db); the rest are honestly reported as unmonitored
// rather than a made-up "healthy" reading, and only `uptime` -- the one
// real number available here -- is reported for metrics.
router.all('/monitor', async (req, res) => {
  const dbCheck = { status: 'unknown' };
  try {
    const start = Date.now();
    await pool.query('SELECT 1');
    dbCheck.status = 'healthy';
    dbCheck.latency = Date.now() - start;
  } catch (error) {
    dbCheck.status = 'unhealthy';
    dbCheck.error = error.message;
  }

  const fallbackStats = getMockFallbackStats();

  res.json({
    status: dbCheck.status === 'healthy' && fallbackStats.count === 0 ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    components: {
      database: dbCheck,
      api: { status: 'healthy' },
      errorReporting: { status: isSentryConfigured() ? 'connected' : 'local-log-only' },
      whatsapp: { status: 'not_monitored' },
      ai: { status: 'not_monitored' },
      payments: { status: 'not_monitored' }
    },
    metrics: {
      uptime: process.uptime(),
      // A non-zero count means the "real" Supabase client has silently
      // substituted its in-memory mock for at least one query since this
      // process started -- see backend/shared.js's createSafeSupabaseClient.
      // That's a real production incident signal, not noise: every route
      // touched keeps responding "successfully" while actually reading/
      // writing nothing durable.
      supabaseMockFallbacks: fallbackStats
    }
  });
});

export { router as healthRoutes };

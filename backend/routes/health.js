// backend/routes/health.js
import { Router } from 'express';
import { pool, supabase } from '../shared.js';
import { EmailService, transporter, emailConfig } from '../config/email.js';
import { logError } from '../../src/lib/logger.js';
import { captureException, isSentryConfigured } from '../lib/sentry.js';
import { getMockFallbackStats } from '../shared.js';

const router = Router();

// Every route in this app except this file's own DATABASE_URL-based `pool`
// checks below reaches the database through the `supabase` client (HTTPS
// REST, port 443) -- `pool` is a raw Postgres wire-protocol connection
// (typically port 5432/6543) that's only ever instantiated from the
// optional DATABASE_URL env var and has no other caller anywhere in the
// codebase. The three checks below used to treat `pool` as THE database
// health signal, which is backwards: on any host that blocks arbitrary
// outbound ports (e.g. GoDaddy's Node.js Hosting, which only allows 80/443
// and its own managed MySQL), `pool` can never connect and these endpoints
// would report "degraded" forever even though the database the app
// actually uses is completely healthy. `checkSupabaseHealth` exercises the
// real path; `checkPoolHealth` is now informational and only factors into
// the overall status when DATABASE_URL is actually configured.
async function checkSupabaseHealth() {
  try {
    const { error } = await supabase.from('businesses').select('id').limit(1);
    if (error) throw error;
    return { status: 'healthy' };
  } catch (error) {
    return { status: 'unhealthy', error: error.message };
  }
}

async function checkPoolHealth() {
  if (!process.env.DATABASE_URL) {
    return { status: 'not_configured' };
  }
  try {
    await pool.query('SELECT 1');
    return { status: 'healthy' };
  } catch (error) {
    return { status: 'unhealthy', error: error.message };
  }
}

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
  const supabaseHealth = await checkSupabaseHealth();
  const poolHealth = await checkPoolHealth();

  // Previously reported fixed `routes: {trust: true, verification: true, ...}`
  // booleans regardless of whether anything was actually reachable, and no
  // real signal at all. Reports what's actually known instead: real DB
  // connectivity, whether error reporting is actually wired to a real
  // Sentry project, and how many times the Supabase client has silently
  // fallen back to its in-memory mock (see backend/shared.js) -- a
  // persistently non-zero count means real database calls are failing in
  // this environment right now.
  const overallHealthy = supabaseHealth.status === 'healthy' && poolHealth.status !== 'unhealthy';

  return {
    status: overallHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    version: '5.2.0',
    database: supabaseHealth.status,
    databaseDetail: { supabase: supabaseHealth, directPostgres: poolHealth },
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
  const supabaseHealth = await checkSupabaseHealth();
  const poolHealth = await checkPoolHealth();
  const healthy = supabaseHealth.status === 'healthy' && poolHealth.status !== 'unhealthy';

  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'healthy' : 'unhealthy',
    database: supabaseHealth.status === 'healthy' ? 'connected' : 'disconnected',
    supabase: supabaseHealth,
    directPostgres: poolHealth
  });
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
    
    // ACTIVE_EMAIL_PROVIDER picks which real provider (if either is
    // actually configured) handles delivery -- isSMTPConfigured alone
    // used to decide "live" even when SendGrid was the selected provider,
    // which would report "simulated" while SendGrid was really sending.
    const isSendGridProvider = stats.activeProvider === 'sendgrid';
    const isLive = isSendGridProvider ? stats.isSendGridConfigured : stats.isSMTPConfigured;

    // This Titan mailbox's own configured daily/hourly buffer (see
    // emailConfig.rateLimit in backend/config/email.js) doesn't apply to
    // SendGrid deliveries -- that's a separate account-level throughput.
    const dailyLimit = isSendGridProvider ? null : (stats.maxPerDay || 300);
    const dailyUsed = isSendGridProvider ? null : (stats.dailyCount || 0);
    const hourlyLimit = isSendGridProvider ? null : (stats.maxPerHour || 50);
    const hourlyUsed = isSendGridProvider ? null : (stats.hourlyCount || 0);

    res.json({
      status: 'healthy',
      provider: isSendGridProvider ? 'SendGrid' : 'Titan Mail',
      // Flat fields kept for existing callers.
      dailyLimit,
      dailyUsed,
      hourlyLimit,
      hourlyUsed,
      remaining: dailyLimit === null ? null : dailyLimit - dailyUsed,
      mode: isLive ? 'live' : 'simulated',
      // Nested shape additionally provided for callers that want it
      // grouped (docs/email_plan.md's monitoring checklist).
      daily: dailyLimit === null ? null : { used: dailyUsed, limit: dailyLimit, remaining: dailyLimit - dailyUsed },
      hourly: hourlyLimit === null ? null : { used: hourlyUsed, limit: hourlyLimit, remaining: hourlyLimit - hourlyUsed },
      timestamp: new Date().toISOString()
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
  const start = Date.now();
  const supabaseHealth = await checkSupabaseHealth();
  const latency = Date.now() - start;
  const poolHealth = await checkPoolHealth();

  const fallbackStats = getMockFallbackStats();
  const dbOk = supabaseHealth.status === 'healthy' && poolHealth.status !== 'unhealthy' && fallbackStats.count === 0;

  res.json({
    status: dbOk ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    components: {
      database: { ...supabaseHealth, latency, directPostgres: poolHealth },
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

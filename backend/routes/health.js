// backend/routes/health.js
import { Router } from 'express';
import { pool } from '../shared.js';
import { EmailService, transporter, emailConfig } from '../config/email.js';
import { logError } from '../../src/lib/logger.js';

const router = Router();

// POST /api/sentry-ingest -- landing point for src/lib/sentry.ts's client-side error reports
router.post('/sentry-ingest', (req, res) => {
  const { error, stack, environment, extra } = req.body || {};
  logError(error || 'Unknown client error', { context: 'sentry-ingest', stack, environment, extra });
  res.json({ success: true });
});

const checkHealthResponse = () => ({
  status: 'healthy',
  timestamp: new Date().toISOString(),
  version: '5.2.0',
  routes: {
    trust: true,
    verification: true,
    business: true,
    kazang: true,
    whatsapp: true,
    health: true
  }
});

router.get('/', (req, res) => {
  res.json(checkHealthResponse());
});

router.get('/health', (req, res) => {
  res.json(checkHealthResponse());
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

  res.json({
    status: dbCheck.status === 'healthy' ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    components: {
      database: dbCheck,
      api: { status: 'healthy' },
      whatsapp: { status: 'not_monitored' },
      ai: { status: 'not_monitored' },
      payments: { status: 'not_monitored' }
    },
    metrics: {
      uptime: process.uptime()
    }
  });
});

export { router as healthRoutes };

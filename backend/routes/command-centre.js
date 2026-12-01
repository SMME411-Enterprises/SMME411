// backend/routes/command-centre.js
import os from 'os';
import { Router } from 'express';
import { logInfo, logError } from '../../src/lib/logger.js';
import { restore } from '../../src/lib/db/softDelete.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { isValidProviderKey } from '../shared.js';
import { getLaunchChecklist } from '../../src/lib/launch-readiness.ts';
import { WhiteLabelPlatform } from '../../src/lib/white-label/white-label-platform.ts';
import { Observability } from '../../src/lib/monitoring/observability.ts';
import { gatherFounderMetrics } from '../lib/business-metrics.js';

const whiteLabelPlatform = new WhiteLabelPlatform();

const router = Router();

// Every route below acts on real system state (agent toggles, deployments,
// soft-delete restores) and is gated on a verified Supabase session whose
// profiles.role is 'admin' -- see backend/middleware/adminAuth.js. There is
// no separate backend login: the frontend signs in with Supabase Auth
// directly and sends the resulting access token as a Bearer header.
router.use(requireAdminRole);

// Tables admins are allowed to restore a soft-deleted row on (deliberately
// allowlisted rather than accepting an arbitrary table name from the client).
const RESTORABLE_TABLES = new Set(['businesses', 'certificates', 'partnerships']);

// In-memory DEMO state for the /agents, /agent/toggle, /logs, /deploy, and
// /action routes below. None of these name a real background process --
// there is no CIPC sync worker, SEFA matcher, or scheduled WhatsApp/trust
// batch job anywhere in this codebase (real automation lives in
// src/lib/agents/agent-orchestrator.ts, surfaced via AgentOrchestratorPanel,
// a separate component). No live frontend calls these routes (confirmed via
// repo-wide search; the only references are an illustrative curl example in
// OpsConsole.tsx's docs tab and an auth-gating test) -- they exist to
// demonstrate the shape of a future admin automation panel. Every response
// below is explicitly flagged `simulated: true` so a direct API caller
// can't mistake this seed data for real telemetry.
let agentsState = [
  { id: 'bot-1', name: 'CIPC Sync Agent [DEMO]', type: 'compliance', status: 'running', uptime: 99.8, throughput: '42 ops/m', lastError: null },
  { id: 'bot-2', name: 'SEFA Funder Matcher [DEMO]', type: 'funding', status: 'running', uptime: 100, throughput: '18 ops/m', lastError: null },
  { id: 'bot-3', name: 'WhatsApp Bot Router [DEMO]', type: 'whatsapp', status: 'running', uptime: 99.9, throughput: '114 ops/m', lastError: null },
  { id: 'bot-4', name: 'Trust Score Engine [DEMO]', type: 'trust', status: 'running', uptime: 100, throughput: '65 ops/m', lastError: null }
];

let systemLogs = [
  { id: 'log-1', timestamp: new Date().toISOString(), level: 'info', source: 'CIPC Worker [DEMO]', message: '[SIMULATED] No real CIPC sync worker exists -- this is seed demo data.' },
  { id: 'log-2', timestamp: new Date().toISOString(), level: 'info', source: 'WhatsApp Gateway [DEMO]', message: '[SIMULATED] No real scheduled handshake job exists -- this is seed demo data.' },
  { id: 'log-3', timestamp: new Date().toISOString(), level: 'warn', source: 'SEFA Matcher [DEMO]', message: '[SIMULATED] No real SEFA matcher exists -- this is seed demo data.' },
  { id: 'log-4', timestamp: new Date().toISOString(), level: 'info', source: 'Trust Engine [DEMO]', message: '[SIMULATED] No real scheduled trust-score batch job exists -- this is seed demo data.' }
];

// GET /api/command-centre/health -- cpu/memory are real host-level readings
// (os.loadavg()/os.freemem()). requestsPerMinute/errorRate/responseTime now
// come from src/lib/monitoring/observability.ts's Observability, wired as
// Express middleware in backend/server.js (tracks every request since
// process start; resets on restart/redeploy, so still not a durable
// historical series). queriesPerSec/connections/whatsapp.messagesPerMinute/
// queue.pending stay null -- no DB query counter, connection pool (the
// Supabase client talks over HTTPS, not a pooled connection), queue, or
// WhatsApp-throughput tracking pipeline exists on this backend yet.
router.get('/health', (req, res) => {
  const cpuPercent = Math.min(100, Math.round((os.loadavg()[0] / Math.max(1, os.cpus().length)) * 100));
  const memPercent = Math.round((1 - os.freemem() / os.totalmem()) * 100);
  const obsMetrics = Observability.getMetrics();
  const uptimeMinutes = process.uptime() / 60;
  const requestsPerMinute = uptimeMinutes > 0 ? Math.round(obsMetrics.requestCount / uptimeMinutes) : 0;

  res.json({
    success: true,
    systemHealth: {
      api: { status: 'healthy', responseTime: Math.round(obsMetrics.apiLatency) },
      database: { status: 'unknown', connections: null },
      whatsapp: { status: 'unknown', messagesPerMinute: null },
      queue: { status: 'unknown', pending: null }
    },
    metrics: {
      cpu: cpuPercent,
      memory: memPercent,
      connections: null,
      queriesPerSec: null,
      requestsPerMinute,
      errorRate: Math.round(obsMetrics.errorRate * 10000) / 10000,
      queueLength: null
    },
    monitoringNote: 'cpu/memory/requestsPerMinute/errorRate/responseTime are real, tracked since this process started (resets on restart/redeploy). queriesPerSec, DB connection pool size, queue depth, and WhatsApp message rate still have no real tracking pipeline on this backend.'
  });
});

// GET /api/command-centre/integrations/status -- reports which external
// integrations actually have live credentials configured on this
// deployment, rather than the static "everything is connected" list
// IntegrationsTab.tsx/IntegrationCard.tsx used to hardcode client-side
// (including a Connect/Disconnect toggle that only flipped local UI state
// after a fake delay and never called any backend).
router.get('/integrations/status', (req, res) => {
  const whatsappMeta = isValidProviderKey(process.env.WHATSAPP_TOKEN) && isValidProviderKey(process.env.WHATSAPP_PHONE_ID);
  const whatsappWhatChimp = isValidProviderKey(process.env.WHATCHIMP_API_KEY) && isValidProviderKey(process.env.WHATCHIMP_PHONE_NUMBER_ID);
  const payfast = isValidProviderKey(process.env.PAYFAST_MERCHANT_ID) && isValidProviderKey(process.env.PAYFAST_PASSPHRASE);
  const ozow = isValidProviderKey(process.env.OZOW_PRIVATE_KEY);
  const storage = isValidProviderKey(process.env.SUPABASE_URL) && isValidProviderKey(process.env.SUPABASE_ANON_KEY);
  const automationMake = isValidProviderKey(process.env.MAKE_WEBHOOK_SECRET);
  const automationN8n = isValidProviderKey(process.env.N8N_WEBHOOK_URL);
  const slack = isValidProviderKey(process.env.SLACK_WEBHOOK_URL);

  res.json({
    success: true,
    integrations: [
      {
        id: 'whatsapp',
        name: 'WhatsApp Business API (Meta Cloud)',
        status: (whatsappMeta || whatsappWhatChimp) ? 'connected' : 'not_configured',
        description: 'Real-time two-way communication, OTP verification, and bot interactions',
        detail: whatsappMeta ? 'Live via Meta Cloud API' : whatsappWhatChimp ? 'Live via WhatChimp' : 'Set WHATSAPP_TOKEN + WHATSAPP_PHONE_ID (or WHATCHIMP_API_KEY + WHATCHIMP_PHONE_NUMBER_ID)'
      },
      {
        id: 'calendar',
        name: 'Google Workspace Calendar',
        status: 'not_implemented',
        description: 'Synchronize merchant field audits, director meetings, and renewal events',
        detail: 'No calendar sync integration exists in this codebase yet'
      },
      {
        id: 'drive',
        name: 'Supabase Storage',
        status: storage ? 'connected' : 'not_configured',
        description: 'Encrypted document vault for CIPC, B-BBEE, and tax clearance certificates',
        detail: storage ? 'Live via Supabase Storage' : 'Set SUPABASE_URL + SUPABASE_ANON_KEY'
      },
      {
        id: 'kazang',
        name: 'Kazang VAS Gateway',
        status: 'sandbox',
        description: 'Airtime, prepaid electricity, and bill payments for spaza merchants',
        detail: 'No live Kazang gateway credentials are configured; VAS purchases are simulated'
      },
      {
        id: 'payments',
        name: 'PayFast / Ozow / Yoco API',
        status: (payfast || ozow) ? 'connected' : 'not_configured',
        description: 'South African card, instant EFT, and voucher payment processing',
        detail: [payfast && 'PayFast', ozow && 'Ozow'].filter(Boolean).join(' + ')
          || 'Set PAYFAST_MERCHANT_ID + PAYFAST_PASSPHRASE or OZOW_PRIVATE_KEY (Yoco is not integrated)'
      },
      {
        id: 'slack',
        name: 'Slack Webhooks',
        status: slack ? 'connected' : 'available',
        description: 'Real-time server exceptions and high-priority fraud alerts',
        detail: slack ? 'Live -- critical error alerts route to Slack' : 'Set SLACK_WEBHOOK_URL to enable (Discord is not integrated)'
      },
      {
        id: 'zapier',
        name: 'Zapier / Make.com / n8n Pipelines',
        status: (automationMake || automationN8n) ? 'connected' : 'available',
        description: 'Automated CRM sync, lead enrichment, and email newsletters',
        detail: (automationMake || automationN8n)
          ? [automationMake && 'inbound Make.com webhook', automationN8n && 'outbound n8n trigger'].filter(Boolean).join(' + ') + ' configured'
          : 'Set MAKE_WEBHOOK_SECRET (inbound) or N8N_WEBHOOK_URL (outbound) to enable'
      }
    ]
  });
});

// GET /api/command-centre/agents
router.get('/agents', (req, res) => {
  res.json({
    success: true,
    simulated: true,
    note: 'No real background agent process is behind any of these -- demo seed data only.',
    agents: agentsState
  });
});

// POST /api/command-centre/agent/toggle
router.post('/agent/toggle', (req, res) => {
  const { id } = req.body;
  const agent = agentsState.find(a => a.id === id);

  if (!agent) {
    return res.status(404).json({ success: false, error: 'Agent not found' });
  }

  agent.status = agent.status === 'running' ? 'stopped' : 'running';
  logInfo(`Command Centre Agent ${id} state toggled`, { status: agent.status });

  res.json({
    success: true,
    simulated: true,
    note: 'No real process was started or stopped -- this only flips the demo seed state.',
    agent
  });
});

// POST /api/command-centre/deploy
router.post('/deploy', (req, res) => {
  logInfo('Command Centre one-click deployment initiated via backend API');
  const newLog = {
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    level: 'info',
    source: 'Deployment Pipeline [DEMO]',
    message: '[SIMULATED] No real build/deploy pipeline is connected -- no code was actually built or deployed.'
  };
  systemLogs.unshift(newLog);

  res.json({
    success: true,
    simulated: true,
    message: '[SIMULATED] No real build/deploy pipeline is connected -- nothing was actually deployed.',
    version: `1.2.${Math.floor(Date.now() / 100000)}`,
    timestamp: new Date().toISOString()
  });
});

// POST /api/command-centre/action
router.post('/action', (req, res) => {
  const { action } = req.body;
  logInfo(`Command Centre Quick Action executed: ${action}`);

  res.json({
    success: true,
    simulated: true,
    action,
    message: `[SIMULATED] Quick action [${action}] acknowledged -- no real system action was performed.`,
    executedAt: new Date().toISOString()
  });
});

// GET /api/command-centre/logs
router.get('/logs', (req, res) => {
  res.json({
    success: true,
    simulated: true,
    note: 'These are demo seed log lines, not a real system log stream.',
    logs: systemLogs
  });
});

// GET /api/command-centre/metrics
// GET /api/command-centre/metrics -- previously hardcoded entirely
// invented numbers (MRR R125,500, ARR R1,506,000, 412 businesses, R4.5M
// funding approved, 1.8% churn, etc.) on the founder's own real-money
// dashboard, regardless of what the database actually held. Now computed
// for real from businesses/certificate_purchases/sponsor_listings and the
// same impact-warehouse view the public stats page already relies on. A
// figure this platform genuinely cannot measure yet (e.g. churn, which
// needs a cancellation/renewal event this codebase doesn't track) is
// reported as null, not a plausible-looking guess.
router.get('/metrics', async (req, res) => {
  try {
    const metrics = await gatherFounderMetrics();
    res.json({
      success: true,
      founderMetrics: {
        revenue: metrics.revenue,
        businesses: {
          total: metrics.businesses.total,
          newLast7Days: metrics.businesses.newLast7Days,
          newLast30Days: metrics.businesses.newLast30Days
        },
        trustScoreDistribution: metrics.trustScoreDistribution,
        fundingUnlocked: metrics.fundingUnlocked,
        businessesFunded: metrics.businessesFunded,
        jobsCreated: metrics.jobsCreated,
        complianceAchieved: metrics.complianceAchieved,
        dailyActiveUsers: metrics.dailyActiveUsers,
        dailyActiveUsersTrackingExists: metrics.dailyActiveUsersTrackingExists,
        churn: null,
        generatedAt: metrics.generatedAt
      }
    });
  } catch (err) {
    logError(err, { context: 'command-centre metrics' });
    res.status(500).json({ success: false, error: 'Could not compute founder metrics.' });
  }
});

// POST /api/command-centre/restore/:table/:id -- undo a soft delete (deleted_at -> null)
router.post('/restore/:table/:id', async (req, res) => {
  if (!RESTORABLE_TABLES.has(req.params.table)) {
    return res.status(400).json({ success: false, error: `Restoring "${req.params.table}" is not supported` });
  }
  try {
    await restore(req.params.table, req.params.id);
    res.json({ success: true });
  } catch (err) {
    logError(err, { context: 'command-centre restore' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/command-centre/launch-readiness -- real checklist computed
// server-side, where the env vars it checks actually live (see
// src/lib/launch-readiness.ts for why this can't run client-side).
// Previously ObsidianAdminHub.tsx imported this computation directly into
// the browser bundle, where most of the checks it made could never
// actually see the real values.
router.get('/launch-readiness', async (_req, res) => {
  try {
    res.json({ success: true, checklist: await getLaunchChecklist() });
  } catch (err) {
    logError(err, { context: 'command-centre launch-readiness' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// White-label enterprise tenant provisioning -- see
// src/lib/white-label/white-label-platform.ts and
// supabase/migrations/416_white_label_instances.sql for why this now
// persists a real row instead of returning a throwaway in-memory object
// naming a hardcoded bank regardless of what was requested.
router.post('/white-label/instances', async (req, res) => {
  const { name, brand, brandColor, logo, domain, features, pricing } = req.body || {};
  if (!name || !brand) {
    return res.status(400).json({ success: false, error: 'name and brand are required' });
  }
  try {
    const instance = await whiteLabelPlatform.createInstance({
      name, brand, brandColor, logo, domain, features, pricing,
      createdBy: req.adminUser.id,
    });
    res.json({ success: true, instance });
  } catch (err) {
    logError(err, { context: 'command-centre white-label createInstance' });
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/white-label/instances', async (_req, res) => {
  try {
    const instances = await whiteLabelPlatform.listInstances();
    res.json({ success: true, instances });
  } catch (err) {
    logError(err, { context: 'command-centre white-label listInstances' });
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as commandCentreRoutes };
export default router;

// backend/routes/command-centre.js
import { Router } from 'express';
import { logInfo, logError } from '../../src/lib/logger.js';
import { restore } from '../../src/lib/db/softDelete.js';

const router = Router();

// Tables admins are allowed to restore a soft-deleted row on (deliberately
// allowlisted rather than accepting an arbitrary table name from the client).
const RESTORABLE_TABLES = new Set(['businesses', 'certificates', 'partnerships']);

// Pre-configured Director and Admin User Database
const BACKEND_USERS = [
  {
    username: 'director',
    email: 'director@smme411.co.za',
    password: 'Director2026!',
    name: 'Director Executive Officer',
    role: 'DIRECTOR',
    region: 'National Headquarters',
    permissions: ['all', 'command_centre', 'automations', 'api_gateway', 'obsidian', 'env_config', 'system_deploy']
  },
  {
    username: 'admin.gauteng',
    email: 'admin.gp@smme411.co.za',
    password: 'AdminGP#2026',
    name: 'Gauteng Regional Operations Admin',
    role: 'ADMIN',
    region: 'Gauteng',
    permissions: ['command_centre', 'automations', 'api_gateway', 'obsidian']
  },
  {
    username: 'admin.capetown',
    email: 'admin.wc@smme411.co.za',
    password: 'AdminCP#2026',
    name: 'Western Cape Regional Admin',
    role: 'ADMIN',
    region: 'Western Cape',
    permissions: ['command_centre', 'automations', 'api_gateway', 'obsidian']
  },
  {
    username: 'admin.kwazulu',
    email: 'admin.kzn@smme411.co.za',
    password: 'AdminKZN#2026',
    name: 'KwaZulu-Natal Regional Admin',
    role: 'ADMIN',
    region: 'KwaZulu-Natal',
    permissions: ['command_centre', 'automations', 'api_gateway', 'obsidian']
  },
  {
    username: 'admin.system',
    email: 'admin.sys@smme411.co.za',
    password: 'AdminSys2026!',
    name: 'System Infrastructure Admin',
    role: 'ADMIN',
    region: 'System Core',
    permissions: ['command_centre', 'automations', 'api_gateway', 'obsidian', 'env_config']
  }
];

// POST /api/command-centre/auth/login
router.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  logInfo(`Backend Access authentication attempt for user: ${username}`);

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      error: 'Username/email and password are required.'
    });
  }

  const user = BACKEND_USERS.find(
    u => (u.username.toLowerCase() === username.trim().toLowerCase() || u.email.toLowerCase() === username.trim().toLowerCase()) && u.password === password
  );

  if (!user) {
    return res.status(401).json({
      success: false,
      error: 'Invalid Director/Admin username or password.'
    });
  }

  const token = `SMME411_BE_TOKEN_${user.role}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  logInfo(`Backend Access granted for ${user.role} [${user.username}]`);

  return res.json({
    success: true,
    token,
    user: {
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
      region: user.region,
      permissions: user.permissions
    }
  });
});

// GET /api/command-centre/auth/credentials - Returns list of configured accounts for convenience in UI
router.get('/auth/credentials', (req, res) => {
  res.json({
    success: true,
    accounts: BACKEND_USERS.map(u => ({
      username: u.username,
      email: u.email,
      name: u.name,
      role: u.role,
      region: u.region,
      passwordHint: u.role === 'DIRECTOR' ? 'Director2026!' : u.password
    }))
  });
});

// In-memory system state for Command Centre telemetry & micro-agents
let agentsState = [
  { id: 'bot-1', name: 'CIPC Sync Agent', type: 'compliance', status: 'running', uptime: 99.8, throughput: '42 ops/m', lastError: null },
  { id: 'bot-2', name: 'SEFA Funder Matcher', type: 'funding', status: 'running', uptime: 100, throughput: '18 ops/m', lastError: null },
  { id: 'bot-3', name: 'WhatsApp Bot Router', type: 'whatsapp', status: 'running', uptime: 99.9, throughput: '114 ops/m', lastError: null },
  { id: 'bot-4', name: 'Trust Score Engine', type: 'trust', status: 'running', uptime: 100, throughput: '65 ops/m', lastError: null }
];

let systemLogs = [
  { id: 'log-1', timestamp: new Date().toISOString(), level: 'info', source: 'CIPC Worker', message: 'Automated 24 business compliance status re-checks' },
  { id: 'log-2', timestamp: new Date().toISOString(), level: 'info', source: 'WhatsApp Gateway', message: 'Inbound message webhook handshake OK' },
  { id: 'log-3', timestamp: new Date().toISOString(), level: 'warn', source: 'SEFA Matcher', message: 'Rate-limit threshold reached; backing off for 30s' },
  { id: 'log-4', timestamp: new Date().toISOString(), level: 'info', source: 'Trust Engine', message: 'Batch recalculated trust scores for 412 registered SMMEs' }
];

// GET /api/command-centre/health
router.get('/health', (req, res) => {
  res.json({
    success: true,
    systemHealth: {
      api: { status: 'healthy', responseTime: 65 },
      database: { status: 'healthy', connections: 32 },
      whatsapp: { status: 'healthy', messagesPerMinute: 114 },
      queue: { status: 'healthy', pending: 2 }
    },
    metrics: {
      cpu: Math.floor(35 + Math.random() * 15),
      memory: Math.floor(50 + Math.random() * 10),
      connections: 32,
      queriesPerSec: Math.floor(130 + Math.random() * 30),
      requestsPerMinute: Math.floor(820 + Math.random() * 50),
      errorRate: 0.12,
      queueLength: 2
    }
  });
});

// GET /api/command-centre/agents
router.get('/agents', (req, res) => {
  res.json({
    success: true,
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
    source: 'Deployment Pipeline',
    message: 'One-click build pipeline completed successfully'
  };
  systemLogs.unshift(newLog);

  res.json({
    success: true,
    message: 'One-click deployment pipeline completed',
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
    action,
    message: `System quick action [${action}] executed cleanly`,
    executedAt: new Date().toISOString()
  });
});

// GET /api/command-centre/logs
router.get('/logs', (req, res) => {
  res.json({
    success: true,
    logs: systemLogs
  });
});

// GET /api/command-centre/metrics
router.get('/metrics', (req, res) => {
  res.json({
    success: true,
    founderMetrics: {
      mrr: 125500,
      arr: 1506000,
      businesses: { total: 412, active: 380, new: 24 },
      funding: { applications: 48, approved: 36, totalValue: 4500000 },
      municipalities: { total: 3, active: 3, revenue: 120000 },
      agencies: { total: 4, active: 4, revenue: 85000 },
      churn: 1.8,
      revenuePerUser: 420,
      trustScoreGrowth: 84
    }
  });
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

export { router as commandCentreRoutes };
export default router;

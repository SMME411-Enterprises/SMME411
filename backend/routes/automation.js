// backend/routes/automation.js
import { Router } from 'express';
import { logInfo, logError } from '../../src/lib/logger.js';
import { requireAdminRole } from '../middleware/adminAuth.js';

const router = Router();

// This whole router is a self-contained in-memory simulation -- there is
// no real automation engine behind it (src/lib/automation/automation-engine.ts,
// the only real client for this, has zero importers anywhere in the app),
// and it was previously fully unauthenticated. Gating it to admins rather
// than leaving a live, exploitable (if currently inert) endpoint open.
router.use(requireAdminRole);

// In-memory automation registry -- seeded with illustrative example
// entries, not real automations that have actually run. GET /status and
// GET /list report on this registry as-is (openly a simulation, not a
// claim that 142/89/310/67 real triggers have occurred).
let automationsList = [
  {
    id: 'auto-1',
    name: 'CIPC Certificate Verification',
    description: 'Auto-verify CIPC status upon new SMME onboarding',
    type: 'compliance',
    isActive: true,
    lastRun: new Date().toISOString(),
    triggerCount: 142
  },
  {
    id: 'auto-2',
    name: 'Trust Score Milestones & Badges',
    description: 'Issue achievement badge when trust score crosses 500 & 750 thresholds',
    type: 'badge',
    isActive: true,
    lastRun: new Date().toISOString(),
    triggerCount: 89
  },
  {
    id: 'auto-3',
    name: 'Expiration & Renewal Reminders',
    description: 'Dispatch 30-day, 14-day and 7-day certificate renewal alerts via Email & WhatsApp',
    type: 'reminder',
    isActive: true,
    lastRun: new Date().toISOString(),
    triggerCount: 310
  },
  {
    id: 'auto-4',
    name: 'SEFA & Funder Matching Engine',
    description: 'Automatically route compliant SMMEs to relevant capital matching pools',
    type: 'funding',
    isActive: true,
    lastRun: new Date().toISOString(),
    triggerCount: 67
  }
];

// GET /api/automation/status
router.get('/status', (req, res) => {
  res.json({
    success: true,
    simulated: true,
    status: 'active',
    totalAutomations: automationsList.length,
    activeAutomations: automationsList.filter(a => a.isActive).length
  });
});

// GET /api/automation/list
router.get('/list', (req, res) => {
  res.json({
    success: true,
    automations: automationsList
  });
});

// POST /api/automation/run
router.post('/run', (req, res) => {
  const { id, type } = req.body;
  logInfo('Automation trigger requested via Backend API', { id, type });

  const target = automationsList.find(a => a.id === id);
  if (target) {
    target.lastRun = new Date().toISOString();
    target.triggerCount += 1;
  }

  res.json({
    success: true,
    simulated: true,
    message: `Simulated automation scenario ${id || type || 'manual'} -- no real workflow engine executed this.`,
    executedAt: new Date().toISOString()
  });
});

// POST /api/automation/toggle
router.post('/toggle', (req, res) => {
  const { id } = req.body;
  const item = automationsList.find(a => a.id === id);

  if (!item) {
    return res.status(404).json({ success: false, error: 'Automation scenario not found' });
  }

  item.isActive = !item.isActive;
  logInfo(`Automation ${id} status toggled`, { isActive: item.isActive });

  res.json({
    success: true,
    automation: item
  });
});

// POST /api/automation/make-sync
router.post('/make-sync', (req, res) => {
  logInfo('Simulated Make.com webhook automation sync requested (no real Make.com integration configured)');
  res.json({
    success: true,
    simulated: true,
    message: 'No real Make.com integration is configured; nothing was actually synchronized.',
    timestamp: new Date().toISOString()
  });
});

export { router as automationRoutes };
export default router;

// backend/routes/admin/system-alerts.js
//
// supabase/migrations/467_system_alerts.sql's own comment explains why
// this table exists: AlertSystem.sendAlert() (src/lib/alerts.ts) used to
// fall back to a console.log line nobody was watching whenever
// SLACK_WEBHOOK_URL/Twilio weren't configured, so a 'critical'/'high'
// alert never reached a human. The migration made every alert a real,
// durable row -- but its own comment also says "ahead of the
// designed-but-not-yet-built admin alert feed this table exists for":
// no admin route or UI ever actually read it back. This is that feed.
import { Router } from 'express';
import { supabase } from '../../shared.js';
import { requireAdminRole } from '../../middleware/adminAuth.js';

const router = Router();
router.use(requireAdminRole);

// GET /api/admin/system-alerts -- unacknowledged alerts, newest first.
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('system_alerts')
      .select('*')
      .eq('acknowledged', false)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.json({ success: true, alerts: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/system-alerts/:id/acknowledge
router.post('/:id/acknowledge', async (req, res) => {
  try {
    const { error } = await supabase
      .from('system_alerts')
      .update({ acknowledged: true, acknowledged_by: req.user?.id || null, acknowledged_at: new Date().toISOString() })
      .eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as adminSystemAlertsRoutes };

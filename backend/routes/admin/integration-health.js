// backend/routes/admin/integration-health.js
//
// Replaces the admin Circuit Breaker / DLQ panel's previous pure-demo data
// (src/lib/services/CircuitBreakerManager.ts held hardcoded mock uptime
// numbers for CIPC/SARS/DHA/Kazang/PayFast/WhatsApp and was never wired to
// a real call anywhere -- its own header comment said so explicitly).
//
// This route serves two real sources instead:
// - src/lib/resilience/integrationHealth.ts's in-memory, per-process
//   success/failure counters, now recorded at every real outbound call
//   this app makes (Kazang, Meta/WhatChimp WhatsApp, Smile Identity/
//   iiDENTIFii, Gemini, email, and Supabase's own connection health via
//   backend/shared.js's resilience wrapper).
// - whatsapp_delivery_queue (supabase/migrations/508_whatsapp_delivery_
//   retry_queue.sql), the real dead-letter queue for WhatsApp replies that
//   failed to send -- this IS the real DLQ now, not a sample table.
import { Router } from 'express';
import { supabase } from '../../shared.js';
import { requireAdminRole } from '../../middleware/adminAuth.js';
import { integrationHealth } from '../../../src/lib/resilience/integrationHealth.ts';
import { replayOneDeliveryQueueRow } from '../whatsapp.js';

const router = Router();
router.use(requireAdminRole);

// GET /api/admin/integration-health -- real per-integration status.
router.get('/', (req, res) => {
  res.json({
    success: true,
    integrations: integrationHealth.getAllSnapshots(),
    // Disclosed rather than hidden -- see integrationHealth.ts's own
    // header comment: this app runs on multiple machines, each with its
    // own independent in-memory state.
    scope: 'per-process (this app runs on multiple machines; each has its own independent view)'
  });
});

// GET /api/admin/integration-health/dlq -- the real WhatsApp delivery
// dead-letter queue: pending and recently-resolved rows, newest first.
router.get('/dlq', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('whatsapp_delivery_queue')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.json({ success: true, items: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/integration-health/dlq/:id/replay -- forces an
// immediate resend attempt of one queued row right now, rather than
// waiting for the next scheduled drain (backend/routes/whatsapp.js's
// POST /delivery-retry/run, every 5 minutes). Reuses that exact same
// per-row logic so there's only one real place a resend can happen, not a
// second copy that could drift from it.
router.post('/dlq/:id/replay', async (req, res) => {
  try {
    const { data: row, error: fetchErr } = await supabase
      .from('whatsapp_delivery_queue')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!row) return res.status(404).json({ success: false, error: 'Queue item not found.' });
    if (row.status !== 'pending') {
      return res.status(400).json({ success: false, error: `Cannot replay a row with status "${row.status}".` });
    }

    const result = await replayOneDeliveryQueueRow(row);
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as adminIntegrationHealthRoutes };

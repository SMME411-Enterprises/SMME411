// backend/routes/automation.js
import { Router } from 'express';
import { logInfo, logError } from '../../src/lib/logger.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { supabase } from '../shared.js';
import { sendTestEvent } from '../lib/make-dispatcher.js';
import { isUnsafeWebhookUrl } from '../lib/webhookAuth.js';
import { publicRateLimit } from '../../src/middleware/rate-limit.ts';

const router = Router();

// This whole router used to be a self-contained in-memory simulation --
// a hardcoded list of four "automations" with invented trigger counts
// (142/89/310/67), and zero frontend code anywhere in the app ever called
// any of these endpoints (confirmed via grep across src/). It's now a
// real admin surface over make_event_subscriptions/make_webhook_deliveries
// (supabase/migrations/462_make_integration.sql): what it reports is
// exactly what an admin configured and what actually got sent.
router.use(requireAdminRole);

const VALID_EVENT_TYPES = ['trust_tier_changed', 'cipc_verified', 'funding_decision'];

// GET /api/automation/status
router.get('/status', async (req, res) => {
  try {
    const { data: subscriptions, error: subError } = await supabase
      .from('make_event_subscriptions')
      .select('id, is_active');
    if (subError) throw new Error(subError.message);

    const { count: deliveryCount, error: countError } = await supabase
      .from('make_webhook_deliveries')
      .select('*', { count: 'exact', head: true });
    if (countError) throw new Error(countError.message);

    res.json({
      success: true,
      totalSubscriptions: subscriptions?.length || 0,
      activeSubscriptions: (subscriptions || []).filter((s) => s.is_active).length,
      totalDeliveries: deliveryCount || 0
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/automation/list -- real subscriptions, each with its real
// recent delivery success/failure counts.
router.get('/list', async (req, res) => {
  try {
    const { data: subscriptions, error } = await supabase
      .from('make_event_subscriptions')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    const withStats = await Promise.all((subscriptions || []).map(async (sub) => {
      const { data: deliveries } = await supabase
        .from('make_webhook_deliveries')
        .select('success, attempted_at')
        .eq('subscription_id', sub.id)
        .order('attempted_at', { ascending: false })
        .limit(20);

      const recent = deliveries || [];
      return {
        ...sub,
        recentSuccessCount: recent.filter((d) => d.success).length,
        recentFailureCount: recent.filter((d) => !d.success).length,
        lastDeliveryAt: recent[0]?.attempted_at || null
      };
    }));

    res.json({ success: true, subscriptions: withStats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/automation/subscriptions -- create a new event -> Make.com
// webhook binding. event_type must be one this app actually dispatches
// (see backend/lib/trust-score-notifications.js, routes/trust/
// verification.js, routes/funding.js) -- an admin can't bind to an event
// that will never fire.
router.post('/subscriptions', async (req, res) => {
  try {
    const { event_type, webhook_url, description } = req.body || {};
    if (!VALID_EVENT_TYPES.includes(event_type)) {
      return res.status(400).json({ success: false, error: `event_type must be one of: ${VALID_EVENT_TYPES.join(', ')}` });
    }
    if (typeof webhook_url !== 'string' || !/^https:\/\//.test(webhook_url)) {
      return res.status(400).json({ success: false, error: 'webhook_url must be a real https:// URL' });
    }
    // An admin picking this URL is a lower-risk threat model than an
    // anonymous attacker, but it's still the one place in this app where
    // the server fetches a fully admin-chosen URL -- same SSRF guard
    // partners.js's own webhook-test feature already uses. Checked again
    // immediately before each actual fetch in make-dispatcher.js, since
    // DNS can change between this check and then.
    if (await isUnsafeWebhookUrl(webhook_url)) {
      return res.status(400).json({ success: false, error: 'webhook_url must not resolve to a private, loopback, or link-local address' });
    }

    const { data, error } = await supabase
      .from('make_event_subscriptions')
      .insert({ event_type, webhook_url, description: description || null })
      .select()
      .single();
    if (error) throw new Error(error.message);

    logInfo('Make.com event subscription created', { eventType: event_type, subscriptionId: data.id });
    res.json({ success: true, subscription: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/automation/toggle -- flips a real subscription's is_active flag.
router.post('/toggle', async (req, res) => {
  try {
    const { id } = req.body || {};
    const { data: existing, error: fetchError } = await supabase
      .from('make_event_subscriptions')
      .select('id, is_active')
      .eq('id', id)
      .single();
    if (fetchError || !existing) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }

    const { data, error } = await supabase
      .from('make_event_subscriptions')
      .update({ is_active: !existing.is_active, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);

    logInfo('Make.com event subscription toggled', { id, isActive: data.is_active });
    res.json({ success: true, subscription: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/automation/subscriptions/:id
router.delete('/subscriptions/:id', async (req, res) => {
  try {
    const { error } = await supabase.from('make_event_subscriptions').delete().eq('id', req.params.id);
    if (error) throw new Error(error.message);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/automation/test -- sends one real test POST to a configured
// subscription's webhook_url, so an admin can verify it actually works
// without waiting for a real trust/CIPC/funding event. Replaces the old
// /make-sync endpoint, which was hardcoded to report
// "no real Make.com integration is configured" regardless of input.
router.post('/test', publicRateLimit('/api/automation/test'), async (req, res) => {
  try {
    const { id } = req.body || {};
    if (!id) {
      return res.status(400).json({ success: false, error: 'id is required' });
    }
    await sendTestEvent(supabase, id);
    res.json({ success: true, message: 'Test event sent -- check make_webhook_deliveries or your Make.com scenario history for the result.' });
  } catch (err) {
    logError('Make.com test event failed', { error: err.message });
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as automationRoutes };
export default router;

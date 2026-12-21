// backend/routes/agents.js
//
// Bridges the src/lib/agents/* AI agent layer (AgentOrchestrator and its
// sub-agents) to the browser. Those classes construct a privileged
// (service-role) Supabase client and a server-side Gemini client in their
// constructors, so they can only run here, in Node -- several React
// components used to `new AgentOrchestrator()` / `new ExecutiveBriefingAgent()`
// directly client-side, which either throws (no `process` global in the
// browser) or silently falls through to placeholder data, and would ship a
// server-only Gemini key resolution path into the bundle. This route runs
// the real agents server-side and hands the frontend plain JSON instead.
import { Router } from 'express';
import { AgentOrchestrator } from '../../src/lib/agents/agent-orchestrator';
import { KnowledgeLoader } from '../../src/lib/agents/knowledge-loader';
import { requireAuthenticatedUser, requireAdminRole } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { supabase } from '../shared.js';
import { rateLimitMiddleware } from '../../src/lib/rate-limit/RateLimiter.ts';
import { getPendingContent, markReviewed } from '../../src/lib/comms/content-approval-queue';
import { sendBroadcastCampaign } from '../../src/lib/whatsapp/whatchimp-client';
import { sendNewsletterToSubscribers } from '../lib/newsletter-dispatch.js';

const router = Router();
const orchestrator = new AgentOrchestrator();
const knowledgeLoader = new KnowledgeLoader();

// These routes drive real, metered Gemini calls and read/generate a
// specific business's private briefing/report content -- previously
// completely unauthenticated, trusting a client-supplied businessId with
// no ownership check, so anyone could burn the project's Gemini quota and
// read another business's AI-generated briefings.
//
// Scoped to '/agents' rather than a bare router.use(...): this router is
// mounted at bare '/api' in server.js, alongside several sibling routers
// (trust, verification, business, core-legacy) that fall through to each
// other when a path doesn't match. A path-less `router.use(middleware)`
// runs for EVERY request that reaches this router regardless of whether it
// matches one of ITS OWN routes -- so an unauthenticated request to e.g.
// /api/payments/ozow/notify (a different router's public webhook) would
// have been rejected here with 401 before Express ever got a chance to try
// the router that actually owns that path.
router.use('/agents', requireAuthenticatedUser);

async function assertOwnsBusiness(req, res, businessId) {
  const own = await getOrCreateOwnBusiness(req.user.id);
  if (own.id !== businessId) {
    res.status(403).json({ success: false, error: 'Forbidden: not your business' });
    return false;
  }
  return true;
}

router.post('/agents/request', rateLimitMiddleware('/api/agents/request'), async (req, res) => {
  try {
    const { businessId, intent, contentType, data } = req.body || {};
    if (!businessId || !intent) {
      return res.status(400).json({ success: false, error: 'businessId and intent are required' });
    }
    if (!(await assertOwnsBusiness(req, res, businessId))) return;
    const response = await orchestrator.processRequest({ userId: req.user.id, businessId, intent, contentType, data });
    res.json({ success: true, ...response });
  } catch (err) {
    console.error('[Agents Route] processRequest failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/agents/daily-summary/:businessId', async (req, res) => {
  try {
    if (!(await assertOwnsBusiness(req, res, req.params.businessId))) return;
    const summary = await orchestrator.dailyOrchestration(req.params.businessId);
    res.json({ success: true, ...summary });
  } catch (err) {
    console.error('[Agents Route] dailyOrchestration failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/agents/briefing/:businessId', async (req, res) => {
  try {
    if (!(await assertOwnsBusiness(req, res, req.params.businessId))) return;
    const briefing = await orchestrator.getBriefingAgent().generateBriefing(req.params.businessId);
    res.json({ success: true, ...briefing });
  } catch (err) {
    console.error('[Agents Route] generateBriefing failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Runs orchestration across every business on the platform -- admin only.
router.post('/agents/daily-operations', requireAdminRole, async (_req, res) => {
  try {
    const result = await orchestrator.runDailyOperations();
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('[Agents Route] runDailyOperations failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Runs today's themed weekly-workforce report (Monday: Leadership, ...
// Sunday: Analytics & Planning) -- admin only, mirrors daily-operations.
router.post('/agents/weekly-operations', requireAdminRole, async (_req, res) => {
  try {
    const result = await orchestrator.runWeeklyOperations('admin');
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('[Agents Route] runWeeklyOperations failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Real history of every scheduled and admin-triggered agent workforce run
// -- see supabase/migrations/417_agent_operations_log.sql. Admin only.
router.get('/agents/operations-log', requireAdminRole, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const { data, error } = await supabase
      .from('agent_operations_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    res.json({ success: true, log: data || [] });
  } catch (err) {
    console.error('[Agents Route] operations-log fetch failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin-approved content dispatch (see content_approval_queue, migration
// 504, and src/lib/comms/content-approval-queue.ts). The agent workforce
// (morning-operations.ts, afternoon-operations.ts) only ever queues real
// drafted content here -- nothing reaches a real phone number or inbox
// until an admin reviews it here and explicitly sends or rejects it.
router.get('/agents/content/pending', requireAdminRole, async (req, res) => {
  try {
    const channel = req.query.channel === 'whatsapp' || req.query.channel === 'newsletter' ? req.query.channel : undefined;
    const content = await getPendingContent(channel);
    res.json({ success: true, content });
  } catch (err) {
    console.error('[Agents Route] getPendingContent failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

async function getQueuedContentOrFail(res, id, expectedChannel) {
  const { data, error } = await supabase.from('content_approval_queue').select('*').eq('id', id).maybeSingle();
  if (error) {
    res.status(500).json({ success: false, error: error.message });
    return null;
  }
  if (!data) {
    res.status(404).json({ success: false, error: 'Queued content not found' });
    return null;
  }
  if (data.channel !== expectedChannel) {
    res.status(400).json({ success: false, error: `Queued content is for channel '${data.channel}', not '${expectedChannel}'` });
    return null;
  }
  if (data.status !== 'pending') {
    res.status(400).json({ success: false, error: `Queued content already '${data.status}'` });
    return null;
  }
  return data;
}

// Sends a real WhatsApp broadcast via WhatChimp's business_tip template
// ({{1}} = the queued tip text, {{2}} = the blog link) to every profile
// with a real phone number -- sendBroadcastCampaign itself still skips
// anyone in whatsapp_opt_outs. This is the only place a queued WhatsApp
// item actually goes out.
router.post('/agents/content/send-whatsapp/:id', requireAdminRole, async (req, res) => {
  try {
    const queued = await getQueuedContentOrFail(res, req.params.id, 'whatsapp');
    if (!queued) return;

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('phone')
      .not('phone', 'is', null);
    if (profilesError) throw profilesError;

    const recipients = (profiles || [])
      .filter((p) => !!p.phone)
      .map((p) => ({ phone: p.phone, variables: [queued.body, 'https://smme411.biz/blog'] }));

    const result = await sendBroadcastCampaign(queued.title, 'business_tip', recipients);
    await markReviewed(queued.id, req.adminUser.id, 'sent', {
      sentCount: result.successful,
      failedCount: result.failed,
      optedOutCount: result.optedOutCount,
    });
    res.json({ success: true, result });
  } catch (err) {
    console.error('[Agents Route] send-whatsapp failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Sends the real queued newsletter body to every active
// newsletter_subscribers row via backend/lib/newsletter-dispatch.js.
router.post('/agents/content/send-newsletter/:id', requireAdminRole, async (req, res) => {
  try {
    const queued = await getQueuedContentOrFail(res, req.params.id, 'newsletter');
    if (!queued) return;

    const result = await sendNewsletterToSubscribers(queued.title, queued.body);
    await markReviewed(queued.id, req.adminUser.id, 'sent', {
      sentCount: result.sent,
      failedCount: Math.max(0, result.checked - result.sent),
      optedOutCount: 0,
    });
    res.json({ success: true, result });
  } catch (err) {
    console.error('[Agents Route] send-newsletter failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/agents/content/reject/:id', requireAdminRole, async (req, res) => {
  try {
    const { data, error } = await supabase.from('content_approval_queue').select('status').eq('id', req.params.id).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, error: 'Queued content not found' });
    if (data.status !== 'pending') {
      return res.status(400).json({ success: false, error: `Queued content already '${data.status}'` });
    }
    await markReviewed(req.params.id, req.adminUser.id, 'rejected');
    res.json({ success: true });
  } catch (err) {
    console.error('[Agents Route] content reject failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/agents/knowledge/:agentName', async (req, res) => {
  try {
    const knowledge = await knowledgeLoader.loadAgentKnowledge(req.params.agentName);
    res.json({ success: true, ...knowledge });
  } catch (err) {
    console.error('[Agents Route] loadAgentKnowledge failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as agentRoutes, orchestrator };

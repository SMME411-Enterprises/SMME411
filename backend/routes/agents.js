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

const router = Router();
const orchestrator = new AgentOrchestrator();
const knowledgeLoader = new KnowledgeLoader();

router.post('/agents/request', async (req, res) => {
  try {
    const { userId, businessId, intent, contentType, data } = req.body || {};
    if (!businessId || !intent) {
      return res.status(400).json({ success: false, error: 'businessId and intent are required' });
    }
    const response = await orchestrator.processRequest({ userId, businessId, intent, contentType, data });
    res.json({ success: true, ...response });
  } catch (err) {
    console.error('[Agents Route] processRequest failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/agents/daily-summary/:businessId', async (req, res) => {
  try {
    const summary = await orchestrator.dailyOrchestration(req.params.businessId);
    res.json({ success: true, ...summary });
  } catch (err) {
    console.error('[Agents Route] dailyOrchestration failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/agents/briefing/:businessId', async (req, res) => {
  try {
    const briefing = await orchestrator.getBriefingAgent().generateBriefing(req.params.businessId);
    res.json({ success: true, ...briefing });
  } catch (err) {
    console.error('[Agents Route] generateBriefing failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/agents/daily-operations', async (_req, res) => {
  try {
    const result = await orchestrator.runDailyOperations();
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('[Agents Route] runDailyOperations failed:', err);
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

export { router as agentRoutes };

// backend/routes/trust/scoring.js
import { Router } from 'express';
import { supabase } from '../../shared.js';
import { TrustStackService } from '../../../src/lib/trust/trust-stack-service.js';
import { TrustScoreEngine } from '../../../src/lib/trust/TrustScoreEngine.js';
import { getTrustCentreService } from '../../../src/lib/trust/trust-centre-service.js';
import { getFinancialTrustCentre } from '../../../src/lib/financial/financial-trust-centre.js';
import { logWarn } from '../../../src/lib/logger.js';
import { requireAuthenticatedUser, requireAdminRole } from '../../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../../lib/business-ownership.js';
import { maybeSendTrustScoreUpdateEmail } from '../../lib/trust-score-notifications.js';

const router = Router();
const trustService = new TrustStackService();
const trustScoreEngine = new TrustScoreEngine();

// Every route here reads or writes a specific business's trust score/
// compliance data -- previously fully unauthenticated, trusting a
// client-supplied businessId with no ownership check, so anyone could
// read another business's score/audit history or (via POST /points)
// inject arbitrary trust score points for any business.
//
// Scoped to this router's own path prefixes rather than a bare
// router.use(...): this router is composed (mounted at '/') alongside
// sibling routers (verification, payments) in trust.js, and that whole
// composition is ALSO mounted at bare '/api' in server.js alongside
// further unrelated routers (business, core-legacy) that fall through to
// each other when a path doesn't match. A path-less `router.use(middleware)`
// runs for EVERY request that reaches this router regardless of whether it
// matches one of ITS OWN routes, which would silently reject unrelated
// requests (e.g. a public payments webhook, or a business.js route) before
// Express ever got a chance to try the router that actually owns that path.
router.use(['/score', '/points', '/history', '/audit', '/trust-centre', '/financial', '/verification'], requireAuthenticatedUser);

async function assertOwnsBusiness(req, res, businessId) {
  if (!businessId) {
    res.status(400).json({ success: false, error: 'businessId is required' });
    return false;
  }
  const own = await getOrCreateOwnBusiness(req.user.id);
  if (own.id !== businessId) {
    res.status(403).json({ success: false, error: 'Forbidden: not your business' });
    return false;
  }
  return true;
}

// Get trust score
router.get('/score/:businessId', async (req, res) => {
  try {
    const { businessId } = req.params;
    if (!(await assertOwnsBusiness(req, res, businessId))) return;
    const score = await trustService.getTrustScore(businessId);
    const verifications = await trustService.getVerificationStatus(businessId);
    const history = await trustService.getTrustScoreHistory(businessId, 5);
    const audit = await trustService.getTrustScoreAudit(businessId, 5);

    res.json({
      success: true,
      score,
      verifications,
      history,
      audit
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Award trust score points for a component (generic write path -- used by callers
// like the Kazang wallet service that don't fit TrustStackService.verifyElement's
// fixed identity/cipc/sars/bank verification vocabulary).
router.post('/points/:businessId', async (req, res) => {
  try {
    const { businessId } = req.params;
    if (!(await assertOwnsBusiness(req, res, businessId))) return;
    const { component, points, reason, metadata } = req.body || {};
    if (!component || typeof points !== 'number' || !reason) {
      return res.status(400).json({ success: false, error: 'component, points and reason are required' });
    }
    const result = await trustScoreEngine.addPoints(businessId, component, points, reason, metadata);
    maybeSendTrustScoreUpdateEmail(businessId, result).catch((err) => logWarn('Trust score email notice:', err.message));
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get trust score history
router.get('/history/:businessId', async (req, res) => {
  try {
    const { businessId } = req.params;
    if (!(await assertOwnsBusiness(req, res, businessId))) return;
    const { limit } = req.query;
    const history = await trustService.getTrustScoreHistory(
      businessId,
      limit ? parseInt(limit) : 10
    );

    res.json({
      success: true,
      history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get trust score audit
router.get('/audit/:businessId', async (req, res) => {
  try {
    const { businessId } = req.params;
    if (!(await assertOwnsBusiness(req, res, businessId))) return;
    const { limit } = req.query;
    const audit = await trustService.getTrustScoreAudit(
      businessId,
      limit ? parseInt(limit) : 10
    );

    // An empty audit history is a real, honest state (no verification
    // events have happened yet) -- this used to substitute four invented
    // compliance events (fake CIPC/SARS/biometric matches with specific
    // fake registration numbers) for ANY business with no real history,
    // making an unverified business look fully compliant.
    res.json({
      success: true,
      audit: audit || []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 1. GET /trust-centre/status -- derives the caller's own business rather
// than trusting/defaulting a client-supplied businessId (which used to
// silently fall back to one shared demo business for any request that
// omitted it, e.g. the real frontend caller TrustCentre.tsx never sent one).
router.get('/trust-centre/status', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const businessId = own.id;
    const service = getTrustCentreService();

    const [progress, verificationStatus, scoreSummary, passportStatus, certificationStatus, benefits] = await Promise.all([
      service.getTrustProgress(businessId),
      service.getVerificationStatus(businessId),
      service.getTrustScoreSummary(businessId),
      service.getPassportStatus(businessId),
      service.getCertificationStatus(businessId),
      service.getTrustBenefits(7) // Get all benefits
    ]);

    res.json({
      success: true,
      data: {
        progress,
        verificationStatus,
        scoreSummary,
        passportStatus,
        certificationStatus,
        benefits,
        level: progress?.currentLevel || 0,
        nextLevel: progress?.nextLevel || 1,
        progressPercentage: progress?.progressPercentage || 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get trust status'
    });
  }
});

// 2. GET /trust-centre/timeline
router.get('/trust-centre/timeline', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const service = getTrustCentreService();
    const timeline = await service.getVerificationTimeline(own.id);

    res.json({
      success: true,
      timeline
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get timeline'
    });
  }
});

// 3. POST /trust-centre/timeline
router.post('/trust-centre/timeline', async (req, res) => {
  try {
    const { eventType, description, metadata, level } = req.body;

    if (!eventType || !description) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const own = await getOrCreateOwnBusiness(req.user.id);
    const service = getTrustCentreService();
    await service.addTimelineEvent(own.id, eventType, description, metadata, level);

    res.json({
      success: true,
      message: 'Timeline event added successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add timeline event'
    });
  }
});

// GET /api/financial/trust-centre
router.get('/financial/trust-centre', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const businessId = own.id;
    const service = getFinancialTrustCentre();
    const summary = await service.getFinancialSummary(businessId);

    res.json({
      success: true,
      ...summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get financial trust center summary'
    });
  }
});

// Looks up a financial_recommendations row's owning business and confirms
// it belongs to the authenticated caller. getFinancialTrustCentre()'s
// underlying client (createServerSupabaseClient()) prefers the
// service-role key, which bypasses RLS entirely -- so this ownership
// check MUST happen here in application code before ever calling into
// dismissRecommendation/completeRecommendation, the same
// assertOwnsBusiness pattern every other route in this file already uses
// for its own :businessId param. Without it, any authenticated caller
// could dismiss or complete another business's recommendation just by
// guessing/enumerating its id.
async function assertOwnsRecommendation(req, res, recommendationId) {
  const { data: recommendation, error } = await supabase
    .from('financial_recommendations')
    .select('business_id')
    .eq('id', recommendationId)
    .maybeSingle();
  if (error) {
    res.status(500).json({ success: false, error: error.message });
    return false;
  }
  if (!recommendation) {
    res.status(404).json({ success: false, error: 'Recommendation not found' });
    return false;
  }
  const own = await getOrCreateOwnBusiness(req.user.id);
  if (own.id !== recommendation.business_id) {
    res.status(403).json({ success: false, error: 'Forbidden: not your recommendation' });
    return false;
  }
  return true;
}

// POST /api/financial/recommendations/dismiss
router.post('/financial/recommendations/dismiss', async (req, res) => {
  try {
    const { recommendationId } = req.body;
    if (!recommendationId) {
      return res.status(400).json({ success: false, error: 'recommendationId is required' });
    }
    if (!(await assertOwnsRecommendation(req, res, recommendationId))) return;
    const service = getFinancialTrustCentre();
    await service.dismissRecommendation(recommendationId);
    res.json({ success: true, message: 'Recommendation dismissed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Failed to dismiss recommendation' });
  }
});

// POST /api/financial/recommendations/complete
router.post('/financial/recommendations/complete', async (req, res) => {
  try {
    const { recommendationId } = req.body;
    if (!recommendationId) {
      return res.status(400).json({ success: false, error: 'recommendationId is required' });
    }
    if (!(await assertOwnsRecommendation(req, res, recommendationId))) return;
    const service = getFinancialTrustCentre();
    await service.completeRecommendation(recommendationId);
    res.json({ success: true, message: 'Recommendation completed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Failed to complete recommendation' });
  }
});

// GET /api/verification/logs -- scoped to the caller's own business via a
// join through verification_requests.business_id. This used to return
// EVERY business's logs to any authenticated caller with no scoping at
// all, and when the (unscoped) query came back empty it seeded a shared
// global.fallbackLogs in-memory array with four fabricated log entries
// (specific fake CIPC/SARS reference numbers, referencing three different
// demo business ids) that every subsequent caller on the process would
// then see as if they were real -- both a cross-tenant leak and
// fabricated data in the same endpoint.
router.get('/verification/logs', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const { data, error } = await supabase
      .from('verification_logs')
      .select('*, verification_requests!inner(business_id)')
      .eq('verification_requests.business_id', own.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      logWarn('Could not load verification_logs:', error.message);
      return res.json({ success: true, logs: [] });
    }

    const logs = (data || []).map(({ verification_requests, ...log }) => log);
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export { router as scoringRoutes };

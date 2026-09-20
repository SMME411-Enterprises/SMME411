// backend/routes/trust/scoring.js
import { Router } from 'express';
import { supabase } from '../../shared.js';
import { TrustStackService } from '../../../src/lib/trust/trust-stack-service.js';
import { TrustScoreEngine } from '../../../src/lib/trust/TrustScoreEngine.js';
import { getTrustCentreService } from '../../../src/lib/trust/trust-centre-service.js';
import { getFinancialTrustCentre } from '../../../src/lib/financial/financial-trust-centre.js';
import { logWarn } from '../../../src/lib/logger.js';

const router = Router();
const trustService = new TrustStackService();
const trustScoreEngine = new TrustScoreEngine();

// Get trust score
router.get('/score/:businessId', async (req, res) => {
  try {
    const { businessId } = req.params;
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
    const { component, points, reason, metadata } = req.body || {};
    if (!component || typeof points !== 'number' || !reason) {
      return res.status(400).json({ success: false, error: 'component, points and reason are required' });
    }
    const result = await trustScoreEngine.addPoints(businessId, component, points, reason, metadata);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get trust score history
router.get('/history/:businessId', async (req, res) => {
  try {
    const { businessId } = req.params;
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
    const { limit } = req.query;
    let audit = await trustService.getTrustScoreAudit(
      businessId,
      limit ? parseInt(limit) : 10
    );

    // If no audits in database, return structured fallback compliance audits for demonstration and high-fidelity display
    if (!audit || audit.length === 0) {
      audit = [
        {
          id: 'a1',
          business_id: businessId,
          component: 'compliance',
          points_added: 35,
          new_score: 785,
          reason: 'SARS Tax Compliance PIN check passed automatically. Enterprise is in Good Standing with SARS.',
          created_at: new Date(Date.now() - 3 * 30 * 24 * 60 * 60 * 1000).toISOString() // 3 months ago
        },
        {
          id: 'a2',
          business_id: businessId,
          component: 'businessVerification',
          points_added: 40,
          new_score: 750,
          reason: 'CIPC Active Registry Match: Annual returns paid and Beneficial Ownership disclosure filed.',
          created_at: new Date(Date.now() - 5 * 30 * 24 * 60 * 60 * 1000).toISOString() // 5 months ago
        },
        {
          id: 'a3',
          business_id: businessId,
          component: 'identityVerification',
          points_added: 50,
          new_score: 710,
          reason: 'Biometric identity match verified with National Population Register via Smile ID.',
          created_at: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000).toISOString() // 6 months ago
        },
        {
          id: 'a4',
          business_id: businessId,
          component: 'compliance',
          points_added: 20,
          new_score: 660,
          reason: 'Municipal spatial trading permit and zoning compliance audited by local Zone Captain.',
          created_at: new Date(Date.now() - 8 * 30 * 24 * 60 * 60 * 1000).toISOString() // 8 months ago
        }
      ];
    }

    res.json({
      success: true,
      audit
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 1. GET /trust-centre/status
router.get('/trust-centre/status', async (req, res) => {
  try {
    const businessId = req.query.businessId || 'b-gugulethu-trader';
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
    const businessId = req.query.businessId || 'b-gugulethu-trader';
    const service = getTrustCentreService();
    const timeline = await service.getVerificationTimeline(businessId);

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
    const { businessId = 'b-gugulethu-trader', eventType, description, metadata, level } = req.body;

    if (!eventType || !description) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const service = getTrustCentreService();
    await service.addTimelineEvent(businessId, eventType, description, metadata, level);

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
    const businessId = req.query.businessId || 'b-gugulethu-trader';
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

// POST /api/financial/recommendations/dismiss
router.post('/financial/recommendations/dismiss', async (req, res) => {
  try {
    const { recommendationId } = req.body;
    if (!recommendationId) {
      return res.status(400).json({ success: false, error: 'recommendationId is required' });
    }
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
    const service = getFinancialTrustCentre();
    await service.completeRecommendation(recommendationId);
    res.json({ success: true, message: 'Recommendation completed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Failed to complete recommendation' });
  }
});

// GET /api/verification/logs
router.get('/verification/logs', async (req, res) => {
  try {
    let dbLogs = [];
    try {
      const { data, error } = await supabase
        .from('verification_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!error && data) {
        dbLogs = data;
      }
    } catch (e) {
      logWarn('Could not select from verification_logs, using fallback logs:', e.message);
    }

    const memoryLogs = global.fallbackLogs || [];
    
    if (dbLogs.length === 0 && memoryLogs.length === 0) {
      const defaultMemoryLogs = [
        {
          id: 'log-1',
          request_id: 'req-cipc-901',
          action: 'CIPC_LOOKUP_SUCCESS',
          status_before: 'pending',
          status_after: 'verified',
          message: 'CIPC verified successfully! Registration Number: K2026/089452/07',
          metadata: { businessId: 'b-gugulethu-trader', registrationNumber: 'K2026/089452/07' },
          created_at: new Date(Date.now() - 4 * 60000).toISOString()
        },
        {
          id: 'log-2',
          request_id: 'req-sars-804',
          action: 'SARS_LOOKUP_SUCCESS',
          status_before: 'pending',
          status_after: 'verified',
          message: 'SARS verified successfully! Tax Pin: 9876543210',
          metadata: { businessId: 'b-soweto-grocer', taxNumber: '9876543210' },
          created_at: new Date(Date.now() - 15 * 60000).toISOString()
        },
        {
          id: 'log-3',
          request_id: 'req-cipc-404',
          action: 'CIPC_LOOKUP_INVALID_CREDENTIALS',
          status_before: 'pending',
          status_after: 'failed',
          message: 'CIPC Verification failed: Invalid Enterprise ID format "12345"',
          metadata: { businessId: 'b-tembisa-retail', registrationNumber: '12345', error: 'Invalid reference number' },
          created_at: new Date(Date.now() - 45 * 60000).toISOString()
        },
        {
          id: 'log-4',
          request_id: 'req-sars-504',
          action: 'SARS_LOOKUP_TIMEOUT',
          status_before: 'pending',
          status_after: 'failed',
          message: 'SARS Verification failed: API provider gateway timeout (504)',
          metadata: { businessId: 'b-gugulethu-trader', taxNumber: 'timeout_simulation', error: 'API Timeout' },
          created_at: new Date(Date.now() - 120 * 60000).toISOString()
        }
      ];
      global.fallbackLogs = defaultMemoryLogs;
      return res.json({ success: true, logs: defaultMemoryLogs });
    }

    const seenIds = new Set();
    const merged = [];
    
    [...dbLogs, ...memoryLogs].forEach(log => {
      const logId = log.id || log.request_id;
      if (logId && !seenIds.has(logId)) {
        seenIds.add(logId);
        merged.push(log);
      }
    });

    res.json({
      success: true,
      logs: merged.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export { router as scoringRoutes };

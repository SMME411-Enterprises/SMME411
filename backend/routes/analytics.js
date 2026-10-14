// backend/routes/analytics.js
import { Router } from 'express';
import { PredictiveAnalytics } from '../../src/lib/analytics/predictive-analytics.js';
import { metricTracker } from '../../src/lib/analytics/metricTracker.js';
import { intelligentRecommendationEngine } from '../../src/lib/recommendations/intelligent-engine.js';
import { requireAdminRole } from '../middleware/adminAuth.js';

const router = Router();

// This router has no real frontend caller anywhere in the app and was
// previously fully unauthenticated, trusting an arbitrary client-supplied
// businessId on the predict/insights/recommendations routes with no
// ownership check. Gating to admins rather than leaving a live,
// exploitable (if currently unused) endpoint open.
router.use(requireAdminRole);

router.get('/predict/:businessId', async (req, res) => {
  try {
    const prediction = await PredictiveAnalytics.predictBusinessGrowth(req.params.businessId);
    res.json({ success: true, ...prediction });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/dashboard', async (req, res) => {
  try {
    const dashboard = await PredictiveAnalytics.getRealTimeDashboard();
    res.json({ success: true, ...dashboard });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/insights/:businessId', async (req, res) => {
  try {
    const insights = await PredictiveAnalytics.generateInsights(req.params.businessId);
    res.json({ success: true, insights });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/metrics/track', (req, res) => {
  try {
    const { metric, value, metadata } = req.body || {};
    if (!metric || typeof value !== 'number') {
      return res.status(400).json({ success: false, error: 'metric and numeric value are required' });
    }
    metricTracker.trackMetric(metric, value, metadata);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/metrics/event', (req, res) => {
  try {
    const { action, category, label, value, metadata } = req.body || {};
    if (!action || !category) {
      return res.status(400).json({ success: false, error: 'action and category are required' });
    }
    metricTracker.trackEvent(action, category, label, value, metadata);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/metrics/summary', (req, res) => {
  try {
    const summary = metricTracker.getUnifiedMetricsSummary();
    res.json({ success: true, ...summary });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/recommendations/:businessId', async (req, res) => {
  try {
    const recommendations = await intelligentRecommendationEngine.getRecommendations(req.params.businessId);
    res.json({ success: true, recommendations });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as analyticsRoutes };

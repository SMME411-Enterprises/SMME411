import { Router } from 'express';
import { getBusinessIntelligenceEngine } from '../../src/lib/intelligence/business-intelligence-engine.js';
import { MarketplaceIntelligence } from '../../src/lib/intelligence/marketplace-intelligence.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { dispatchAdvisorForEvent } from '../../src/lib/agents/event-driven-advisors.ts';
import { maybeSendTrustScoreUpdateEmail } from '../lib/trust-score-notifications.js';
import { logWarn } from '../../src/lib/logger.js';

const router = Router();
const marketplaceIntelligence = new MarketplaceIntelligence();

// Every route here previously had no auth at all, and several defaulted
// businessId to a hardcoded 'b-gugulethu-trader' demo id when the caller
// omitted one instead of deriving the caller's own business -- meaning any
// request that forgot to pass businessId silently read/wrote that one
// shared demo business's events regardless of who was actually calling.
router.use(requireAuthenticatedUser);

// POST /api/intelligence/events
router.post('/events', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const businessId = own.id;
    const { eventType, eventName, eventCategory, eventData, source, importanceScore, isNoteworthy } = req.body;

    if (!eventType) {
      return res.status(400).json({
        success: false,
        error: 'eventType is required'
      });
    }

    const engine = getBusinessIntelligenceEngine();
    const { eventId, trustScoreUpdate } = await engine.trackEvent({
      businessId,
      eventType,
      eventName: eventName || eventType,
      eventCategory: eventCategory || 'business',
      eventData: eventData || {},
      source: source || 'api',
      importanceScore,
      isNoteworthy
    });

    if (trustScoreUpdate) {
      maybeSendTrustScoreUpdateEmail(trustScoreUpdate.businessId, trustScoreUpdate)
        .catch((err) => logWarn('Trust score email notice:', err.message));
    }

    // Fire-and-forget: dispatchAdvisorForEvent no-ops for every eventType
    // outside its own small allowlist, and never throws (see its own
    // try/catch) -- either way, it must never slow down or fail this
    // response, which is why it isn't awaited.
    dispatchAdvisorForEvent(eventType, businessId).catch(() => {});

    res.json({
      success: true,
      eventId,
      message: 'Event tracked successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to track event'
    });
  }
});

// GET /api/intelligence/events
router.get('/events', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const businessId = own.id;
    const eventType = req.query.eventType || undefined;
    const category = req.query.category || undefined;
    const limit = parseInt(req.query.limit || '20');
    const offset = parseInt(req.query.offset || '0');

    const engine = getBusinessIntelligenceEngine();
    const events = await engine.getEvents(businessId, {
      eventType,
      category,
      limit,
      offset,
      sortBy: 'occurred_at',
      sortOrder: 'desc'
    });

    res.json({
      success: true,
      events,
      count: events.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get events'
    });
  }
});

// GET /api/intelligence/summary
router.get('/summary', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const businessId = own.id;
    const engine = getBusinessIntelligenceEngine();
    const summary = await engine.getIntelligenceSummary(businessId);

    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get intelligence summary'
    });
  }
});

// GET /api/intelligence/network
//
// No real cross-business network-intelligence pipeline exists (no data
// model aggregates real supplier reliability, funder success rates, or
// seasonal demand across businesses). This used to return identical,
// fully invented supplier/funding/trend/insight data to every caller,
// presented as live collective analytics. BusinessIntelligenceDashboard.tsx
// already has its own clearly-named `fallbackNetworkData` for exactly
// this "no real data" case, so returning success: false lets that
// existing, honestly-labeled fallback do its job instead of the backend
// fabricating a response.
router.get('/network', async (req, res) => {
  res.json({
    success: false,
    error: 'Collective network intelligence is not yet available.'
  });
});

// GET /api/intelligence/marketplace/categories
//
// Real distinct product_category values from this business's own
// fact_sales_transactions rows -- lets the frontend offer a real picker
// instead of a hardcoded category list it has no way to know matches what
// this business actually sells.
router.get('/marketplace/categories', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const categories = await marketplaceIntelligence.getRealCategories(own.id);
    res.json({ success: true, categories });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to load sales categories'
    });
  }
});

// POST /api/intelligence/marketplace/:businessId/categories/:category/analyze
//
// Grained by product_category, not a per-product id -- the real sales
// table (fact_sales_transactions) has no product id or unit quantity, only
// a category and a transaction amount. See
// supabase/migrations/454_product_intelligence_category_grain.sql.
router.post('/marketplace/:businessId/categories/:category/analyze', async (req, res) => {
  try {
    const { businessId, category } = req.params;
    const own = await getOrCreateOwnBusiness(req.user.id);
    if (own.id !== businessId) {
      return res.status(403).json({ success: false, error: 'Forbidden: not your business' });
    }
    const result = await marketplaceIntelligence.analyzeSalesPatterns(businessId, category);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to analyze marketplace sales patterns'
    });
  }
});

export { router as intelligenceRoutes };

// backend/routes/admin/business-graph.js
//
// Makes supabase/migrations/108_business_graph.sql's query_business_graph()
// function demonstrably queryable now that backend/lib/business-graph.js
// actually writes real nodes/edges to it (funding approval, partner
// referral verification, certificate issuance). Read-only, admin-gated --
// no new UI, just a way to confirm the graph a given business sits in.
import { Router } from 'express';
import { requireAdminRole } from '../../middleware/adminAuth.js';
import { queryBusinessGraph } from '../../lib/business-graph.js';

const router = Router();
router.use(requireAdminRole);

// GET /api/admin/business-graph/:businessId?radius=2
router.get('/:businessId', async (req, res) => {
  try {
    const radius = Math.min(5, Math.max(1, parseInt(req.query.radius, 10) || 2));
    const nodes = await queryBusinessGraph(req.params.businessId, radius);
    res.json({ success: true, businessId: req.params.businessId, radius, nodes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as adminBusinessGraphRoutes };

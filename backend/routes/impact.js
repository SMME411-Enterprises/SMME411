// backend/routes/impact.js
//
// Thin wrapper around the impact-warehouse fact-table writer (src/lib/warehouse/ImpactWarehouse.ts)
// and the PDF report generator (src/lib/reports/ImpactReportGenerator.ts), both of which construct
// a privileged (service-role) Supabase client and can only run server-side.
import { Router } from 'express';
import { impactWarehouse } from '../../src/lib/warehouse/ImpactWarehouse.js';
import { ImpactReportGenerator } from '../../src/lib/reports/ImpactReportGenerator.js';
import { requireAdminRole } from '../middleware/adminAuth.js';

const router = Router();
const impactReportGenerator = new ImpactReportGenerator();

// GET /investor-evidence and GET /report are read-only aggregate stats --
// their real, legitimate audience is investors viewing InvestorDashboard.tsx
// (src/components/investor/InvestorDashboard.tsx), not platform admins, so
// they're registered before the admin gate below and stay public. No PII is
// exposed: investor_impact_summary is aggregate counts/sums only.
router.get('/investor-evidence', async (req, res) => {
  try {
    const evidence = await impactWarehouse.getInvestorEvidence();
    res.json({ success: true, ...evidence });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Every route below was fully unauthenticated and live. The four POST
// routes write directly into the real investor-evidence fact tables
// (fact_business_registrations etc.) with zero access control -- anyone
// could inject arbitrary funding/job/compliance events to inflate the
// numbers shown to real investors, and recordFunding also silently
// flips a business to registered/banked when the caller supplies
// status: 'approved'. There's no legitimate current caller for these
// writes, so gating them to admins rather than leaving an exploitable
// data-injection path open.
router.use(requireAdminRole);

router.post('/registration', async (req, res) => {
  try {
    const { businessId, source } = req.body || {};
    if (!businessId || !source) {
      return res.status(400).json({ success: false, error: 'businessId and source are required' });
    }
    await impactWarehouse.recordBusinessRegistration(businessId, source);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/funding', async (req, res) => {
  try {
    const { businessId, funderId, amount, status } = req.body || {};
    if (!businessId || !funderId || typeof amount !== 'number' || !status) {
      return res.status(400).json({ success: false, error: 'businessId, funderId, amount and status are required' });
    }
    await impactWarehouse.recordFunding(businessId, funderId, amount, status);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/job', async (req, res) => {
  try {
    const { businessId, jobTitle, employmentType } = req.body || {};
    if (!businessId || !jobTitle) {
      return res.status(400).json({ success: false, error: 'businessId and jobTitle are required' });
    }
    await impactWarehouse.recordJobCreated(businessId, jobTitle, employmentType);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/compliance', async (req, res) => {
  try {
    const { businessId, complianceType } = req.body || {};
    if (!businessId || !complianceType) {
      return res.status(400).json({ success: false, error: 'businessId and complianceType are required' });
    }
    await impactWarehouse.recordComplianceCompleted(businessId, complianceType);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/impact/report?period=monthly|quarterly|annual -- returns a PDF binary
router.get('/report', async (req, res) => {
  try {
    const period = ['monthly', 'quarterly', 'annual'].includes(req.query.period) ? req.query.period : 'monthly';
    const pdfBytes = await impactReportGenerator.generateReport(period);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="smme411-impact-report-${period}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as impactRoutes };

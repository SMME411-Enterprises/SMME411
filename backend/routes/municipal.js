// backend/routes/municipal.js
import { Router } from 'express';
import { MunicipalIntegration } from '../../src/lib/integrations/municipal/municipal-integration.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';

const router = Router();
const municipalIntegration = new MunicipalIntegration();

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

// Municipality/service reference data is public; licence applications and
// compliance/status lookups are business-specific and were previously
// fully unauthenticated, trusting a client-supplied businessId with no
// ownership check -- anyone could apply for a trade licence on another
// business's behalf, or read its licence/compliance status.
router.get('/municipalities', async (req, res) => {
  try {
    const municipalities = await municipalIntegration.getMunicipalities(req.query.province);
    res.json({ success: true, municipalities });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:municipalityId/services', async (req, res) => {
  try {
    const services = await municipalIntegration.getMunicipalServices(req.params.municipalityId);
    res.json({ success: true, services });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/licence/apply', requireAuthenticatedUser, async (req, res) => {
  try {
    const { businessId, municipalityId, licenceType, applicationData } = req.body || {};
    if (!businessId || !municipalityId || !licenceType) {
      return res.status(400).json({ success: false, error: 'businessId, municipalityId and licenceType are required' });
    }
    if (!(await assertOwnsBusiness(req, res, businessId))) return;
    const result = await municipalIntegration.applyForLicence(businessId, municipalityId, licenceType, applicationData || {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/licence/status/:businessId', requireAuthenticatedUser, async (req, res) => {
  try {
    if (!(await assertOwnsBusiness(req, res, req.params.businessId))) return;
    const applications = await municipalIntegration.getLicenceStatus(req.params.businessId);
    res.json({ success: true, applications });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/compliance/:businessId', requireAuthenticatedUser, async (req, res) => {
  try {
    if (!(await assertOwnsBusiness(req, res, req.params.businessId))) return;
    const compliance = await municipalIntegration.getMunicipalCompliance(req.params.businessId);
    res.json({ success: true, ...compliance });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as municipalRoutes };

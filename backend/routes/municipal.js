// backend/routes/municipal.js
import { Router } from 'express';
import { MunicipalIntegration } from '../../src/lib/integrations/municipal/municipal-integration.js';

const router = Router();
const municipalIntegration = new MunicipalIntegration();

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

router.post('/licence/apply', async (req, res) => {
  try {
    const { businessId, municipalityId, licenceType, applicationData } = req.body || {};
    if (!businessId || !municipalityId || !licenceType) {
      return res.status(400).json({ success: false, error: 'businessId, municipalityId and licenceType are required' });
    }
    const result = await municipalIntegration.applyForLicence(businessId, municipalityId, licenceType, applicationData || {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/licence/status/:businessId', async (req, res) => {
  try {
    const applications = await municipalIntegration.getLicenceStatus(req.params.businessId);
    res.json({ success: true, applications });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/compliance/:businessId', async (req, res) => {
  try {
    const compliance = await municipalIntegration.getMunicipalCompliance(req.params.businessId);
    res.json({ success: true, ...compliance });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as municipalRoutes };

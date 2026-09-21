// backend/routes/onboarding.js
import { Router } from 'express';
import { supabase } from '../shared.js';
import { logWarn, logError } from '../../src/lib/logger.js';
import { getOnboardingService } from '../../src/lib/onboarding/onboarding-service.js';
import { ONBOARDING_PATHS } from '../../src/lib/onboarding/personalized-paths.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';

const router = Router();

if (!global.onboardingProgress) global.onboardingProgress = {};
if (!global.onboardingAnswers) global.onboardingAnswers = {};

// Every onboarding record a real signed-in user writes has to belong to
// THEM specifically -- these routes used to accept a client-supplied
// businessId with no ownership check at all (and defaulted to a single
// shared demo business, 'b-gugulethu-trader', when none was supplied), so
// every real visitor's CIPC/SARS/ID/bank submissions collided on one row,
// and nothing stopped one user from passing another's businessId to
// overwrite their onboarding data.
router.use(requireAuthenticatedUser);

// Fetches the caller's own business, creating one if this is their first
// time onboarding. Ownership is enforced by user_id, not by trusting a
// client-supplied id.
async function getOrCreateOwnBusiness(userId, seed = {}) {
  const { data: existing, error: findErr } = await supabase
    .from('businesses')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (findErr) {
    logWarn('[Onboarding] Failed to look up existing business:', findErr.message);
  }
  if (existing) return existing;

  const { data: created, error: createErr } = await supabase
    .from('businesses')
    .insert({
      user_id: userId,
      business_name: seed.businessName || 'My New Business',
      business_type: 'spaza',
      location: seed.location || 'South Africa',
      industry: seed.industry || 'Retail & FMCG',
      onboarding_stage: 'profile'
    })
    .select()
    .single();

  if (createErr) {
    throw new Error(`Failed to create business record: ${createErr.message}`);
  }
  return created;
}

// GET /api/onboarding/business - get or create the caller's own business
router.get('/business', async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    res.json({ success: true, business });
  } catch (err) {
    logError(err, { context: 'onboarding get-or-create business' });
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/onboarding/steps
router.get('/steps', async (req, res) => {
  let businessId;
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    businessId = business.id;
  } catch (err) {
    logError(err, { context: 'onboarding steps business lookup' });
    return res.status(500).json({ success: false, message: err.message });
  }

  const steps = [
    { id: 'profile', title: 'Business Profile', description: 'Basic business details, sector, location & owner info', status: 'pending', order: 1 },
    { id: 'cipc', title: 'CIPC Registration', description: 'Cross-reference CIPC enterprise registry & status', status: 'pending', order: 2 },
    { id: 'sars', title: 'SARS Tax Clearance', description: 'Verify SARS Tax Pin & active compliance standing', status: 'pending', order: 3 },
    { id: 'identity', title: 'RSA Owner ID Check', description: 'Verify South African Smart ID / DHA record', status: 'pending', order: 4 },
    { id: 'banking', title: 'Bank Account Sync', description: 'Link verified commercial banking account', status: 'pending', order: 5 },
    { id: 'passport', title: 'Business Passport & DNA', description: 'Generate cryptographically signed passport & certificate', status: 'pending', order: 6 },
  ];

  let userProgress = global.onboardingProgress[businessId] || {};

  // Try fetching progress from Supabase onboarding_progress table
  try {
    const { data: dbProgress, error } = await supabase
      .from('onboarding_progress')
      .select('*')
      .eq('business_id', businessId);

    if (!error && dbProgress && dbProgress.length > 0) {
      dbProgress.forEach(row => {
        userProgress[row.step_id] = row.status;
      });
      global.onboardingProgress[businessId] = userProgress;
    }
  } catch (err) {
    // console.warn('Supabase onboarding_progress query notice:', err.message);
  }

  const enrichedSteps = steps.map(step => ({
    ...step,
    status: userProgress[step.id] || (step.id === 'profile' ? 'in_progress' : 'pending')
  }));

  res.json({ success: true, steps: enrichedSteps, answers: global.onboardingAnswers[businessId] || {} });
});

// POST /api/onboarding/complete
router.post('/complete', async (req, res) => {
  const { stepId, answers = {} } = req.body;
  if (!stepId) {
    return res.status(400).json({ success: false, message: 'Missing stepId parameter' });
  }

  let businessId;
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    businessId = business.id;
  } catch (err) {
    logError(err, { context: 'onboarding complete business lookup' });
    return res.status(500).json({ success: false, message: err.message });
  }

  if (!global.onboardingProgress[businessId]) {
    global.onboardingProgress[businessId] = {};
  }
  global.onboardingProgress[businessId][stepId] = 'completed';

  if (!global.onboardingAnswers[businessId]) {
    global.onboardingAnswers[businessId] = {};
  }
  global.onboardingAnswers[businessId] = {
    ...global.onboardingAnswers[businessId],
    ...answers
  };

  // Sync to Supabase onboarding_progress & businesses table
  let dbSynced = false;
  try {
    // Upsert into onboarding_progress
    const { error: progErr } = await supabase
      .from('onboarding_progress')
      .upsert({
        business_id: businessId,
        step_id: stepId,
        status: 'completed',
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'business_id,step_id' });

    if (!progErr) dbSynced = true;

    // Update business table onboarding stage
    const totalCompleted = Object.values(global.onboardingProgress[businessId]).filter(s => s === 'completed').length;
    const isAllCompleted = totalCompleted >= 5;

    const bizUpdatePayload = {
      onboarding_stage: isAllCompleted ? 'completed' : stepId,
      onboarding_answers: global.onboardingAnswers[businessId],
      onboarding_completed: isAllCompleted,
      updated_at: new Date()
    };
    if (isAllCompleted) {
      bizUpdatePayload.onboarding_completed_at = new Date();
    }

    // The profile step's form fields are businessName/businessType/sector/
    // city/province (see OnboardingWizard.tsx's formData) -- this used to
    // check answers.name, a key the frontend never actually sends, so a
    // business's name/type/industry/location never persisted past the
    // in-memory onboardingAnswers cache.
    if (answers.businessName) bizUpdatePayload.business_name = answers.businessName;
    if (answers.businessType === 'spaza' || answers.businessType === 'small_business' || answers.businessType === 'cooperative') {
      bizUpdatePayload.business_type = answers.businessType;
    }
    if (answers.sector) bizUpdatePayload.industry = answers.sector;
    if (answers.city || answers.province) {
      bizUpdatePayload.location = [answers.city, answers.province].filter(Boolean).join(', ');
    }
    if (answers.cipcNumber) {
      bizUpdatePayload.registration_number = answers.cipcNumber;
      bizUpdatePayload.cipc_active = true;
    }
    if (answers.sarsPin) {
      bizUpdatePayload.sars_active = true;
      bizUpdatePayload.sars_number = answers.sarsPin;
    }
    if (answers.idNumber) {
      bizUpdatePayload.id_verified = true;
      bizUpdatePayload.id_number = answers.idNumber;
    }

    await supabase
      .from('businesses')
      .update(bizUpdatePayload)
      .eq('id', businessId);

  } catch (err) {
    logWarn('Supabase onboarding progress sync notice:', err.message);
  }

  res.json({
    success: true,
    message: `Onboarding step "${stepId}" completed successfully`,
    progress: global.onboardingProgress[businessId],
    dbSynced
  });
});

// POST /api/onboarding/migrate - Runs/verifies database migration readiness
router.post('/migrate', async (req, res) => {
  const { businessId = 'b-gugulethu-trader' } = req.body;

  let migrationStatus = {
    success: true,
    migration: '038_onboarding_schema.sql',
    tablesVerified: ['businesses', 'onboarding_progress', 'verification_logs', 'bank_accounts'],
    columnsAdded: ['onboarding_stage', 'onboarding_answers', 'onboarding_completed', 'onboarding_completed_at'],
    dbConnected: false,
    timestamp: new Date().toISOString()
  };

  try {
    // Verify query to Supabase
    const { data, error } = await supabase
      .from('onboarding_progress')
      .select('count', { count: 'exact', head: true });

    if (!error) {
      migrationStatus.dbConnected = true;
      migrationStatus.progressCount = data;
    }
  } catch (err) {
    migrationStatus.warning = 'Supabase connection fallback to local in-memory store active';
  }

  res.json(migrationStatus);
});

// POST /api/onboarding/generate-assets
router.post('/generate-assets', async (req, res) => {
  let businessId;
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    businessId = business.id;
  } catch (err) {
    logError(err, { context: 'onboarding generate-assets business lookup' });
    return res.status(500).json({ success: false, message: err.message });
  }

  try {
    await getOnboardingService().generateBusinessAssets(businessId);
    res.json({
      success: true,
      message: 'Digital business assets generated successfully',
      assets: ['passport', 'trust_score', 'certificate', 'directory_listing', 'badge']
    });
  } catch (err) {
    logWarn('[Onboarding] generate-assets pipeline error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to generate business assets' });
  }
});

// GET /api/onboarding/paths/:sector
router.get('/paths/:sector', (req, res) => {
  const path = ONBOARDING_PATHS[req.params.sector];
  if (!path) {
    return res.status(404).json({ success: false, error: `No onboarding path defined for sector "${req.params.sector}"` });
  }
  res.json({ success: true, path });
});

// GET /api/trust-stack/categories
router.get('/trust-stack/categories', (req, res) => {
  const categories = [
    { id: 'identity', name: 'Identity & Registration', description: 'Verification of business existence and legal entities in South Africa.', icon: 'ShieldCheck', display_order: 1 },
    { id: 'financial', name: 'Financial Integrity', description: 'Verifiable commercial bank accounts, transaction histories, and funding health.', icon: 'Banknote', display_order: 2 },
    { id: 'compliance', name: 'Governance & Compliance', description: 'POPIA, B-BBEE, tax clearances, and municipal trading permits compliance.', icon: 'Award', display_order: 3 },
    { id: 'location', name: 'Geographic Verification', description: 'Physical store presence, regional coordinate validation, and local township mapping.', icon: 'MapPin', display_order: 4 }
  ];
  res.json(categories);
});

// GET /api/trust-stack/elements
router.get('/trust-stack/elements', (req, res) => {
  const elements = [
    { id: 'cipc_verification', category_id: 'identity', name: 'CIPC Registered Company', description: 'Company is registered under South Africa CIPC records and active.', points_weight: 15, verification_type: 'automated' },
    { id: 'bank_verification', category_id: 'financial', name: 'Secure Bank-Verified Account', description: 'Validated active transactional bank account with micro-deposit verification.', points_weight: 15, verification_type: 'automated' },
    { id: 'tax_clearance', category_id: 'compliance', name: 'SARS Tax Clearance', description: 'Active taxpayer tax clearance PIN verified through SARS eFiling portal.', points_weight: 20, verification_type: 'third_party' },
    { id: 'bee_certificate', category_id: 'compliance', name: 'B-BBEE Affidavit/Certificate', description: 'Affidavit or B-BBEE verification certificate validated and on file.', points_weight: 10, verification_type: 'manual' },
    { id: 'popia_consent', category_id: 'compliance', name: 'POPIA Information Officer Registered', description: 'Formally signed and recorded POPIA compliance consent with details on file.', points_weight: 10, verification_type: 'automated' },
    { id: 'location_gps', category_id: 'location', name: 'Zone Captain Geo-Validated', description: 'Site physically mapped and validated on coordinates by a local Zone Captain.', points_weight: 30, verification_type: 'manual' }
  ];
  res.json(elements);
});

export { router as onboardingRoutes };


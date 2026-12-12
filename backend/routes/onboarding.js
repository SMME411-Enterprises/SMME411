// backend/routes/onboarding.js
import { Router } from 'express';
import { supabase } from '../shared.js';
import { logWarn, logError } from '../../src/lib/logger.js';
import { getOnboardingService } from '../../src/lib/onboarding/onboarding-service.js';
import { ONBOARDING_PATHS } from '../../src/lib/onboarding/personalized-paths.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { TrustScoreEngine } from '../../src/lib/trust/TrustScoreEngine.js';
import { WorkflowEngine } from '../../src/lib/workflow/workflow-engine.ts';
import { createOnboardingWorkflowHandlers } from '../lib/workflow-handlers.js';

const router = Router();

// The 6 real onboarding steps (GET /steps below, mirrored by
// OnboardingWizard.tsx's own STEPS constant). POST /complete must check
// that every one of these specific ids is completed, not just a raw count
// -- a plain count (`totalCompleted >= 5`, this file's previous check)
// would mark onboarding fully "completed" (firing the one-time
// onboarding_completion workflow: certificate issuance, investor-
// visibility grant, funding-eligibility evaluation) after completing any
// 5 of the 6 steps, including runs that skip a required one (e.g. the
// `passport` business-passport/DNA-generation step) entirely.
const REQUIRED_ONBOARDING_STEP_IDS = ['profile', 'cipc', 'sars', 'identity', 'banking', 'passport'];

const trustScoreEngine = new TrustScoreEngine();
// Real, resumable workflow engine (supabase/migrations/456_workflow_engine.sql)
// replacing AutomatedJourneyEngine.runJourney(), which was dead in
// production (only called from a unit test). Fired once below, right when
// onboarding genuinely completes -- the one real trigger point this
// workflow needed and never had.
const onboardingWorkflowEngine = new WorkflowEngine(supabase, createOnboardingWorkflowHandlers(supabase));

// Every onboarding record a real signed-in user writes has to belong to
// THEM specifically -- these routes used to accept a client-supplied
// businessId with no ownership check at all (and defaulted to a single
// shared demo business, 'b-gugulethu-trader', when none was supplied), so
// every real visitor's CIPC/SARS/ID/bank submissions collided on one row,
// and nothing stopped one user from passing another's businessId to
// overwrite their onboarding data.
router.use(requireAuthenticatedUser);

// GET /api/onboarding/business - get or create the caller's own business
router.get('/business', async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);

    // businesses.trust_score is a frozen legacy column: 404_protect_trust_score.sql
    // locks it from direct client writes, and the only function that was
    // ever meant to refresh it (014_trust_score_algorithm.sql's
    // refresh_all_trust_scores) is called from nowhere, so it never moves
    // past whatever value the row started with. Every real score-changing
    // event (CIPC/SARS/bank/identity verification, Kazang sales activity,
    // ledger entries) updates the real business_trust_scores table via
    // TrustScoreEngine instead -- overlaying its calculated overall score
    // here is what makes HomePortal.tsx's businessInfo.trustScore (read
    // from this response) the same number the Trust Centre shows, rather
    // than two different "trust scores" for the same business.
    let trustScore = business.trust_score;
    try {
      const result = await trustScoreEngine.calculateOverallScore(business.id);
      trustScore = result.overall;
    } catch (scoreErr) {
      logWarn('Could not calculate real trust score, falling back to stored column:', scoreErr.message);
    }

    // Real certificates-table read for HomePortal's celebration-milestone
    // check (src/components/HomePortal.tsx) -- 'certificate_earned' is one
    // of CelebrationEngine's 9 real triggers but had no signal to check
    // against until now, since nothing fetched this before.
    let hasActiveCertificate = false;
    try {
      const { data: activeCert } = await supabase
        .from('certificates')
        .select('id')
        .eq('business_id', business.id)
        .eq('status', 'active')
        .limit(1)
        .maybeSingle();
      hasActiveCertificate = !!activeCert;
    } catch (certErr) {
      logWarn('Could not check certificate status, defaulting to none:', certErr.message);
    }

    res.json({ success: true, business: { ...business, trust_score: trustScore, has_active_certificate: hasActiveCertificate } });
  } catch (err) {
    logError(err, { context: 'onboarding get-or-create business' });
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/onboarding/profile - update the caller's own business profile
// fields and their own profiles.phone (the WhatsApp lookup number used by
// getBusinessByPhone in src/lib/whatsapp/message-processor.ts). Previously
// there was no endpoint for this at all: HomePortal.tsx's "Configure SMME
// Profile" panel only updated local React state via setBusinessInfo, so
// none of owner/business name/CIPC/industry/employees/phone ever reached
// the database, and profiles.phone in particular had no writer anywhere in
// the app -- meaning the WhatsApp business lookup could never match a real
// user's number.
router.put('/profile', async (req, res) => {
  const { fullName, businessName, employees, cipcNumber, industry, businessType, phone } = req.body || {};

  let businessId;
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    businessId = business.id;
  } catch (err) {
    logError(err, { context: 'onboarding profile update business lookup' });
    return res.status(500).json({ success: false, message: err.message });
  }

  const bizUpdate = {};
  if (typeof businessName === 'string' && businessName.trim()) bizUpdate.business_name = businessName.trim();
  if (typeof cipcNumber === 'string') bizUpdate.registration_number = cipcNumber.trim() || null;
  if (typeof industry === 'string' && industry.trim()) bizUpdate.industry = industry.trim();
  if (typeof businessType === 'string' && businessType.trim()) bizUpdate.business_type = businessType.trim();
  if (Number.isFinite(Number(employees)) && Number(employees) > 0) bizUpdate.employee_count = Math.floor(Number(employees));

  const profileUpdate = {};
  if (typeof fullName === 'string' && fullName.trim()) profileUpdate.full_name = fullName.trim();
  if (typeof phone === 'string') profileUpdate.phone = phone.trim() || null;

  try {
    if (Object.keys(bizUpdate).length > 0) {
      bizUpdate.updated_at = new Date().toISOString();
      const { error } = await supabase.from('businesses').update(bizUpdate).eq('id', businessId);
      if (error) throw error;
    }
    if (Object.keys(profileUpdate).length > 0) {
      profileUpdate.updated_at = new Date().toISOString();
      const { error } = await supabase.from('profiles').update(profileUpdate).eq('id', req.user.id);
      if (error) throw error;
    }
    res.json({ success: true });
  } catch (err) {
    logError(err, { context: 'onboarding profile update' });
    res.status(500).json({ success: false, message: err.message || 'Failed to save profile' });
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

  // Progress and answers are read fresh from Supabase on every request --
  // these used to live only in an in-memory global object, which reset to
  // empty on every server restart/redeploy, silently discarding every
  // user's onboarding progress and answers even though onboarding_progress
  // rows and businesses.onboarding_answers were (mostly) also being written.
  let userProgress = {};
  try {
    const { data: dbProgress, error } = await supabase
      .from('onboarding_progress')
      .select('step_id, status')
      .eq('business_id', businessId);
    if (error) throw error;
    (dbProgress || []).forEach(row => {
      userProgress[row.step_id] = row.status;
    });
  } catch (err) {
    logWarn('[Onboarding] Could not load progress from onboarding_progress table:', err.message);
  }

  let answers = {};
  try {
    const { data: biz, error } = await supabase
      .from('businesses')
      .select('onboarding_answers')
      .eq('id', businessId)
      .maybeSingle();
    if (error) throw error;
    answers = biz?.onboarding_answers || {};
  } catch (err) {
    logWarn('[Onboarding] Could not load onboarding_answers from businesses table:', err.message);
  }

  const enrichedSteps = steps.map(step => ({
    ...step,
    status: userProgress[step.id] || (step.id === 'profile' ? 'in_progress' : 'pending')
  }));

  res.json({ success: true, steps: enrichedSteps, answers });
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

  // Everything below writes straight to Supabase (onboarding_progress +
  // businesses.onboarding_answers) instead of an in-memory global object --
  // the in-memory version reset on every server restart/redeploy, silently
  // discarding progress and answers for every user. A write failure here
  // now returns a real error instead of quietly reporting success from a
  // cache that was never actually durable.
  try {
    const { error: progErr } = await supabase
      .from('onboarding_progress')
      .upsert({
        business_id: businessId,
        step_id: stepId,
        status: 'completed',
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'business_id,step_id' });
    if (progErr) throw progErr;

    const { data: allProgress, error: progressFetchErr } = await supabase
      .from('onboarding_progress')
      .select('step_id, status')
      .eq('business_id', businessId);
    if (progressFetchErr) throw progressFetchErr;

    const progress = {};
    (allProgress || []).forEach(row => { progress[row.step_id] = row.status; });
    const isAllCompleted = REQUIRED_ONBOARDING_STEP_IDS.every((id) => progress[id] === 'completed');

    const { data: existingBiz, error: bizFetchErr } = await supabase
      .from('businesses')
      .select('onboarding_answers')
      .eq('id', businessId)
      .maybeSingle();
    if (bizFetchErr) throw bizFetchErr;

    const mergedAnswers = { ...(existingBiz?.onboarding_answers || {}), ...answers };

    const bizUpdatePayload = {
      onboarding_stage: isAllCompleted ? 'completed' : stepId,
      onboarding_answers: mergedAnswers,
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
    // cipc_active/sars_active/id_verified are NOT set here, even though the
    // onboarding form collects these numbers -- this used to set all three
    // to true unconditionally from whatever string the user typed, with no
    // registry check, no document, no review. That's a real self-service
    // escalation: these same columns feed src/lib/funding/
    // ApplicationSnapshot.ts's complianceScore/taxCompliant, which drives
    // real SEFA funding decisions, so any signed-in user could self-qualify
    // for a better compliance score by typing any string into these fields.
    // The only legitimate paths that may set these flags are the real,
    // already-built ones: POST /api/verification/verify/manual (format-
    // validates and honestly labels itself [SIMULATION MODE] when no live
    // registry is configured, blocking CIPC/SARS claims outright in
    // production) and the admin-reviewed document pipeline
    // (verification_requests -> backend/routes/admin/verification-review.js
    // approve). The raw numbers are still saved below so the user's own
    // onboarding answers persist and prefill the real verification flow --
    // they're just not treated as proof of verification.
    if (answers.cipcNumber) {
      bizUpdatePayload.registration_number = answers.cipcNumber;
    }
    if (answers.sarsPin) {
      bizUpdatePayload.sars_number = answers.sarsPin;
    }
    if (answers.idNumber) {
      bizUpdatePayload.id_number = answers.idNumber;
    }

    const { error: bizUpdateErr } = await supabase
      .from('businesses')
      .update(bizUpdatePayload)
      .eq('id', businessId);
    if (bizUpdateErr) throw bizUpdateErr;

    // Fire the real onboarding_completion workflow exactly once, the
    // moment onboarding is genuinely done -- wrapped so a workflow failure
    // can never break the real onboarding response this is attached to
    // (same defensive pattern as backend/lib/business-graph.js).
    if (isAllCompleted) {
      onboardingWorkflowEngine.startRun('onboarding_completion', businessId).catch((err) => {
        logWarn('[Onboarding] onboarding_completion workflow failed to start:', err.message);
      });
    }

    res.json({
      success: true,
      message: `Onboarding step "${stepId}" completed successfully`,
      progress,
      dbSynced: true
    });
  } catch (err) {
    logError(err, { context: 'onboarding complete' });
    res.status(500).json({ success: false, message: 'Failed to save onboarding progress. Please try again.' });
  }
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


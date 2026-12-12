-- supabase/migrations/456_workflow_engine.sql
--
-- No WorkflowEngine/WorkflowDefinition/workflow_definitions existed
-- anywhere in this codebase -- the only candidate,
-- AutomatedJourneyEngine.runJourney(), is one hardcoded method with 10
-- fixed steps baked directly into control flow, no declarative step
-- format, and dead in production (its only caller outside its own file is
-- a unit test). This gives the app a real, resumable workflow engine:
-- definitions as data, runs and per-step state persisted so a run survives
-- a server restart instead of living only in an in-memory array.

CREATE TABLE IF NOT EXISTS workflow_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  -- Each step: { "id": "trust_score_synced", "handler_key": "syncTrustScore", "retry_policy": { "maxAttempts": 1 } }
  steps JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id UUID NOT NULL REFERENCES workflow_definitions(id),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed')),
  current_step TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_workflow_runs_business ON workflow_runs(business_id);

CREATE TABLE IF NOT EXISTS workflow_run_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES workflow_runs(id) ON DELETE CASCADE,
  step_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'skipped')),
  attempt INTEGER NOT NULL DEFAULT 0,
  result JSONB,
  error TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  UNIQUE(run_id, step_id)
);

CREATE INDEX IF NOT EXISTS idx_workflow_run_steps_run ON workflow_run_steps(run_id);

ALTER TABLE workflow_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_run_steps ENABLE ROW LEVEL SECURITY;

-- Written only by backend/routes/onboarding.js and src/lib/workflow/workflow-engine.ts
-- through the service-role client -- no client-side writer. Owner-scoped
-- SELECT is still useful if a future dashboard wants to show a business
-- owner their own run history.
CREATE POLICY "workflow_definitions_service_role_all" ON workflow_definitions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "workflow_runs_service_role_all" ON workflow_runs
  FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "workflow_runs_owner_select" ON workflow_runs
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM businesses WHERE businesses.id = workflow_runs.business_id AND businesses.user_id = auth.uid()
  ));

CREATE POLICY "workflow_run_steps_service_role_all" ON workflow_run_steps
  FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "workflow_run_steps_owner_select" ON workflow_run_steps
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM workflow_runs
    JOIN businesses ON businesses.id = workflow_runs.business_id
    WHERE workflow_runs.id = workflow_run_steps.run_id AND businesses.user_id = auth.uid()
  ));

-- The real onboarding-completion workflow, migrated from
-- AutomatedJourneyEngine.runJourney()'s 10 hardcoded steps as data. Three
-- of the original 10 (DNA calculation, passport snapshot, directory
-- publish) are intentionally not included here: their underlying modules
-- (BusinessDNA.ts, BusinessPassport.ts, directory-service.ts) import
-- src/lib/db/supabase's browser/localStorage-fallback client, which is not
-- verified safe to run under the backend's Node process the way
-- TrustScoreEngine and CertificateEngine already are (both already used
-- server-side in backend/routes/*.js with the service-role client) -- so
-- this workflow only re-triggers steps that are proven backend-safe.
-- Passport/directory already have their own real on-demand triggers
-- elsewhere in the app; this isn't a capability loss.
INSERT INTO workflow_definitions (name, description, steps)
VALUES (
  'onboarding_completion',
  'Runs once a business finishes onboarding (backend/routes/onboarding.js POST /complete): syncs the real trust score, attempts a real MEMBER certificate, and records the real downstream state (supplier pool slot, funding eligibility, investor visibility, renewal reminder).',
  '[
    {"id": "business_registered", "handler_key": "recordBusinessRegistered", "retry_policy": {"maxAttempts": 1}},
    {"id": "trust_score_synced", "handler_key": "syncTrustScore", "retry_policy": {"maxAttempts": 2}},
    {"id": "certificate_earned", "handler_key": "issueMemberCertificate", "retry_policy": {"maxAttempts": 1}},
    {"id": "supplier_pool_reserved", "handler_key": "reserveSupplierPoolSlot", "retry_policy": {"maxAttempts": 1}},
    {"id": "funding_eligibility_evaluated", "handler_key": "evaluateFundingEligibility", "retry_policy": {"maxAttempts": 1}},
    {"id": "investor_visibility_granted", "handler_key": "grantInvestorVisibility", "retry_policy": {"maxAttempts": 1}},
    {"id": "renewal_reminder_scheduled", "handler_key": "scheduleRenewalReminder", "retry_policy": {"maxAttempts": 1}}
  ]'::jsonb
)
ON CONFLICT (name) DO NOTHING;

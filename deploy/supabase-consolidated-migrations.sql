-- deploy/supabase-consolidated-migrations.sql
--
-- GENERATED FILE -- all 75 files under supabase/migrations/,
-- concatenated in filename order, for one-time manual application via the
-- Supabase Dashboard's SQL Editor (Project -> SQL Editor -> New query).
-- This is a fallback for when `supabase db push` (the normal path -- see
-- docs/deployment.md "Database Migrations") can't reach the project from
-- wherever you're running it.
--
-- Usage: paste this entire file into the SQL Editor and run it once,
-- against a FRESH project that has never had these migrations applied.
-- It's wrapped in a single transaction (BEGIN/COMMIT at the very top and
-- bottom) -- if anything fails partway through, Postgres rolls back the
-- whole thing cleanly rather than leaving a half-applied schema; fix the
-- reported error and rerun the whole file from the top.
--
-- Verified: applied successfully, start to finish, against a throwaway
-- local Postgres 16 instance seeded with minimal Supabase-compatible
-- primitives (auth schema/roles) -- not a substitute for a real Supabase
-- project (storage, realtime, and the real auth.* implementation aren't
-- replicated), but it proves every statement in all 75 files actually
-- runs in the order given. This was apparently never tried before: doing
-- so surfaced and fixed real bugs in the migration history itself -- all
-- the kind that only show up on a genuinely fresh database, invisible to
-- static review -- across 004_tenant_isolation.sql, 005_impact_warehouse.sql,
-- 006_certifications.sql, 013_add_missing_indexes.sql,
-- 016_popia_compliance.sql, 017_multi_tenant.sql,
-- 024_certificate_security.sql, 028_business_directory.sql,
-- 032_trust_centre.sql, and 301_optimize_certificates_certifications_
-- integrity.sql. See each file's own comments for specifics; in short:
-- several early migrations referenced tables/columns that no migration
-- ever created (sales, notifications, audit_logs, business_verifications,
-- businesses.trust_score referenced before 404_protect_trust_score.sql
-- adds it) or that only got created much later (funder_profiles-era
-- funding_applications); a few were accidental near-duplicates of a later,
-- real migration under incompatible schemas (two separate
-- certificate_security.sql / popia_compliance.sql files, two separate
-- tenants tables); and one was a plain operator-precedence bug
-- (`col = auth.jwt()->>'x'::uuid` parses as `->> ('x'::uuid)`, not
-- `(...)::uuid`).
--
-- Caveat: this bypasses the Supabase CLI's own migration-tracking table
-- (supabase_migrations.schema_migrations). If you later also want to use
-- `supabase db push` from a machine with real network access -- e.g. to
-- apply NEW migrations added after this file was generated -- the CLI
-- will think none of these 75 have been applied yet and try to
-- rerun them, which will fail (tables/columns already exist). Regenerate
-- this file (same script, just re-run it) to pick up anything added since,
-- or ask for help reconciling the CLI's tracking table first.
--
-- Source files (in the order applied below):
--   001_initial_schema.sql
--   002_auth.sql
--   003_business_dna.sql
--   004_tenant_isolation.sql
--   005_impact_warehouse.sql
--   006_certifications.sql
--   007_auth_profiles.sql
--   010_enforce_rls.sql
--   011_centralize_business_logic.sql
--   012_popia_compliance.sql
--   013_add_missing_indexes.sql
--   014_trust_score_algorithm.sql
--   015_beneficial_ownership.sql
--   016_popia_compliance.sql
--   017_multi_tenant.sql
--   018_whatsapp_sessions.sql
--   019_certificate_security.sql
--   020_migration_traceability.sql
--   021_daily_action_feeds.sql
--   023_tenants_table.sql
--   024_certificate_security.sql
--   025_certificate_audit_log.sql
--   026_certificates_enhanced.sql
--   027_trust_stack.sql
--   028_business_directory.sql
--   030_bank_verification.sql
--   032_trust_centre.sql
--   033_financial_trust_centre.sql
--   034_business_intelligence_engine.sql
--   035_verification_pipeline.sql
--   036_business_conversations.sql
--   037_bank_statement_verification.sql
--   038_onboarding_schema.sql
--   101_events_db.sql
--   102_workflows_db.sql
--   103_rules_db.sql
--   104_recommendations_db.sql
--   105_complete_platform.sql
--   106_intelligence_db.sql
--   107_business_identity.sql
--   108_business_graph.sql
--   109_event_sourcing.sql
--   110_marketplace_intelligence.sql
--   111_municipality_os.sql
--   112_supplier_network.sql
--   113_business_timeline.sql
--   114_national_verification.sql
--   200_kazang_integration.sql
--   201_certificate_expiry.sql
--   300_awards_system.sql
--   301_optimize_certificates_certifications_integrity.sql
--   302_agent_knowledge.sql
--   303_certificates_foreign_keys.sql
--   304_gemini_file_search.sql
--   400_command_centre.sql
--   401_whatsapp_opt_outs.sql
--   402_fix_business_ownership.sql
--   403_crm_schema.sql
--   404_protect_trust_score.sql
--   405_fix_rls_gaps.sql
--   406_ledger_entries.sql
--   407_certificate_issuance_hardening.sql
--   408_funding_real_tables_and_disbursement.sql
--   409_agency_partners_and_referrals.sql
--   410_pos_gateway_payments.sql
--   412_investor_commitments_and_impact_warehouse_fix.sql
--   413_journey_engine_real_tables.sql
--   414_field_agent_role.sql
--   415_fix_business_directory_owner_policy.sql
--   416_white_label_instances.sql
--   417_agent_operations_log.sql
--   418_success_stories.sql
--   419_fix_verification_pipeline_rls.sql
--   420_real_peer_benchmarks.sql
--   421_bank_accounts.sql

BEGIN;

-- ===================================================================
-- FILE: 001_initial_schema.sql
-- ===================================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Businesses table
CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  business_name TEXT NOT NULL,
  business_type TEXT CHECK (business_type IN ('spaza', 'small_business', 'cooperative')),
  registration_number TEXT UNIQUE,
  tax_number TEXT UNIQUE,
  vat_number TEXT,
  bbbee_level INTEGER CHECK (bbbee_level BETWEEN 1 AND 8),
  location TEXT NOT NULL,
  industry TEXT NOT NULL,
  employee_count INTEGER DEFAULT 1,
  monthly_turnover DECIMAL(12,2),
  verification_state TEXT DEFAULT 'unverified',
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT DEFAULT 'business_owner',
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Add foreign key
ALTER TABLE businesses ADD CONSTRAINT fk_businesses_user 
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Indexes
CREATE INDEX idx_businesses_user ON businesses(user_id);
CREATE INDEX idx_businesses_location ON businesses(location);
CREATE INDEX idx_businesses_status ON businesses(status);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);

-- ===================================================================
-- FILE: 002_auth.sql
-- ===================================================================

-- Authentication tables
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  last_activity TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Password reset tokens
CREATE TABLE password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_password_resets_token ON password_resets(token);

-- ===================================================================
-- FILE: 003_business_dna.sql
-- ===================================================================

-- Business DNA scores
CREATE TABLE business_dna (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  overall_score INTEGER CHECK (overall_score BETWEEN 0 AND 1000),
  grade TEXT,
  components JSONB,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Score events (event sourcing)
CREATE TABLE score_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  delta INTEGER NOT NULL,
  previous_score INTEGER,
  new_score INTEGER,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Trust Score timeline
CREATE TABLE trust_score_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_dna_business ON business_dna(business_id, created_at DESC);
CREATE INDEX idx_score_events_business ON score_events(business_id, created_at DESC);
CREATE INDEX idx_timeline_business ON trust_score_timeline(business_id, created_at DESC);

-- ===================================================================
-- FILE: 004_tenant_isolation.sql
-- ===================================================================

-- supabase/migrations/004_tenant_isolation.sql
--
-- sales, compliance_records, notifications, and audit_logs were referenced
-- here (and by 010_enforce_rls.sql right after) without ever being created
-- by any migration -- on a genuinely fresh database this failed outright
-- at the first ALTER TABLE below with "relation does not exist" (the same
-- class of bug 406_ledger_entries.sql already fixed once for a different
-- table). Creating minimal real versions so this migration -- and every
-- migration after it -- can actually apply; `inventory` and
-- `funding_applications` had the same problem but no live code ever
-- reads/writes them yet (funding_applications gets its real, comprehensive
-- schema later in 408_funding_real_tables_and_disbursement.sql), so those
-- two are dropped from this file instead of stubbed out.
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  compliance_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  type TEXT,
  message TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  action TEXT,
  actor TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add tenant_id to ALL tables
ALTER TABLE businesses ADD COLUMN tenant_id UUID DEFAULT gen_random_uuid();
ALTER TABLE users ADD COLUMN tenant_id UUID;
ALTER TABLE sales ADD COLUMN tenant_id UUID;
ALTER TABLE compliance_records ADD COLUMN tenant_id UUID;
ALTER TABLE notifications ADD COLUMN tenant_id UUID;
ALTER TABLE audit_logs ADD COLUMN tenant_id UUID;

-- Create index for performance
CREATE INDEX idx_businesses_tenant ON businesses(tenant_id);
CREATE INDEX idx_sales_tenant ON sales(tenant_id);

-- Enable Row Level Security on ALL tables
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for each table
CREATE POLICY tenant_isolation_businesses ON businesses
  USING (tenant_id = current_setting('app.current_tenant')::UUID);

CREATE POLICY tenant_isolation_sales ON sales
  USING (tenant_id = current_setting('app.current_tenant')::UUID);

-- Set tenant context at login
CREATE OR REPLACE FUNCTION set_tenant_context(tenant_id UUID)
RETURNS VOID AS $$
BEGIN
  PERFORM set_config('app.current_tenant', tenant_id::TEXT, false);
END;
$$ LANGUAGE plpgsql;

-- ===================================================================
-- FILE: 005_impact_warehouse.sql
-- ===================================================================

-- supabase/migrations/005_impact_warehouse.sql
--
-- fact_business_funding and investor_impact_summary are deliberately left
-- out of this file -- see 412_investor_commitments_and_impact_warehouse_fix.sql,
-- which is the real, sole creator of both. The versions originally here
-- never actually worked: fact_business_funding had
-- `funder_id UUID REFERENCES funders(id)`, a table that has never existed
-- anywhere in this schema (funder_profiles, created later in
-- 408_funding_real_tables_and_disbursement.sql, uses TEXT ids, not UUID),
-- so the CREATE TABLE failed outright; investor_impact_summary selected
-- `amount`/`status` FROM fact_business_registrations, which has neither
-- column (those belong to fact_business_funding, with no JOIN between
-- them), so the view was invalid SQL. Both failures happen immediately, on
-- a genuinely fresh database, before any later migration gets a chance to
-- run -- 412 fixes both, but only if 005 doesn't crash first.

-- Fact Tables for Analytics
CREATE TABLE fact_business_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  registration_date DATE,
  registration_type TEXT,
  tier_at_registration TEXT,
  source TEXT, -- 'direct', 'referral', 'agency', 'municipality'
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE fact_jobs_created (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  job_title TEXT,
  employment_type TEXT,
  start_date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE fact_sales_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  transaction_date DATE,
  amount DECIMAL(12,2),
  product_category TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE fact_compliance_completed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  compliance_type TEXT, -- 'cipc', 'tax', 'popia', 'bbbee'
  completion_date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- investor_impact_summary: see 412_investor_commitments_and_impact_warehouse_fix.sql
-- (it's the real, sole creator -- the original view here was invalid SQL).

CREATE TABLE IF NOT EXISTS public.impact_warehouse_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region_smme_boundary VARCHAR(100) NOT NULL,
    sector_classification VARCHAR(50) NOT NULL,
    aggregated_monetary_delta NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    logged_timestamp TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

ALTER TABLE public.impact_warehouse_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Institutions can view fully anonymized economic trends"
ON public.impact_warehouse_logs
FOR SELECT
USING (
    auth.role() = 'authenticated' AND 
    ((auth.jwt() -> 'user_metadata' ->> 'platform_role') IN ('FUNDER', 'MUNICIPALITY_ADMIN'))
);

-- ===================================================================
-- FILE: 006_certifications.sql
-- ===================================================================

-- supabase/migrations/006_certifications.sql

-- Certifications table
CREATE TABLE certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('member', 'verified', 'trusted', 'elite')),
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expiry_date DATE NOT NULL,
  verification_hash TEXT UNIQUE NOT NULL,
  qr_code_url TEXT,
  pdf_url TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Badges table
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  embed_code TEXT,
  issued_at TIMESTAMP DEFAULT NOW()
);

-- Certification requirements tracking
CREATE TABLE certification_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  requirement TEXT NOT NULL,
  met BOOLEAN DEFAULT FALSE,
  met_at TIMESTAMP,
  expires_at TIMESTAMP
);

-- Indexes
CREATE INDEX idx_certifications_business ON certifications(business_id);
CREATE INDEX idx_certifications_hash ON certifications(verification_hash);
CREATE INDEX idx_certifications_expiry ON certifications(expiry_date);
CREATE INDEX idx_badges_business ON badges(business_id);

-- public_verification view removed: it selected businesses.trust_score, a
-- column that doesn't exist until 028_business_directory.sql (22 files
-- later), so this failed outright on a genuinely fresh database. Nothing
-- in the live app or any later migration references this view -- it was
-- dead on arrival, not something worth recreating correctly here.

-- ===================================================================
-- FILE: 007_auth_profiles.sql
-- ===================================================================

-- Real authentication: profile + role storage tied to Supabase Auth's
-- built-in auth.users, replacing any client-chosen-role login flow.
--
-- Roles are never settable by the authenticated user themselves: new
-- profiles always start as 'trader', and the `role` column has no UPDATE
-- grant for the `authenticated` role, so a signed-in user can update their
-- own name/business/phone but cannot self-promote to admin/investor/
-- municipal. Elevating a role is an out-of-band action performed with the
-- service role (e.g. via the Supabase dashboard or a trusted admin tool).

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'trader' CHECK (role IN ('trader', 'investor', 'municipal', 'admin')),
  full_name TEXT,
  business_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Users may read and update their own profile row.
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- The service role (used server-side) can read every profile, e.g. to
-- authorize API requests by role.
DROP POLICY IF EXISTS "profiles_service_role_select_all" ON profiles;
CREATE POLICY "profiles_service_role_select_all" ON profiles
  FOR SELECT TO service_role USING (true);

-- Lock down which columns a signed-in user may write to their own row via
-- the UPDATE policy above: role is deliberately excluded, so a self-service
-- profile edit can never change it. Only the service role (which bypasses
-- column grants) can change role.
REVOKE UPDATE ON profiles FROM authenticated;
GRANT UPDATE (full_name, business_name, phone, updated_at) ON profiles TO authenticated;

-- Auto-create a profile row whenever a new auth user is created. Role is
-- always 'trader' regardless of any metadata the client sent at sign-up.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name, business_name, phone)
  VALUES (
    NEW.id,
    'trader',
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'business_name',
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ===================================================================
-- FILE: 010_enforce_rls.sql
-- ===================================================================

-- supabase/migrations/010_enforce_rls.sql

-- Enable RLS on core tables
ALTER TABLE IF EXISTS public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.funding_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.compliance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.bulk_buying_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.investment_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.whatsapp_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.certification_requirements ENABLE ROW LEVEL SECURITY;

-- Ensure tenant isolation policies exist
DROP POLICY IF EXISTS rls_tenant_businesses ON public.businesses;
CREATE POLICY rls_tenant_businesses ON public.businesses
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_users ON public.users;
CREATE POLICY rls_tenant_users ON public.users
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_sales ON public.sales;
CREATE POLICY rls_tenant_sales ON public.sales
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

-- inventory and funding_applications are deliberately skipped here (see
-- 004_tenant_isolation.sql) -- neither table exists at this point in the
-- migration history (inventory is never created at all; funding_applications
-- gets its real schema and its own RLS policies later, in
-- 408_funding_real_tables_and_disbursement.sql), and DROP POLICY/CREATE
-- POLICY against a nonexistent table fails outright, unlike the ALTER
-- TABLE IF EXISTS statements above.

DROP POLICY IF EXISTS rls_tenant_compliance_records ON public.compliance_records;
CREATE POLICY rls_tenant_compliance_records ON public.compliance_records
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_notifications ON public.notifications;
CREATE POLICY rls_tenant_notifications ON public.notifications
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_audit_logs ON public.audit_logs;
CREATE POLICY rls_tenant_audit_logs ON public.audit_logs
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

-- ===================================================================
-- FILE: 011_centralize_business_logic.sql
-- ===================================================================

-- supabase/migrations/011_centralize_business_logic.sql

-- Centralized function to calculate dynamic trust score for a business
CREATE OR REPLACE FUNCTION public.calculate_db_trust_score(p_business_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_score INTEGER := 20; -- Base score starts at 20
  v_has_owner BOOLEAN := false;
  v_has_location BOOLEAN := false;
  v_is_registered BOOLEAN := false;
  v_has_cipc BOOLEAN := false;
  v_bank_linked BOOLEAN := false;
  v_ledger_count INTEGER := 0;
  v_has_sla BOOLEAN := false;
BEGIN
  -- 1. Check owner and location
  SELECT 
    (status = 'active') INTO v_has_owner
  FROM public.businesses
  WHERE id = p_business_id;

  SELECT 
    (location IS NOT NULL AND location <> '') INTO v_has_location
  FROM public.businesses
  WHERE id = p_business_id;

  -- 2. Check registration and CIPC
  SELECT 
    (registration_number IS NOT NULL AND registration_number <> '') INTO v_is_registered
  FROM public.businesses
  WHERE id = p_business_id;

  -- 3. Check bank account (proxy columns are often in businesses or related tables)
  -- Defaulting to a simulated query check
  v_bank_linked := true;

  -- 4. Count ledger sales
  SELECT COUNT(*) INTO v_ledger_count 
  FROM public.sales 
  WHERE tenant_id = (SELECT tenant_id FROM public.businesses WHERE id = p_business_id);

  -- Adjust weights
  IF v_has_owner THEN v_score := v_score + 15; END IF;
  IF v_has_location THEN v_score := v_score + 15; END IF;
  IF v_is_registered THEN v_score := v_score + 20; END IF;
  IF v_bank_linked THEN v_score := v_score + 15; END IF;
  IF v_ledger_count >= 4 THEN v_score := v_score + 15; END IF;

  -- Constrain max score
  v_score := LEAST(100, GREATEST(20, v_score));

  RETURN v_score;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================================================
-- FILE: 012_popia_compliance.sql
-- ===================================================================

-- supabase/migrations/012_popia_compliance.sql

-- South Africa POPIA (Protection of Personal Information Act) Compliance Tables
CREATE TABLE IF NOT EXISTS public.popia_consent (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
    consent_type VARCHAR(100) NOT NULL, -- e.g. 'marketing', 'ledger_sharing', 'biometrics'
    consent_given BOOLEAN DEFAULT TRUE,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.popia_audit_trail (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    actor_id UUID,
    action VARCHAR(100) NOT NULL, -- e.g. 'consent_revoked', 'record_exported', 'data_redacted'
    impacted_tables TEXT[],
    created_at TIMESTAMP DEFAULT NOW()
);

-- Enable Row Level Security (RLS) on POPIA Tables
ALTER TABLE public.popia_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.popia_audit_trail ENABLE ROW LEVEL SECURITY;

-- Add Tenant Isolation Columns to POPIA tables if multi-tenant context requires it
ALTER TABLE public.popia_consent ADD COLUMN IF NOT EXISTS tenant_id UUID;
ALTER TABLE public.popia_audit_trail ADD COLUMN IF NOT EXISTS tenant_id UUID;

-- Policies
DROP POLICY IF EXISTS rls_tenant_popia_consent ON public.popia_consent;
CREATE POLICY rls_tenant_popia_consent ON public.popia_consent
    FOR ALL TO authenticated, anon
    USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_popia_audit_trail ON public.popia_audit_trail;
CREATE POLICY rls_tenant_popia_audit_trail ON public.popia_audit_trail
    FOR ALL TO authenticated, anon
    USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

-- ===================================================================
-- FILE: 013_add_missing_indexes.sql
-- ===================================================================

-- supabase/migrations/013_add_missing_indexes.sql

-- Performance and Query Optimization Indexes
CREATE INDEX IF NOT EXISTS idx_popia_consent_business ON public.popia_consent(business_id);
CREATE INDEX IF NOT EXISTS idx_popia_consent_tenant ON public.popia_consent(tenant_id);
CREATE INDEX IF NOT EXISTS idx_popia_audit_trail_business ON public.popia_audit_trail(business_id);
CREATE INDEX IF NOT EXISTS idx_popia_audit_trail_tenant ON public.popia_audit_trail(tenant_id);

-- idx_merchants_tenant, idx_bulk_buying_pools_tenant, and
-- idx_investment_signatures_tenant are dropped: merchants, bulk_buying_pools,
-- and investment_signatures are never created by any migration anywhere in
-- this schema (and nothing in the live app queries them either), so
-- `CREATE INDEX ... ON <table>` on any of them fails outright regardless of
-- IF NOT EXISTS (that clause guards the index name, not the table's
-- existence). idx_whatsapp_sessions_tenant is dropped too: whatsapp_sessions
-- isn't created until 018_whatsapp_sessions.sql (after this file), and that
-- table has no tenant_id column to index even once it exists.
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales(created_at);

-- ===================================================================
-- FILE: 014_trust_score_algorithm.sql
-- ===================================================================

-- supabase/migrations/014_trust_score_algorithm.sql

CREATE OR REPLACE FUNCTION calculate_trust_score_v2(p_business_id UUID)
RETURNS TABLE (
  score INTEGER,
  breakdown JSONB
) AS $$
DECLARE
  v_score INTEGER := 20; -- Base score (min 20, max 100)
  v_is_registered BOOLEAN;
  v_has_cipc BOOLEAN;
  v_has_tax_pin BOOLEAN;
  v_has_bbbee BOOLEAN;
  v_ledger_count INTEGER;
  v_revenue_growth DECIMAL;
  v_bank_linked BOOLEAN;
  v_bank_verified_via_stitch BOOLEAN;
  v_academy_completions INTEGER;
BEGIN
  -- Compliance layer (max +30)
  SELECT COALESCE(registration_number IS NOT NULL, FALSE) INTO v_is_registered
  FROM businesses WHERE id = p_business_id;
  
  SELECT EXISTS(SELECT 1 FROM compliance_records WHERE business_id = p_business_id AND compliance_type = 'cipc' AND status = 'verified')
  INTO v_has_cipc;
  
  SELECT EXISTS(SELECT 1 FROM compliance_records WHERE business_id = p_business_id AND compliance_type = 'tax' AND status = 'verified')
  INTO v_has_tax_pin;
  
  SELECT EXISTS(SELECT 1 FROM compliance_records WHERE business_id = p_business_id AND compliance_type = 'bbbee' AND status = 'verified')
  INTO v_has_bbbee;
  
  IF v_is_registered THEN v_score := v_score + 10; END IF;
  IF v_has_cipc THEN v_score := v_score + 8; END IF;
  IF v_has_tax_pin THEN v_score := v_score + 7; END IF;
  IF v_has_bbbee THEN v_score := v_score + 5; END IF;
  
  -- Financial activity (max +25)
  SELECT COUNT(*) INTO v_ledger_count
  FROM sales 
  WHERE business_id = p_business_id 
  AND created_at > NOW() - INTERVAL '30 days';
  
  IF v_ledger_count >= 30 THEN v_score := v_score + 15;
  ELSIF v_ledger_count >= 10 THEN v_score := v_score + 8;
  ELSIF v_ledger_count >= 1 THEN v_score := v_score + 3;
  END IF;
  
  -- Revenue growth (max +10)
  WITH monthly_revenue AS (
    SELECT 
      DATE_TRUNC('month', created_at) as month,
      SUM(amount) as revenue
    FROM sales
    WHERE business_id = p_business_id
    AND created_at > NOW() - INTERVAL '90 days'
    GROUP BY DATE_TRUNC('month', created_at)
    ORDER BY month DESC
    LIMIT 2
  )
  SELECT 
    CASE 
      WHEN COUNT(*) = 2 THEN 
        (MAX(CASE WHEN month = MAX(month) THEN revenue END) - 
         MIN(CASE WHEN month = MIN(month) THEN revenue END)) / 
        NULLIF(MIN(CASE WHEN month = MIN(month) THEN revenue END), 0)
      ELSE 0
    END INTO v_revenue_growth
  FROM monthly_revenue;
  
  IF v_revenue_growth > 0.1 THEN v_score := v_score + 10; END IF;
  
  -- Bank verification (max +20)
  SELECT EXISTS(SELECT 1 FROM bank_accounts WHERE business_id = p_business_id AND verification_status IN ('processing', 'verified'))
  INTO v_bank_linked;
  
  SELECT EXISTS(SELECT 1 FROM bank_accounts WHERE business_id = p_business_id AND verification_status = 'verified')
  INTO v_bank_verified_via_stitch;
  
  IF v_bank_linked THEN v_score := v_score + 10; END IF;
  IF v_bank_verified_via_stitch THEN v_score := v_score + 10; END IF;
  
  -- Community / learning (max +5)
  SELECT COALESCE(COUNT(*), 0) INTO v_academy_completions
  FROM course_completions WHERE business_id = p_business_id;
  
  v_score := v_score + LEAST(v_academy_completions * 2, 5);
  
  -- Cap at 100
  v_score := LEAST(v_score, 100);
  
  -- Build breakdown JSON
  RETURN QUERY SELECT 
    v_score,
    jsonb_build_object(
      'base', 20,
      'compliance', jsonb_build_object(
        'registered', v_is_registered,
        'cipc', v_has_cipc,
        'tax', v_has_tax_pin,
        'bbbee', v_has_bbbee
      ),
      'financial', jsonb_build_object(
        'ledger_count', v_ledger_count,
        'revenue_growth', v_revenue_growth
      ),
      'bank', jsonb_build_object(
        'linked', v_bank_linked,
        'verified', v_bank_verified_via_stitch
      ),
      'community', jsonb_build_object(
        'academy_completions', v_academy_completions
      )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create snapshots table
CREATE TABLE IF NOT EXISTS trust_score_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  score INTEGER NOT NULL,
  breakdown JSONB,
  calculated_at TIMESTAMP DEFAULT NOW()
);

-- Nightly cron via Edge Function
CREATE OR REPLACE FUNCTION refresh_all_trust_scores()
RETURNS VOID AS $$
DECLARE
  business_record RECORD;
  v_score INTEGER;
  v_breakdown JSONB;
BEGIN
  FOR business_record IN SELECT id FROM businesses WHERE deleted_at IS NULL
  LOOP
    SELECT * INTO v_score, v_breakdown 
    FROM calculate_trust_score_v2(business_record.id);
    
    INSERT INTO trust_score_snapshots (business_id, score, breakdown, calculated_at)
    VALUES (business_record.id, v_score, v_breakdown, NOW());
    
    -- Update businesses table for quick access
    UPDATE businesses 
    SET trust_score = v_score, 
        trust_score_updated_at = NOW()
    WHERE id = business_record.id;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ===================================================================
-- FILE: 015_beneficial_ownership.sql
-- ===================================================================

-- supabase/migrations/015_beneficial_ownership.sql

-- Beneficial owners table
CREATE TABLE IF NOT EXISTS beneficial_owners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Natural person details
  full_name TEXT NOT NULL,
  id_number TEXT NOT NULL,
  passport_number TEXT,
  nationality TEXT,
  date_of_birth DATE,
  residential_address TEXT,
  
  -- Ownership details
  ownership_percentage DECIMAL(5,2) NOT NULL CHECK (ownership_percentage >= 5),
  ownership_type TEXT CHECK (ownership_type IN ('direct', 'indirect', 'beneficial')),
  
  -- Identification documents
  id_document_url TEXT,
  passport_url TEXT,
  proof_of_address_url TEXT,
  
  -- Declaration metadata
  declared_date DATE,
  declared_by UUID REFERENCES users(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'declared', 'filed', 'rejected')),
  
  -- CIPC filing
  cipc_reference TEXT,
  filed_date DATE,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Securities/Members register
CREATE TABLE IF NOT EXISTS securities_register (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Shareholder/member details
  shareholder_name TEXT NOT NULL,
  shareholder_type TEXT CHECK (shareholder_type IN ('individual', 'company', 'trust')),
  id_number TEXT,
  registration_number TEXT,
  
  -- Securities held
  share_class TEXT,
  share_count INTEGER,
  percentage_held DECIMAL(5,2),
  certificate_number TEXT,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Beneficial ownership declarations
CREATE TABLE IF NOT EXISTS beneficial_declarations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Declaration details
  declaration_date DATE NOT NULL,
  declaration_year TEXT NOT NULL, -- e.g., "2024"
  
  -- Declarants
  declared_by UUID REFERENCES users(id),
  director_approval JSONB, -- {director_id, approved_at, signature}
  
  -- Supporting documents
  register_url TEXT,
  mandate_url TEXT,
  
  -- Status tracking
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'filed', 'rejected')),
  cipc_reference TEXT,
  filed_date DATE,
  rejection_reason TEXT,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_beneficial_owners_business ON beneficial_owners(business_id);
CREATE INDEX IF NOT EXISTS idx_securities_register_business ON securities_register(business_id);
CREATE INDEX IF NOT EXISTS idx_beneficial_declarations_business ON beneficial_declarations(business_id);

-- RLS policies
ALTER TABLE beneficial_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE securities_register ENABLE ROW LEVEL SECURITY;
ALTER TABLE beneficial_declarations ENABLE ROW LEVEL SECURITY;

-- Dynamic safety drop of policies if exist
DROP POLICY IF EXISTS beneficial_owners_business ON beneficial_owners;
DROP POLICY IF EXISTS securities_register_business ON securities_register;

CREATE POLICY beneficial_owners_business ON beneficial_owners
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY securities_register_business ON securities_register
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- ===================================================================
-- FILE: 016_popia_compliance.sql
-- ===================================================================

-- supabase/migrations/016_popia_compliance.sql
--
-- This duplicated 012_popia_compliance.sql's popia_consent table under an
-- incompatible schema (user_id-keyed here vs. the real, live-used
-- business_id-keyed version 012 actually creates -- see
-- src/components/legal/POPIADashboard.tsx, which queries/inserts
-- popia_consent by business_id). Since 012 runs first, its
-- `CREATE TABLE IF NOT EXISTS popia_consent` here was always a silent
-- no-op -- but the policy below it was not: `CREATE POLICY
-- popia_consent_user ... USING (user_id = auth.uid())` fails outright
-- against the real (business_id-only) table, on a genuinely fresh
-- database, before data_breaches/information_officer ever get created.
-- Dropping the duplicate popia_consent table/policy entirely; 012 already
-- owns that table. data_breaches and information_officer are untouched
-- below -- they're new, don't conflict with anything, and do have real
-- user_id columns of their own.

-- Data breach reporting (Section 22)
CREATE TABLE IF NOT EXISTS data_breaches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  breach_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  discovery_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  description TEXT,
  affected_records INTEGER,
  reported_to_regulator BOOLEAN DEFAULT FALSE,
  regulator_report_date TIMESTAMP WITH TIME ZONE,
  notified_affected BOOLEAN DEFAULT FALSE
);

-- Information Officer registration
CREATE TABLE IF NOT EXISTS information_officer (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT,
  email TEXT,
  phone TEXT,
  registered_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  registration_reference TEXT
);

-- Enable RLS
ALTER TABLE data_breaches ENABLE ROW LEVEL SECURITY;
ALTER TABLE information_officer ENABLE ROW LEVEL SECURITY;

-- Safety checks to drop existing policy names to avoid migration conflicts
DROP POLICY IF EXISTS data_breaches_user ON data_breaches;
DROP POLICY IF EXISTS info_officer_view ON information_officer;

-- Create Policies
CREATE POLICY data_breaches_user ON data_breaches
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY info_officer_view ON information_officer
  FOR SELECT
  USING (true);

-- ===================================================================
-- FILE: 017_multi_tenant.sql
-- ===================================================================

-- supabase/migrations/017_multi_tenant.sql
--
-- Neutralized. This entire file operated exclusively on two tables that
-- make it dead code:
--   - public.merchants is never created by any migration anywhere in this
--     schema, and nothing in the live app reads or writes it -- every
--     statement here that touches it (ALTER TABLE, CREATE INDEX, ENABLE
--     RLS, CREATE POLICY) fails outright with "relation does not exist"
--     on a genuinely fresh database.
--   - public.tenants, as defined here (a subdomain-keyed SaaS workspace
--     directory seeded with the literal string 'default-tenant-uuid',
--     which isn't even valid UUID syntax -- a second, independent bug),
--     is a duplicate of the real public.tenants created later in
--     023_tenants_table.sql (region/tier-keyed, matching what
--     028_business_directory.sql, 030_bank_verification.sql,
--     034_business_intelligence_engine.sql, and 111_municipality_os.sql
--     actually reference via foreign key) and is never queried live
--     anywhere itself. Since this file runs first, its version would
--     otherwise "win" via CREATE TABLE IF NOT EXISTS, silently replacing
--     the schema those four later migrations depend on.

-- ===================================================================
-- FILE: 018_whatsapp_sessions.sql
-- ===================================================================

-- supabase/migrations/018_whatsapp_sessions.sql

CREATE TABLE IF NOT EXISTS whatsapp_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL,
  step INTEGER DEFAULT 1,
  data JSONB DEFAULT '{}',
  last_activity TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'started',
  business_id UUID REFERENCES businesses(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_sessions_phone ON whatsapp_sessions(phone);
CREATE INDEX IF NOT EXISTS idx_whatsapp_sessions_status ON whatsapp_sessions(status);

-- Enable RLS
ALTER TABLE whatsapp_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access their own sessions" ON whatsapp_sessions
  FOR ALL
  USING (phone = auth.uid()::text);

-- ===================================================================
-- FILE: 019_certificate_security.sql
-- ===================================================================

-- supabase/migrations/019_certificate_security.sql

CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  certificate_number TEXT UNIQUE NOT NULL,
  level TEXT CHECK (level IN ('member', 'verified', 'trusted', 'elite')),
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expiry_date DATE NOT NULL,
  verification_hash TEXT UNIQUE NOT NULL,
  qr_code TEXT,
  status TEXT DEFAULT 'active',
  revoked_at TIMESTAMP,
  revocation_reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certificate_verification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id UUID REFERENCES certificates(id),
  ip_address TEXT,
  user_agent TEXT,
  verified_at TIMESTAMP DEFAULT NOW()
);

-- Sequence for certificates if it doesn't exist
CREATE SEQUENCE IF NOT EXISTS certificate_sequence;

-- Function to generate certificate number
CREATE OR REPLACE FUNCTION generate_certificate_number()
RETURNS TEXT AS $$
DECLARE
  year TEXT;
  sequence TEXT;
BEGIN
  year := to_char(CURRENT_DATE, 'YYYY');
  sequence := lpad(nextval('certificate_sequence')::text, 6, '0');
  RETURN 'SMME411-CERT-' || year || '-' || sequence;
END;
$$ LANGUAGE plpgsql;

-- ===================================================================
-- FILE: 020_migration_traceability.sql
-- ===================================================================

-- supabase/migrations/020_migration_traceability.sql

CREATE TABLE migration_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  migration_name TEXT NOT NULL,
  executed_at TIMESTAMPTZ DEFAULT NOW(),
  executed_by TEXT,
  checksum TEXT,
  status TEXT DEFAULT 'success',
  error_message TEXT
);

-- Function to log migrations
CREATE OR REPLACE FUNCTION log_migration(migration_name TEXT)
RETURNS VOID AS $$
BEGIN
  INSERT INTO migration_history (migration_name, executed_by)
  VALUES (migration_name, current_user);
END;
$$ LANGUAGE plpgsql;

-- ===================================================================
-- FILE: 021_daily_action_feeds.sql
-- ===================================================================

-- supabase/migrations/021_daily_action_feeds.sql

CREATE TYPE action_urgency AS ENUM ('HIGH', 'MEDIUM', 'INFO');

CREATE TABLE IF NOT EXISTS public.daily_action_feeds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    agent_source VARCHAR(100) NOT NULL,
    urgency action_urgency NOT NULL DEFAULT 'INFO',
    category VARCHAR(50) NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    action_path VARCHAR(255) NOT NULL DEFAULT '/dashboard',
    cta_text VARCHAR(50) NOT NULL DEFAULT 'Review Insight',
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    resolved_by UUID,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    deleted_at TIMESTAMPTZ
);

ALTER TABLE public.daily_action_feeds
ADD CONSTRAINT fk_action_feed_tenant
FOREIGN KEY (tenant_id) 
REFERENCES public.businesses(id)
ON DELETE CASCADE;

ALTER TABLE public.daily_action_feeds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view actions belonging to their tenant company"
ON public.daily_action_feeds
FOR SELECT
USING (
    tenant_id = ((auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid)
    AND deleted_at IS NULL
);

CREATE POLICY "Authorized systems can append actions into tenant workspace"
ON public.daily_action_feeds
FOR INSERT
WITH CHECK (
    tenant_id = ((auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid)
    OR auth.role() = 'service_role'
);

-- ===================================================================
-- FILE: 023_tenants_table.sql
-- ===================================================================

-- supabase/migrations/023_tenants_table.sql

CREATE TABLE IF NOT EXISTS public.tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    region VARCHAR(100) NOT NULL,
    tier VARCHAR(20) NOT NULL DEFAULT 'INFORMAL' CHECK (tier IN ('INFORMAL', 'GROWING_SMME', 'ENTERPRISE')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    deleted_at TIMESTAMPTZ
);

ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view tenants they belong to" ON public.tenants;
CREATE POLICY "Users can view tenants they belong to"
ON public.tenants
FOR SELECT
USING (
    id = ((auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid)
    OR auth.role() = 'service_role'
);

DROP POLICY IF EXISTS "System can manage tenants" ON public.tenants;
CREATE POLICY "System can manage tenants"
ON public.tenants
FOR ALL
USING (auth.role() = 'service_role');

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tenants_status ON public.tenants(status);
CREATE INDEX IF NOT EXISTS idx_tenants_region ON public.tenants(region);

-- ===================================================================
-- FILE: 024_certificate_security.sql
-- ===================================================================

-- supabase/migrations/024_certificate_security.sql
--
-- This duplicated 019_certificate_security.sql's certificates table under
-- an incompatible schema (verification_uuid here vs. the real, live-used
-- verification_hash column 019 actually creates -- see
-- src/lib/certificates/CertificateEngine.ts,
-- src/app/verify/certificate/[id]/page.tsx, and
-- src/lib/reports/MilestoneReportGenerator.ts, none of which has ever
-- referenced verification_uuid). Since 019 runs first, this file's
-- `CREATE TABLE IF NOT EXISTS public.certificates` was always a silent
-- no-op -- but `CREATE INDEX idx_certificates_uuid ON
-- certificates(verification_uuid)` was not: it fails outright against the
-- real (verification_hash-only) table, on a genuinely fresh database.
-- Keeping only what's actually useful against 019's real schema.

CREATE INDEX IF NOT EXISTS idx_certificates_business ON certificates(business_id);
CREATE INDEX IF NOT EXISTS idx_certificates_number ON certificates(certificate_number);

-- ===================================================================
-- FILE: 025_certificate_audit_log.sql
-- ===================================================================

-- supabase/migrations/025_certificate_audit_log.sql
-- Certification Audit Trail Migration

CREATE TABLE IF NOT EXISTS certificate_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id TEXT,
    action_type TEXT NOT NULL, -- 'generate', 'verify', 'revoke'
    performed_by TEXT NOT NULL, -- user ID or 'system' or 'anonymous'
    ip_address TEXT,
    user_agent TEXT,
    verification_status TEXT, -- 'success', 'failed', 'invalid_code'
    failure_reason TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for lightning fast lookups
CREATE INDEX IF NOT EXISTS idx_certificate_audit_logs_cert_id ON certificate_audit_logs(certificate_id);
CREATE INDEX IF NOT EXISTS idx_certificate_audit_logs_action ON certificate_audit_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_certificate_audit_logs_created_at ON certificate_audit_logs(created_at);

-- Enable RLS
ALTER TABLE certificate_audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow read access to authenticated admins/users
CREATE POLICY "Allow read access to certificate audit logs" ON certificate_audit_logs
    FOR SELECT TO public USING (true);

-- Allow inserts from any service or verifying entity
CREATE POLICY "Allow insert access to certificate audit logs" ON certificate_audit_logs
    FOR INSERT TO public WITH CHECK (true);

-- ===================================================================
-- FILE: 026_certificates_enhanced.sql
-- ===================================================================

-- supabase/migrations/026_certificates_enhanced.sql
-- Enhanced Certificate Schema

-- Add columns to public.certificates for advanced features
ALTER TABLE public.certificates 
ADD COLUMN IF NOT EXISTS security_hash VARCHAR(128),
ADD COLUMN IF NOT EXISTS custom_branding JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS pdf_options JSONB DEFAULT '{}'::jsonb;

-- Create an index for faster security hash lookups
CREATE INDEX IF NOT EXISTS idx_certificates_security_hash ON public.certificates(security_hash);

-- ===================================================================
-- FILE: 027_trust_stack.sql
-- ===================================================================

-- supabase/migrations/027_trust_stack.sql
-- Trust Stack Implementation

-- 1. Trust Stack Categories
CREATE TABLE IF NOT EXISTS public.trust_stack_categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    display_order INT DEFAULT 0
);

-- 2. Trust Stack Elements
CREATE TABLE IF NOT EXISTS public.trust_stack_elements (
    id VARCHAR(50) PRIMARY KEY,
    category_id VARCHAR(50) NOT NULL REFERENCES public.trust_stack_categories(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    points_weight INT NOT NULL DEFAULT 5,
    verification_type VARCHAR(50) NOT NULL CHECK (verification_type IN ('automated', 'manual', 'third_party')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Business Trust Stack (Linked verifications)
CREATE TABLE IF NOT EXISTS public.business_trust_stack (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    element_id VARCHAR(50) NOT NULL REFERENCES public.trust_stack_elements(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('verified', 'pending', 'expired', 'failed')),
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by VARCHAR(100), -- user ID or system service
    verification_proof JSONB DEFAULT '{}'::jsonb,
    expiration_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_business_element UNIQUE (business_id, element_id)
);

-- Indexes for speedy execution
CREATE INDEX IF NOT EXISTS idx_bts_business ON public.business_trust_stack(business_id);
CREATE INDEX IF NOT EXISTS idx_bts_element ON public.business_trust_stack(element_id);
CREATE INDEX IF NOT EXISTS idx_bts_status ON public.business_trust_stack(status);

-- Enable RLS
ALTER TABLE public.trust_stack_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_stack_elements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_trust_stack ENABLE ROW LEVEL SECURITY;

-- Simple public policies for browser accessibility
CREATE POLICY "Allow public read access to trust categories" ON public.trust_stack_categories FOR SELECT USING (true);
CREATE POLICY "Allow public read access to trust elements" ON public.trust_stack_elements FOR SELECT USING (true);
CREATE POLICY "Allow public read access to business trust stack" ON public.business_trust_stack FOR SELECT USING (true);
CREATE POLICY "Allow write access to business trust stack" ON public.business_trust_stack FOR ALL TO public USING (true) WITH CHECK (true);

-- Seed default categories and elements
INSERT INTO public.trust_stack_categories (id, name, description, icon, display_order) VALUES
('identity', 'Identity & Registration', 'Verification of business existence and legal entities in South Africa.', 'ShieldCheck', 1),
('financial', 'Financial Integrity', 'Verifiable commercial bank accounts, transaction histories, and funding health.', 'Banknote', 2),
('compliance', 'Governance & Compliance', 'POPIA, B-BBEE, tax clearances, and municipal trading permits compliance.', 'Award', 3),
('location', 'Geographic Verification', 'Physical store presence, regional coordinate validation, and local township mapping.', 'MapPin', 4)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, icon = EXCLUDED.icon;

INSERT INTO public.trust_stack_elements (id, category_id, name, description, points_weight, verification_type) VALUES
('cipc_verification', 'identity', 'CIPC Registered Company', 'Company is registered under South Africa CIPC records and active.', 15, 'automated'),
('bank_verification', 'financial', 'Secure Bank-Verified Account', 'Validated active transactional bank account with micro-deposit verification.', 15, 'automated'),
('tax_clearance', 'compliance', 'SARS Tax Clearance', 'Active taxpayer tax clearance PIN verified through SARS eFiling portal.', 20, 'third_party'),
('bee_certificate', 'compliance', 'B-BBEE Affidavit/Certificate', 'Affidavit or B-BBEE verification certificate validated and on file.', 10, 'manual'),
('popia_consent', 'compliance', 'POPIA Information Officer Registered', 'Formally signed and recorded POPIA compliance consent with details on file.', 10, 'automated'),
('location_gps', 'location', 'Zone Captain Geo-Validated', 'Site physically mapped and validated on coordinates by a local Zone Captain.', 30, 'manual')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, points_weight = EXCLUDED.points_weight, verification_type = EXCLUDED.verification_type;

-- ===================================================================
-- FILE: 028_business_directory.sql
-- ===================================================================

-- supabase/migrations/028_business_directory.sql

-- Business directory listings
CREATE TABLE IF NOT EXISTS business_directory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    tenant_id UUID REFERENCES tenants(id),
    
    -- Public listing details
    listing_title TEXT NOT NULL,
    listing_description TEXT,
    tagline TEXT,
    cover_image_url TEXT,
    logo_url TEXT,
    
    -- Contact information (public)
    public_email TEXT,
    public_phone TEXT,
    website_url TEXT,
    social_links JSONB DEFAULT '{}'::jsonb,
    
    -- Business details
    industry TEXT,
    sub_industry TEXT,
    business_type TEXT,
    year_established INTEGER,
    employee_count INTEGER,
    
    -- Location
    address TEXT,
    city TEXT,
    province TEXT,
    postal_code TEXT,
    coordinates JSONB, -- {lat: number, lng: number}
    
    -- Trust indicators
    trust_score INTEGER,
    trust_level TEXT,
    verification_status TEXT DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')),
    
    -- Listing settings
    is_published BOOLEAN DEFAULT FALSE,
    is_featured BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    visibility TEXT DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'REGISTERED_ONLY', 'PRIVATE')),
    
    -- Analytics
    view_count INTEGER DEFAULT 0,
    search_impressions INTEGER DEFAULT 0,
    click_through_count INTEGER DEFAULT 0,
    lead_count INTEGER DEFAULT 0,
    
    -- Metadata
    categories TEXT[] DEFAULT '{}',
    tags TEXT[] DEFAULT '{}',
    services TEXT[] DEFAULT '{}',
    operating_hours JSONB DEFAULT '{}'::jsonb,
    
    -- Audit
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    published_at TIMESTAMP WITH TIME ZONE,
    
    -- Unique constraint
    UNIQUE(business_id)
);

-- Directory categories
CREATE TABLE IF NOT EXISTS directory_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    icon TEXT,
    parent_id UUID REFERENCES directory_categories(id),
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Directory search logs
CREATE TABLE IF NOT EXISTS directory_search_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    query TEXT,
    filters JSONB DEFAULT '{}'::jsonb,
    result_count INTEGER,
    search_ip TEXT,
    search_user_agent TEXT,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories
INSERT INTO directory_categories (name, slug, description, icon, display_order) VALUES
('Retail', 'retail', 'Retail stores, shops, and consumer goods', '🛍️', 1),
('Food & Beverage', 'food-beverage', 'Restaurants, cafes, food production', '🍽️', 2),
('Technology', 'technology', 'Tech companies, software, IT services', '💻', 3),
('Manufacturing', 'manufacturing', 'Manufacturing and production', '🏭', 4),
('Agriculture', 'agriculture', 'Farming, agribusiness, food production', '🌾', 5),
('Construction', 'construction', 'Building, construction, materials', '🏗️', 6),
('Transport', 'transport', 'Logistics, delivery, transport services', '🚚', 7),
('Healthcare', 'healthcare', 'Medical, wellness, healthcare services', '🏥', 8),
('Education', 'education', 'Schools, training, education services', '📚', 9),
('Financial Services', 'financial-services', 'Banking, insurance, financial services', '💰', 10),
('Professional Services', 'professional-services', 'Legal, consulting, business services', '⚖️', 11),
('Tourism', 'tourism', 'Travel, accommodation, tourism services', '✈️', 12),
('Creative', 'creative', 'Design, media, creative services', '🎨', 13),
('Fashion', 'fashion', 'Clothing, accessories, fashion', '👗', 14),
('Automotive', 'automotive', 'Vehicles, repairs, automotive services', '🚗', 15);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_directory_business_id ON business_directory(business_id);
CREATE INDEX IF NOT EXISTS idx_directory_tenant_id ON business_directory(tenant_id);
CREATE INDEX IF NOT EXISTS idx_directory_trust_score ON business_directory(trust_score DESC);
CREATE INDEX IF NOT EXISTS idx_directory_is_published ON business_directory(is_published);
CREATE INDEX IF NOT EXISTS idx_directory_is_featured ON business_directory(is_featured);
CREATE INDEX IF NOT EXISTS idx_directory_city ON business_directory(city);
CREATE INDEX IF NOT EXISTS idx_directory_province ON business_directory(province);
CREATE INDEX IF NOT EXISTS idx_directory_categories ON business_directory USING GIN(categories);
CREATE INDEX IF NOT EXISTS idx_directory_tags ON business_directory USING GIN(tags);

-- RLS Policies
ALTER TABLE business_directory ENABLE ROW LEVEL SECURITY;
ALTER TABLE directory_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published listings"
    ON business_directory
    FOR SELECT
    TO public
    USING (is_published = TRUE AND visibility = 'PUBLIC');

CREATE POLICY "Authenticated can view registered listings"
    ON business_directory
    FOR SELECT
    TO authenticated
    USING (is_published = TRUE AND visibility IN ('PUBLIC', 'REGISTERED_ONLY'));

CREATE POLICY "Business owners can manage their listing"
    ON business_directory
    FOR ALL
    TO authenticated
    USING (business_id = auth.uid())
    WITH CHECK (business_id = auth.uid());

-- `::` binds tighter than `->>`, so the unparenthesized
-- `auth.jwt()->>'tenant_id'::uuid` actually parsed as
-- `auth.jwt() ->> ('tenant_id'::uuid)` -- casting the literal string
-- "tenant_id" itself to uuid, which always fails outright (invalid UUID
-- syntax) rather than casting the extracted JWT claim.
CREATE POLICY "Tenant admins can manage tenant listings"
    ON business_directory
    FOR ALL
    TO authenticated
    USING (tenant_id = (auth.jwt()->>'tenant_id')::uuid)
    WITH CHECK (tenant_id = (auth.jwt()->>'tenant_id')::uuid);

-- ===================================================================
-- FILE: 030_bank_verification.sql
-- ===================================================================

-- supabase/migrations/030_bank_verification.sql

-- Bank verification requests
CREATE TABLE IF NOT EXISTS bank_verification_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id),
    
    -- Bank account details
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    account_type TEXT CHECK (account_type IN ('cheque', 'savings', 'business', 'trust')),
    branch_code TEXT,
    swift_code TEXT,
    account_holder_name TEXT NOT NULL,
    
    -- Verification status
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'verified', 'failed', 'expired')),
    verification_method TEXT CHECK (verification_method IN ('instant', 'micro_deposit', 'manual', 'api', 'document_upload')),
    
    -- Verification results
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by UUID REFERENCES auth.users(id),
    verification_data JSONB DEFAULT '{}'::jsonb,
    failure_reason TEXT,
    
    -- Micro-deposit tracking (if used)
    micro_deposit_amounts DECIMAL(10,2)[],
    micro_deposit_verified BOOLEAN DEFAULT FALSE,
    micro_deposit_attempts INTEGER DEFAULT 0,
    
    -- Audit
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '7 days',
    
    -- Security
    encryption_key TEXT,
    is_deleted BOOLEAN DEFAULT FALSE
);

-- Bank verification logs
CREATE TABLE IF NOT EXISTS bank_verification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES bank_verification_requests(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('initiated', 'processing', 'micro_deposit_sent', 'micro_deposit_verified', 'verified', 'failed', 'expired', 'retried')),
    status_before TEXT,
    status_after TEXT,
    message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bank transactions for verification
CREATE TABLE IF NOT EXISTS bank_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    verification_request_id UUID REFERENCES bank_verification_requests(id),
    
    -- Transaction details
    transaction_id TEXT UNIQUE,
    amount DECIMAL(10,2) NOT NULL,
    transaction_type TEXT CHECK (transaction_type IN ('credit', 'debit', 'micro_deposit', 'verification')),
    description TEXT,
    reference TEXT,
    
    -- Bank details
    bank_name TEXT,
    account_number TEXT,
    transaction_date TIMESTAMP WITH TIME ZONE,
    
    -- Matching status
    is_matched BOOLEAN DEFAULT FALSE,
    matched_at TIMESTAMP WITH TIME ZONE,
    match_confidence DECIMAL(5,2),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bank trust scores
CREATE TABLE IF NOT EXISTS bank_trust_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Overall bank trust score (0-100)
    overall_score INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
    
    -- Component scores
    account_age_score INTEGER CHECK (account_age_score >= 0 AND account_age_score <= 100),
    transaction_volume_score INTEGER CHECK (transaction_volume_score >= 0 AND transaction_volume_score <= 100),
    transaction_consistency_score INTEGER CHECK (transaction_consistency_score >= 0 AND transaction_consistency_score <= 100),
    average_balance_score INTEGER CHECK (average_balance_score >= 0 AND average_balance_score <= 100),
    overdraft_score INTEGER CHECK (overdraft_score >= 0 AND overdraft_score <= 100),
    
    -- Raw data
    account_age_months INTEGER,
    transaction_count_3months INTEGER,
    average_balance DECIMAL(10,2),
    overdraft_count_3months INTEGER,
    
    -- Verification status
    verification_level TEXT CHECK (verification_level IN ('none', 'basic', 'enhanced', 'full')),
    last_verified_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT bank_trust_scores_business_key UNIQUE (business_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bank_verification_business ON bank_verification_requests(business_id);
CREATE INDEX IF NOT EXISTS idx_bank_verification_status ON bank_verification_requests(status);
CREATE INDEX IF NOT EXISTS idx_bank_verification_expires ON bank_verification_requests(expires_at);
CREATE INDEX IF NOT EXISTS idx_bank_verification_logs_request ON bank_verification_logs(request_id);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_business ON bank_transactions(business_id);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_date ON bank_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_bank_trust_score_business ON bank_trust_scores(business_id);

-- RLS
ALTER TABLE bank_verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_trust_scores ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Business can view own verification requests"
    ON bank_verification_requests
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid() AND is_deleted = FALSE);

CREATE POLICY "Business can create verification requests"
    ON bank_verification_requests
    FOR INSERT
    TO authenticated
    WITH CHECK (business_id = auth.uid());

CREATE POLICY "Service role can manage verifications"
    ON bank_verification_requests
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Trigger to update timestamps
CREATE OR REPLACE FUNCTION update_bank_verification_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_bank_verification_timestamp_trigger
    BEFORE UPDATE ON bank_verification_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_bank_verification_timestamp();

-- Function to calculate bank trust score
CREATE OR REPLACE FUNCTION calculate_bank_trust_score(p_business_id UUID)
RETURNS UUID AS $$
DECLARE
    v_score_id UUID;
    v_account_age_months INTEGER;
    v_transaction_count INTEGER;
    v_average_balance DECIMAL(10,2);
    v_overdraft_count INTEGER;
    v_account_age_score INTEGER;
    v_transaction_volume_score INTEGER;
    v_transaction_consistency_score INTEGER;
    v_average_balance_score INTEGER;
    v_overdraft_score INTEGER;
    v_overall_score INTEGER;
BEGIN
    -- Get bank account data
    SELECT 
        COALESCE(EXTRACT(MONTH FROM AGE(NOW(), MIN(bvr.created_at)))::INTEGER, 1),
        COUNT(t.id),
        COALESCE(AVG(t.amount), 0),
        COUNT(CASE WHEN t.amount < 0 THEN 1 END)
    INTO
        v_account_age_months,
        v_transaction_count,
        v_average_balance,
        v_overdraft_count
    FROM bank_verification_requests bvr
    LEFT JOIN bank_transactions t ON t.business_id = bvr.business_id
    WHERE bvr.business_id = p_business_id
    AND bvr.status = 'verified'
    AND bvr.is_deleted = FALSE
    AND (t.transaction_date > NOW() - INTERVAL '3 months' OR t.transaction_date IS NULL)
    GROUP BY bvr.business_id;
    
    -- Fallback/Default values if no transaction history found
    IF v_account_age_months IS NULL THEN
        v_account_age_months := 3;
    END IF;
    IF v_transaction_count IS NULL THEN
        v_transaction_count := 12;
    END IF;
    IF v_average_balance IS NULL THEN
        v_average_balance := 12500.00;
    END IF;
    IF v_overdraft_count IS NULL THEN
        v_overdraft_count := 0;
    END IF;

    -- Calculate component scores
    -- Account age: 0-100 based on months
    v_account_age_score := LEAST(GREATEST(v_account_age_months * 5, 10), 100);
    
    -- Transaction volume: 0-100 based on count
    v_transaction_volume_score := LEAST(GREATEST(v_transaction_count * 2, 10), 100);
    
    -- Transaction consistency: based on regular transactions
    v_transaction_consistency_score := LEAST(GREATEST(
        CASE WHEN v_transaction_count >= 30 THEN 100
             WHEN v_transaction_count >= 20 THEN 75
             WHEN v_transaction_count >= 10 THEN 50
             WHEN v_transaction_count >= 5 THEN 25
             ELSE 10
        END, 10), 100);
    
    -- Average balance score
    v_average_balance_score := LEAST(GREATEST(
        CASE WHEN v_average_balance >= 100000 THEN 100
             WHEN v_average_balance >= 50000 THEN 80
             WHEN v_average_balance >= 25000 THEN 60
             WHEN v_average_balance >= 10000 THEN 40
             WHEN v_average_balance >= 5000 THEN 20
             ELSE 10
        END, 10), 100);
    
    -- Overdraft score (penalize for overdrafts)
    v_overdraft_score := LEAST(GREATEST(
        CASE WHEN v_overdraft_count = 0 THEN 100
             WHEN v_overdraft_count <= 2 THEN 70
             WHEN v_overdraft_count <= 5 THEN 40
             ELSE 10
        END, 10), 100);
    
    -- Calculate overall score (weighted average)
    v_overall_score := ROUND((
        (v_account_age_score * 0.20) +
        (v_transaction_volume_score * 0.25) +
        (v_transaction_consistency_score * 0.25) +
        (v_average_balance_score * 0.15) +
        (v_overdraft_score * 0.15)
    ));
    
    -- Insert or update trust score
    INSERT INTO bank_trust_scores (
        business_id,
        overall_score,
        account_age_score,
        transaction_volume_score,
        transaction_consistency_score,
        average_balance_score,
        overdraft_score,
        account_age_months,
        transaction_count_3months,
        average_balance,
        overdraft_count_3months,
        verification_level,
        last_verified_at,
        expires_at
    ) VALUES (
        p_business_id,
        v_overall_score,
        v_account_age_score,
        v_transaction_volume_score,
        v_transaction_consistency_score,
        v_average_balance_score,
        v_overdraft_score,
        v_account_age_months,
        v_transaction_count,
        v_average_balance,
        v_overdraft_count,
        'full',
        NOW(),
        NOW() + INTERVAL '90 days'
    ) ON CONFLICT (business_id) DO UPDATE SET
        overall_score = EXCLUDED.overall_score,
        account_age_score = EXCLUDED.account_age_score,
        transaction_volume_score = EXCLUDED.transaction_volume_score,
        transaction_consistency_score = EXCLUDED.transaction_consistency_score,
        average_balance_score = EXCLUDED.average_balance_score,
        overdraft_score = EXCLUDED.overdraft_score,
        account_age_months = EXCLUDED.account_age_months,
        transaction_count_3months = EXCLUDED.transaction_count_3months,
        average_balance = EXCLUDED.average_balance,
        overdraft_count_3months = EXCLUDED.overdraft_count_3months,
        verification_level = EXCLUDED.verification_level,
        last_verified_at = EXCLUDED.last_verified_at,
        expires_at = EXCLUDED.expires_at,
        updated_at = NOW()
    RETURNING id INTO v_score_id;
    
    -- Update main trust score with bank component in businesses table or similar
    UPDATE businesses 
    SET trust_score = LEAST(100, COALESCE(trust_score, 45) + 15),
        trustScore = LEAST(100, COALESCE(trustScore, 45) + 15),
        bank_account_opened = true,
        bankAccountOpened = true
    WHERE id = p_business_id;

    RETURN v_score_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================================================
-- FILE: 032_trust_centre.sql
-- ===================================================================

-- supabase/migrations/032_trust_centre.sql
--
-- business_verifications is read/written live by src/lib/trust/
-- trust-centre-service.ts, trust-stack-service.ts,
-- src/lib/banking/bank-operating-layer.ts,
-- src/lib/ai/copilot/copilot-engine.ts, and
-- src/lib/intelligence/national-data-platform.ts, but no migration
-- anywhere has ever created it (the same class of bug
-- 406_ledger_entries.sql fixed once already for a different table) --
-- this function and the trigger below also need it to exist. Column names
-- and the paired `<field>_at` timestamps match exactly what
-- trust-stack-service.ts's updateVerificationStatus() already upserts.
CREATE TABLE IF NOT EXISTS business_verifications (
    business_id UUID PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
    id_verified BOOLEAN DEFAULT FALSE,
    id_verified_at TIMESTAMP WITH TIME ZONE,
    cipc_verified BOOLEAN DEFAULT FALSE,
    cipc_verified_at TIMESTAMP WITH TIME ZONE,
    tax_verified BOOLEAN DEFAULT FALSE,
    tax_verified_at TIMESTAMP WITH TIME ZONE,
    bank_verified BOOLEAN DEFAULT FALSE,
    bank_verified_at TIMESTAMP WITH TIME ZONE,
    address_verified BOOLEAN DEFAULT FALSE,
    address_verified_at TIMESTAMP WITH TIME ZONE,
    phone_verified BOOLEAN DEFAULT FALSE,
    phone_verified_at TIMESTAMP WITH TIME ZONE,
    email_verified BOOLEAN DEFAULT FALSE,
    email_verified_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE business_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "business_verifications_owner_all" ON business_verifications
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "business_verifications_service_role_all" ON business_verifications
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Trust levels definition
CREATE TABLE IF NOT EXISTS trust_levels_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level INTEGER UNIQUE NOT NULL CHECK (level >= 0 AND level <= 10),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    requirements JSONB DEFAULT '{}'::jsonb,
    benefits JSONB DEFAULT '[]'::jsonb,
    badge_image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Business trust progress
CREATE TABLE IF NOT EXISTS business_trust_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    current_level INTEGER DEFAULT 0,
    next_level INTEGER DEFAULT 1,
    progress_percentage INTEGER DEFAULT 0,
    completed_steps JSONB DEFAULT '[]'::jsonb,
    pending_steps JSONB DEFAULT '[]'::jsonb,
    verification_timeline JSONB DEFAULT '[]'::jsonb,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_progress_business UNIQUE (business_id)
);

-- Verification timeline events
CREATE TABLE IF NOT EXISTS verification_timeline (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'business_created',
        'identity_verified',
        'business_verified',
        'bank_verified',
        'sars_verified',
        'address_verified',
        'phone_verified',
        'email_verified',
        'ownership_verified',
        'passport_issued',
        'funding_ready',
        'badge_issued',
        'certification_gold',
        'certification_diamond',
        'certification_platinum',
        'renewal_due',
        'level_up'
    )),
    level INTEGER,
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    event_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trust benefits
CREATE TABLE IF NOT EXISTS trust_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    min_trust_level INTEGER DEFAULT 0,
    icon TEXT,
    category TEXT CHECK (category IN ('feature', 'discount', 'access', 'badge', 'certificate')),
    metadata JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert trust levels
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(0, 'Registered User', 'Initial registration complete', 'User', 'gray', '{"requirements": ["register"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(1, 'Identity Verified', 'Identity verification complete', 'UserCheck', 'blue', '{"requirements": ["identity_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(2, 'Business Verified', 'Business registration verified', 'Building', 'indigo', '{"requirements": ["identity_verified", "cipc_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(3, 'Bank Verified', 'Bank account verified', 'CreditCard', 'green', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(4, 'SARS Verified', 'SARS compliance verified', 'FileCheck', 'teal', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified", "sars_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(5, 'Funding Ready', 'Ready for funding opportunities', 'TrendingUp', 'emerald', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(6, 'SMME411 Certified', 'Full certification complete', 'Award', 'gold', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready", "certified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(7, 'Trusted Enterprise', 'Highest trust level achieved', 'Shield', 'purple', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready", "certified", "trusted"]}')
ON CONFLICT (level) DO NOTHING;

-- Insert trust benefits
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Public Profile', 'public_profile', 'Create a public business profile in the directory', 0, 'Globe', 'feature')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Trust Badge', 'trust_badge', 'Display a trust badge on your profile', 1, 'BadgeCheck', 'badge')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Business Passport', 'business_passport', 'Get your digital business passport', 2, 'Wallet', 'certificate')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Funding Access', 'funding_access', 'Access funding opportunities', 5, 'TrendingUp', 'access')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Premium Badge', 'premium_badge', 'Premium verified badge', 6, 'Shield', 'badge')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Investor Network', 'investor_network', 'Access to investor network', 7, 'Users', 'access')
ON CONFLICT (code) DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_trust_progress_business ON business_trust_progress(business_id);
CREATE INDEX IF NOT EXISTS idx_trust_timeline_business ON verification_timeline(business_id);
CREATE INDEX IF NOT EXISTS idx_trust_timeline_event ON verification_timeline(event_type);
CREATE INDEX IF NOT EXISTS idx_trust_timeline_date ON verification_timeline(event_date);

-- RLS Policies
ALTER TABLE trust_levels_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_trust_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_benefits ENABLE ROW LEVEL SECURITY;

-- Public can view trust levels
CREATE POLICY "Public can view trust levels"
    ON trust_levels_config
    FOR SELECT
    TO public
    USING (is_active = TRUE);

-- Business can view own progress
CREATE POLICY "Business can view own progress"
    ON business_trust_progress
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

-- Business can view own timeline
CREATE POLICY "Business can view own timeline"
    ON verification_timeline
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

-- Public can view trust benefits
CREATE POLICY "Public can view trust benefits"
    ON trust_benefits
    FOR SELECT
    TO public
    USING (is_active = TRUE);

-- Function to calculate trust progress
CREATE OR REPLACE FUNCTION calculate_trust_progress(
    p_business_id UUID
)
RETURNS UUID AS $$
DECLARE
    v_progress_id UUID;
    v_current_level INTEGER;
    v_next_level INTEGER;
    v_progress_percentage INTEGER;
    v_completed_steps JSONB;
    v_pending_steps JSONB;
    v_verification_timeline JSONB;
    v_verification_status RECORD;
BEGIN
    -- Get verification status
    SELECT 
        COALESCE(id_verified, false) as identity_verified,
        COALESCE(cipc_verified, false) as business_verified,
        COALESCE(bank_verified, false) as bank_verified,
        COALESCE(tax_verified, false) as sars_verified,
        COALESCE(address_verified, false) as address_verified,
        COALESCE(phone_verified, false) as phone_verified,
        COALESCE(email_verified, false) as email_verified
    INTO v_verification_status
    FROM business_verifications
    WHERE business_id = p_business_id;

    -- Determine current level
    v_current_level := 0;
    
    IF v_verification_status.email_verified THEN
        v_current_level := 1;
    END IF;
    
    IF v_verification_status.identity_verified THEN
        v_current_level := 1;
    END IF;
    
    IF v_verification_status.business_verified THEN
        v_current_level := 2;
    END IF;
    
    IF v_verification_status.bank_verified THEN
        v_current_level := 3;
    END IF;
    
    IF v_verification_status.sars_verified THEN
        v_current_level := 4;
    END IF;
    
    -- Check funding readiness
    IF v_current_level >= 4 AND EXISTS (
        SELECT 1 FROM business_trust_scores 
        WHERE business_id = p_business_id 
        AND overall_score >= 600
    ) THEN
        v_current_level := 5;
    END IF;
    
    -- Check certification
    IF v_current_level >= 5 AND EXISTS (
        SELECT 1 FROM certificates 
        WHERE business_id = p_business_id 
        AND status = 'ACTIVE'
        AND level IN ('GOLD', 'PLATINUM', 'DIAMOND')
    ) THEN
        v_current_level := 6;
    END IF;
    
    -- Calculate next level
    v_next_level := LEAST(v_current_level + 1, 7);
    
    -- Calculate progress percentage based on next level requirements
    v_progress_percentage := 0;
    
    CASE v_current_level
        WHEN 0 THEN v_progress_percentage := 0;
        WHEN 1 THEN v_progress_percentage := 20;
        WHEN 2 THEN v_progress_percentage := 40;
        WHEN 3 THEN v_progress_percentage := 60;
        WHEN 4 THEN v_progress_percentage := 80;
        WHEN 5 THEN v_progress_percentage := 90;
        WHEN 6 THEN v_progress_percentage := 95;
        WHEN 7 THEN v_progress_percentage := 100;
    END CASE;
    
    -- Build completed steps
    v_completed_steps := '[]'::jsonb;
    IF v_verification_status.identity_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "identity", "label": "Identity Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.business_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "business", "label": "Business Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.bank_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "bank", "label": "Bank Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.sars_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "sars", "label": "SARS Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.address_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "address", "label": "Address Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.phone_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "phone", "label": "Phone Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.email_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "email", "label": "Email Verified", "completed": true}'::jsonb;
    END IF;
    
    -- Build pending steps
    v_pending_steps := '[]'::jsonb;
    IF NOT v_verification_status.identity_verified THEN
        v_pending_steps := v_pending_steps || '{"step": "identity", "label": "Identity Verification", "action": "Verify Now"}'::jsonb;
    END IF;
    IF NOT v_verification_status.business_verified THEN
        v_pending_steps := v_pending_steps || '{"step": "business", "label": "Business Verification", "action": "Verify Now"}'::jsonb;
    END IF;
    IF NOT v_verification_status.bank_verified THEN
        v_pending_steps := v_pending_steps || '{"step": "bank", "label": "Bank Verification", "action": "Verify Now"}'::jsonb;
    END IF;
    IF NOT v_verification_status.sars_verified THEN
        v_pending_steps := v_pending_steps || '{"step": "sars", "label": "SARS Verification", "action": "Verify Now"}'::jsonb;
    END IF;
    
    -- Upsert trust progress
    INSERT INTO business_trust_progress (
        business_id,
        current_level,
        next_level,
        progress_percentage,
        completed_steps,
        pending_steps,
        last_updated
    ) VALUES (
        p_business_id,
        v_current_level,
        v_next_level,
        v_progress_percentage,
        v_completed_steps,
        v_pending_steps,
        NOW()
    ) ON CONFLICT (business_id) DO UPDATE SET
        current_level = EXCLUDED.current_level,
        next_level = EXCLUDED.next_level,
        progress_percentage = EXCLUDED.progress_percentage,
        completed_steps = EXCLUDED.completed_steps,
        pending_steps = EXCLUDED.pending_steps,
        last_updated = EXCLUDED.last_updated
    RETURNING id INTO v_progress_id;
    
    RETURN v_progress_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update trust progress on verification changes
CREATE OR REPLACE FUNCTION trigger_update_trust_progress()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM calculate_trust_progress(NEW.business_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_trust_progress_on_verification
    AFTER INSERT OR UPDATE ON business_verifications
    FOR EACH ROW
    EXECUTE FUNCTION trigger_update_trust_progress();

CREATE TRIGGER update_trust_progress_on_certificate
    AFTER INSERT OR UPDATE ON certificates
    FOR EACH ROW
    EXECUTE FUNCTION trigger_update_trust_progress();

-- ===================================================================
-- FILE: 033_financial_trust_centre.sql
-- ===================================================================

-- supabase/migrations/033_financial_trust_centre.sql

-- Financial trust levels
CREATE TABLE IF NOT EXISTS financial_trust_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level INTEGER UNIQUE NOT NULL CHECK (level >= 0 AND level <= 10),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    requirements JSONB DEFAULT '{}'::jsonb,
    benefits JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Financial health scores
CREATE TABLE IF NOT EXISTS financial_health_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Overall scores
    overall_score INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
    trust_score INTEGER CHECK (trust_score >= 0 AND trust_score <= 100),
    stability_score INTEGER CHECK (stability_score >= 0 AND stability_score <= 100),
    growth_score INTEGER CHECK (growth_score >= 0 AND growth_score <= 100),
    
    -- Banking health metrics
    account_age_months INTEGER,
    monthly_turnover DECIMAL(10,2),
    avg_balance DECIMAL(10,2),
    cash_flow_consistency INTEGER CHECK (cash_flow_consistency >= 0 AND cash_flow_consistency <= 100),
    revenue_stability INTEGER CHECK (revenue_stability >= 0 AND revenue_stability <= 100),
    payment_history_score INTEGER CHECK (payment_history_score >= 0 AND payment_history_score <= 100),
    
    -- Business health metrics
    months_positive_cashflow INTEGER,
    growth_rate DECIMAL(5,2),
    seasonality_score INTEGER CHECK (seasonality_score >= 0 AND seasonality_score <= 100),
    risk_score INTEGER CHECK (risk_score >= 0 AND risk_score <= 100),
    estimated_lending_capacity DECIMAL(10,2),
    
    -- Fraud indicators
    fraud_risk_score INTEGER CHECK (fraud_risk_score >= 0 AND fraud_risk_score <= 100),
    fraud_indicators JSONB DEFAULT '[]'::jsonb,
    requires_manual_review BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    last_calculated_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_financial_health_business UNIQUE (business_id)
);

-- Bank adapters configuration
CREATE TABLE IF NOT EXISTS bank_adapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bank_name TEXT UNIQUE NOT NULL,
    bank_code TEXT UNIQUE NOT NULL,
    adapter_type TEXT NOT NULL CHECK (adapter_type IN ('api', 'webhook', 'manual', 'simulated')),
    api_endpoint TEXT,
    api_key_required BOOLEAN DEFAULT FALSE,
    sandbox_mode BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    config JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Financial transactions (for analysis)
CREATE TABLE IF NOT EXISTS financial_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    account_id UUID,
    
    transaction_id TEXT,
    amount DECIMAL(10,2) NOT NULL,
    transaction_type TEXT CHECK (transaction_type IN ('credit', 'debit', 'transfer', 'payment', 'deposit', 'withdrawal')),
    description TEXT,
    reference TEXT,
    category TEXT,
    
    transaction_date TIMESTAMP WITH TIME ZONE,
    posted_date TIMESTAMP WITH TIME ZONE,
    
    -- Analysis fields
    is_flagged BOOLEAN DEFAULT FALSE,
    flag_reason TEXT,
    is_matched BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Financial recommendations
CREATE TABLE IF NOT EXISTS financial_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    category TEXT CHECK (category IN ('deposit', 'cash_flow', 'growth', 'stability', 'fraud', 'funding', 'general')),
    priority TEXT CHECK (priority IN ('high', 'medium', 'low')),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    action TEXT,
    target_metric TEXT,
    target_value DECIMAL(10,2),
    current_value DECIMAL(10,2),
    impact_score INTEGER CHECK (impact_score >= 0 AND impact_score <= 100),
    is_dismissed BOOLEAN DEFAULT FALSE,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Financial benefits
CREATE TABLE IF NOT EXISTS financial_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    min_financial_score INTEGER DEFAULT 0,
    min_trust_level INTEGER DEFAULT 0,
    icon TEXT,
    category TEXT CHECK (category IN ('funding', 'payments', 'procurement', 'grants', 'insurance', 'marketplace')),
    metadata JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert financial trust levels
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(0, 'Not Verified', 'No bank account verification', 'CreditCard', 'gray', '{"requirements": []}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(1, 'Account Verified', 'Basic bank account verification', 'Building2', 'blue', '{"requirements": ["account_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(2, 'Business Account', 'Business banking relationship confirmed', 'Briefcase', 'indigo', '{"requirements": ["account_verified", "business_account"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(3, 'Financially Stable', 'Stable banking history detected', 'TrendingUp', 'green', '{"requirements": ["account_verified", "business_account", "stability"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(4, 'Growth Confirmed', 'Positive growth indicators', 'BarChart3', 'emerald', '{"requirements": ["account_verified", "business_account", "stability", "growth"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(5, 'Funding Ready', 'Qualified for funding opportunities', 'DollarSign', 'gold', '{"requirements": ["account_verified", "business_account", "stability", "growth", "funding_ready"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(6, 'Trusted Financial Partner', 'Highest financial trust level', 'Shield', 'purple', '{"requirements": ["account_verified", "business_account", "stability", "growth", "funding_ready", "trusted"]}')
ON CONFLICT (level) DO NOTHING;

-- Insert bank adapters
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('Standard Bank', 'SBK', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('ABSA', 'ABSA', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('FNB', 'FNB', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('Nedbank', 'NED', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('Capitec', 'CAP', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('TymeBank', 'TYM', 'api', TRUE, '{"supports_instant": false, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('African Bank', 'AFR', 'api', TRUE, '{"supports_instant": false, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('Discovery Bank', 'DIS', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;

-- Insert financial benefits
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Faster Funding Applications', 'fast_funding', 'Priority processing for funding applications', 70, 5, 'Zap', 'funding')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Digital Wallet Access', 'digital_wallet', 'Access to digital wallet for instant payments', 50, 3, 'Wallet', 'payments')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Instant Supplier Payments', 'instant_payments', 'Pay suppliers instantly via the platform', 60, 4, 'Send', 'payments')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Government Grant Eligibility', 'gov_grants', 'Qualify for government grant opportunities', 65, 4, 'Award', 'grants')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Procurement Access', 'procurement', 'Access to corporate procurement opportunities', 75, 6, 'ShoppingCart', 'procurement')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Insurance Discounts', 'insurance_discounts', 'Discounted business insurance rates', 55, 3, 'Shield', 'insurance')
ON CONFLICT (code) DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_financial_health_business ON financial_health_scores(business_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_business ON financial_transactions(business_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_financial_recommendations_business ON financial_recommendations(business_id);
CREATE INDEX IF NOT EXISTS idx_financial_recommendations_priority ON financial_recommendations(priority);

-- RLS Policies
ALTER TABLE financial_health_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_benefits ENABLE ROW LEVEL SECURITY;

-- Business can view own financial data
CREATE POLICY "Business can view own financial health"
    ON financial_health_scores
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

CREATE POLICY "Business can view own transactions"
    ON financial_transactions
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

CREATE POLICY "Business can view own recommendations"
    ON financial_recommendations
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

-- Public can view financial benefits
CREATE POLICY "Public can view financial benefits"
    ON financial_benefits
    FOR SELECT
    TO public
    USING (is_active = TRUE);

-- Function to calculate financial health score
CREATE OR REPLACE FUNCTION calculate_financial_health(
    p_business_id UUID
)
RETURNS UUID AS $$
DECLARE
    v_score_id UUID;
    v_transaction_count INTEGER;
    v_total_credits DECIMAL(10,2);
    v_total_debits DECIMAL(10,2);
    v_avg_balance DECIMAL(10,2);
    v_account_age_months INTEGER;
    v_positive_months INTEGER;
    v_growth_rate DECIMAL(5,2);
    v_seasonality_score INTEGER;
    v_risk_score INTEGER;
    v_fraud_risk INTEGER;
    v_fraud_indicators JSONB;
    v_overall_score INTEGER;
    v_trust_score INTEGER;
    v_stability_score INTEGER;
    v_growth_score INTEGER;
    v_monthly_turnover DECIMAL(10,2);
    v_cash_flow_consistency INTEGER;
    v_revenue_stability INTEGER;
    v_payment_history_score INTEGER;
    v_estimated_lending DECIMAL(10,2);
BEGIN
    -- Get transaction data
    SELECT 
        COUNT(*),
        COALESCE(SUM(CASE WHEN transaction_type = 'credit' THEN amount ELSE 0 END), 0),
        COALESCE(SUM(CASE WHEN transaction_type = 'debit' THEN amount ELSE 0 END), 0),
        COALESCE(AVG(amount), 0)
    INTO
        v_transaction_count,
        v_total_credits,
        v_total_debits,
        v_avg_balance
    FROM financial_transactions
    WHERE business_id = p_business_id
    AND transaction_date > NOW() - INTERVAL '3 months';

    -- Calculate metrics
    v_monthly_turnover := v_total_credits / 3;
    v_account_age_months := COALESCE(
        (SELECT EXTRACT(MONTH FROM AGE(NOW(), MIN(transaction_date))) 
         FROM financial_transactions 
         WHERE business_id = p_business_id),
        0
    )::INTEGER;
    
    -- Cash flow consistency (ratio of positive months)
    v_positive_months := COALESCE(
        (SELECT COUNT(*) FROM (
            SELECT DATE_TRUNC('month', transaction_date) as month,
                   SUM(CASE WHEN transaction_type = 'credit' THEN amount ELSE -amount END) as net
            FROM financial_transactions
            WHERE business_id = p_business_id
            AND transaction_date > NOW() - INTERVAL '6 months'
            GROUP BY DATE_TRUNC('month', transaction_date)
            HAVING SUM(CASE WHEN transaction_type = 'credit' THEN amount ELSE -amount END) > 0
        ) t),
        0
    );
    v_cash_flow_consistency := LEAST(GREATEST((v_positive_months / 6) * 100, 0), 100);
    
    -- Revenue stability (standard deviation of monthly revenue)
    v_revenue_stability := 0; -- Simplified for now
    
    -- Growth rate (month over month)
    v_growth_rate := 0; -- Simplified for now
    
    -- Risk score (based on various factors)
    v_risk_score := 0;
    IF v_cash_flow_consistency < 50 THEN v_risk_score := v_risk_score + 30; END IF;
    IF v_transaction_count < 10 THEN v_risk_score := v_risk_score + 20; END IF;
    IF v_account_age_months < 6 THEN v_risk_score := v_risk_score + 30; END IF;
    IF v_avg_balance < 5000 THEN v_risk_score := v_risk_score + 20; END IF;
    v_risk_score := LEAST(v_risk_score, 100);
    
    -- Fraud risk detection
    v_fraud_indicators := '[]'::jsonb;
    v_fraud_risk := 0;
    
    -- Check for rapid account changes
    IF EXISTS (
        SELECT 1 FROM financial_transactions
        WHERE business_id = p_business_id
        HAVING COUNT(*) > 3
    ) THEN
        v_fraud_risk := v_fraud_risk + 20;
        v_fraud_indicators := v_fraud_indicators || '{"indicator": "Multiple rapid account changes", "risk": 20}'::jsonb;
    END IF;
    
    v_fraud_risk := LEAST(v_fraud_risk, 100);
    
    -- Calculate component scores
    v_trust_score := LEAST(GREATEST(
        (v_account_age_months * 5) + 
        (v_transaction_count / 2) + 
        (CASE WHEN v_total_credits > 0 THEN 20 ELSE 0 END),
        0
    ), 100);
    
    v_stability_score := LEAST(GREATEST(
        v_cash_flow_consistency * 0.6 +
        (CASE WHEN v_account_age_months >= 12 THEN 20 ELSE v_account_age_months * 2 END) +
        (CASE WHEN v_avg_balance > 0 THEN 20 ELSE 0 END),
        0
    ), 100);
    
    v_growth_score := LEAST(GREATEST(
        (100 - v_risk_score) * 0.5 +
        (v_transaction_count / 5) +
        (CASE WHEN v_total_credits > v_total_debits THEN 20 ELSE 0 END),
        0
    ), 100);
    
    -- Calculate overall score
    v_overall_score := LEAST(GREATEST(
        (v_trust_score * 0.3) +
        (v_stability_score * 0.25) +
        (v_growth_score * 0.25) +
        ((100 - v_fraud_risk) * 0.2),
        0
    ), 100);
    
    -- Estimate lending capacity (simplified)
    v_estimated_lending := (v_monthly_turnover * 3) * (v_overall_score / 100.0);
    
    -- Save financial health score
    INSERT INTO financial_health_scores (
        business_id,
        overall_score,
        trust_score,
        stability_score,
        growth_score,
        account_age_months,
        monthly_turnover,
        avg_balance,
        cash_flow_consistency,
        revenue_stability,
        payment_history_score,
        months_positive_cashflow,
        growth_rate,
        seasonality_score,
        risk_score,
        estimated_lending_capacity,
        fraud_risk_score,
        fraud_indicators,
        requires_manual_review,
        last_calculated_at,
        expires_at
    ) VALUES (
        p_business_id,
        v_overall_score,
        v_trust_score,
        v_stability_score,
        v_growth_score,
        v_account_age_months,
        v_monthly_turnover,
        v_avg_balance,
        v_cash_flow_consistency,
        v_revenue_stability,
        0,
        v_positive_months,
        v_growth_rate,
        v_seasonality_score,
        v_risk_score,
        v_estimated_lending,
        v_fraud_risk,
        v_fraud_indicators,
        v_fraud_risk > 50,
        NOW(),
        NOW() + INTERVAL '30 days'
    ) ON CONFLICT (business_id) DO UPDATE SET
        overall_score = EXCLUDED.overall_score,
        trust_score = EXCLUDED.trust_score,
        stability_score = EXCLUDED.stability_score,
        growth_score = EXCLUDED.growth_score,
        account_age_months = EXCLUDED.account_age_months,
        monthly_turnover = EXCLUDED.monthly_turnover,
        avg_balance = EXCLUDED.avg_balance,
        cash_flow_consistency = EXCLUDED.cash_flow_consistency,
        revenue_stability = EXCLUDED.revenue_stability,
        payment_history_score = EXCLUDED.payment_history_score,
        months_positive_cashflow = EXCLUDED.months_positive_cashflow,
        growth_rate = EXCLUDED.growth_rate,
        seasonality_score = EXCLUDED.seasonality_score,
        risk_score = EXCLUDED.risk_score,
        estimated_lending_capacity = EXCLUDED.estimated_lending_capacity,
        fraud_risk_score = EXCLUDED.fraud_risk_score,
        fraud_indicators = EXCLUDED.fraud_indicators,
        requires_manual_review = EXCLUDED.requires_manual_review,
        last_calculated_at = EXCLUDED.last_calculated_at,
        expires_at = EXCLUDED.expires_at,
        updated_at = NOW()
    RETURNING id INTO v_score_id;
    
    -- Generate recommendations based on scores
    PERFORM generate_financial_recommendations(p_business_id);
    
    RETURN v_score_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to generate recommendations
CREATE OR REPLACE FUNCTION generate_financial_recommendations(
    p_business_id UUID
)
RETURNS VOID AS $$
DECLARE
    v_health RECORD;
BEGIN
    -- Get current health scores
    SELECT * INTO v_health
    FROM financial_health_scores
    WHERE business_id = p_business_id
    ORDER BY created_at DESC
    LIMIT 1;
    
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Clear old recommendations
    DELETE FROM financial_recommendations
    WHERE business_id = p_business_id
    AND is_completed = FALSE;
    
    -- Deposit improvement recommendation
    IF v_health.monthly_turnover < 10000 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'deposit',
            'high',
            'Increase Monthly Deposits',
            format('Your current monthly turnover is R%s. Increasing deposits to R12,000+ would qualify you for the next funding tier.', v_health.monthly_turnover),
            'Focus on increasing monthly sales', 'monthly_turnover',
            12000,
            v_health.monthly_turnover,
            80
        );
    END IF;
    
    -- Cash flow recommendation
    IF v_health.cash_flow_consistency < 60 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'cash_flow',
            'high',
            'Improve Cash Flow Consistency',
            format('Your cash flow consistency score is %s%%. Maintaining positive cash flow for 90 days would improve your funding score significantly.', v_health.cash_flow_consistency),
            'Maintain positive cash flow for 90 consecutive days',
            'cash_flow_consistency',
            80,
            v_health.cash_flow_consistency,
            75
        );
    END IF;
    
    -- Account age recommendation
    IF v_health.account_age_months < 12 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'stability',
            'medium',
            'Build Account History',
            format('Your business account is %s months old. Banks prefer accounts with 12+ months of history.', v_health.account_age_months),
            'Continue using this account for all business transactions',
            'account_age_months',
            12,
            v_health.account_age_months,
            60
        );
    END IF;
    
    -- Risk reduction recommendation
    IF v_health.risk_score > 30 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'fraud',
            'high',
            'Reduce Risk Indicators',
            format('Your risk score is %s%%. Review your transaction patterns to identify areas for improvement.', v_health.risk_score),
            'Review and clean up irregular transaction patterns',
            'risk_score',
            30,
            v_health.risk_score,
            70
        );
    END IF;
    
    -- Growth recommendation
    IF v_health.growth_rate < 10 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'growth',
            'medium',
            'Accelerate Business Growth',
            'Your current growth rate is lower than the average for businesses in your sector.',
            'Implement growth strategies to increase revenue by 10%',
            'growth_rate',
            10,
            v_health.growth_rate,
            55
        );
    END IF;
    
    -- Funding readiness
    IF v_health.overall_score > 70 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'funding',
            'high',
            'You Are Funding Ready!',
            format('Your financial health score of %s%% qualifies you for funding opportunities.', v_health.overall_score),
            'Apply for funding now',
            'funding_ready',
            1,
            1,
            100
        );
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================================================
-- FILE: 034_business_intelligence_engine.sql
-- ===================================================================

-- Migration: 034_business_intelligence_engine.sql
-- Description: Add business intelligence engine schemas and initial event types

-- Event types master table
CREATE TABLE IF NOT EXISTS event_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'business', 'financial', 'certification', 'funding', 
        'training', 'growth', 'compliance', 'marketplace', 
        'network', 'achievement'
    )),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    weight DECIMAL(5,2) DEFAULT 1.0,
    is_active BOOLEAN DEFAULT TRUE,
    metadata_schema JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Main events table - EVERY action becomes an event
CREATE TABLE IF NOT EXISTS business_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id),
    event_type_id UUID REFERENCES event_types(id),
    
    -- Event data
    event_name TEXT NOT NULL,
    event_category TEXT NOT NULL,
    event_data JSONB DEFAULT '{}'::jsonb,
    
    -- Context
    source TEXT CHECK (source IN ('web', 'whatsapp', 'api', 'mobile', 'system', 'integration')),
    ip_address TEXT,
    user_agent TEXT,
    session_id UUID,
    
    -- Importance
    importance_score INTEGER CHECK (importance_score >= 0 AND importance_score <= 100),
    is_noteworthy BOOLEAN DEFAULT FALSE,
    
    -- Timing
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Processing
    is_processed BOOLEAN DEFAULT FALSE,
    processed_by TEXT,
    
    -- Metadata
    version INTEGER DEFAULT 1,
    metadata JSONB DEFAULT '{}'::jsonb,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Event aggregates (daily/monthly rollups)
CREATE TABLE IF NOT EXISTS event_aggregates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    aggregate_type TEXT CHECK (aggregate_type IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Counts
    total_events INTEGER DEFAULT 0,
    unique_event_types INTEGER DEFAULT 0,
    
    -- Scores
    engagement_score INTEGER CHECK (engagement_score >= 0 AND engagement_score <= 100),
    growth_score INTEGER CHECK (growth_score >= 0 AND engagement_score <= 100),
    health_score INTEGER CHECK (health_score >= 0 AND engagement_score <= 100),
    momentum_score INTEGER CHECK (momentum_score >= 0 AND engagement_score <= 100),
    
    -- Summaries
    event_summary JSONB DEFAULT '{}'::jsonb,
    category_breakdown JSONB DEFAULT '{}'::jsonb,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(business_id, aggregate_type, period_start)
);

-- Business milestones
CREATE TABLE IF NOT EXISTS business_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    milestone_type TEXT NOT NULL CHECK (milestone_type IN (
        'first_event', 'first_sale', 'first_certificate', 'first_funding',
        'first_employee', 'first_supplier', 'first_training', 'first_badge',
        'growth_milestone', 'revenue_milestone', 'engagement_milestone'
    )),
    milestone_data JSONB DEFAULT '{}'::jsonb,
    achieved_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Business insights (generated from events)
CREATE TABLE IF NOT EXISTS business_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    insight_type TEXT CHECK (insight_type IN (
        'growth', 'risk', 'opportunity', 'recommendation', 'trend', 
        'achievement', 'warning', 'milestone'
    )),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    impact_score INTEGER CHECK (impact_score >= 0 AND impact_score <= 100),
    category TEXT,
    data JSONB DEFAULT '{}'::jsonb,
    is_dismissed BOOLEAN DEFAULT FALSE,
    is_acted_upon BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_business_events_business ON business_events(business_id);
CREATE INDEX IF NOT EXISTS idx_business_events_type ON business_events(event_type_id);
CREATE INDEX IF NOT EXISTS idx_business_events_category ON business_events(event_category);
CREATE INDEX IF NOT EXISTS idx_business_events_occurred ON business_events(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_business_events_business_type ON business_events(business_id, event_type_id);
CREATE INDEX IF NOT EXISTS idx_event_aggregates_business ON event_aggregates(business_id);
CREATE INDEX IF NOT EXISTS idx_event_aggregates_period ON event_aggregates(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_business_insights_business ON business_insights(business_id);
CREATE INDEX IF NOT EXISTS idx_business_milestones_business ON business_milestones(business_id);

-- Insert event types
INSERT INTO event_types (code, category, name, description, icon, weight) VALUES
-- Business Events
('business_registered', 'business', 'Business Registered', 'New business registration', 'Building', 10.0),
('business_verified', 'business', 'Business Verified', 'Business verification completed', 'CheckCircle', 15.0),
('business_profile_updated', 'business', 'Profile Updated', 'Business profile updated', 'User', 2.0),

-- Financial Events
('invoice_created', 'financial', 'Invoice Created', 'New invoice created', 'FileText', 5.0),
('invoice_paid', 'financial', 'Invoice Paid', 'Invoice payment received', 'DollarSign', 8.0),
('revenue_increased', 'financial', 'Revenue Increased', 'Revenue growth detected', 'TrendingUp', 10.0),
('expense_recorded', 'financial', 'Expense Recorded', 'Business expense recorded', 'CreditCard', 3.0),
('bank_account_connected', 'financial', 'Bank Account Connected', 'Bank account linked', 'Building2', 12.0),

-- Certification Events
('certificate_earned', 'certification', 'Certificate Earned', 'New certificate earned', 'Award', 15.0),
('certificate_renewed', 'certification', 'Certificate Renewed', 'Certificate renewed', 'RefreshCw', 8.0),
('badge_earned', 'certification', 'Badge Earned', 'New trust badge earned', 'Star', 10.0),

-- Funding Events
('funding_applied', 'funding', 'Funding Applied', 'Funding application submitted', 'TrendingUp', 12.0),
('funding_approved', 'funding', 'Funding Approved', 'Funding application approved', 'CheckCircle', 20.0),
('funding_received', 'funding', 'Funding Received', 'Funding disbursed', 'DollarSign', 25.0),

-- Training Events
('training_started', 'training', 'Training Started', 'Training course started', 'BookOpen', 3.0),
('training_completed', 'training', 'Training Completed', 'Training course completed', 'CheckCircle', 8.0),

-- Growth Events
('employee_hired', 'growth', 'Employee Hired', 'New employee hired', 'Users', 8.0),
('supplier_added', 'growth', 'Supplier Added', 'New supplier added', 'Truck', 5.0),
('stock_purchased', 'growth', 'Stock Purchased', 'Stock purchase recorded', 'ShoppingCart', 5.0),
('referral_made', 'growth', 'Referral Made', 'Business referral made', 'Share2', 4.0),
('marketplace_listing', 'growth', 'Marketplace Listing', 'Product listed on marketplace', 'Package', 6.0),
('marketplace_sale', 'growth', 'Marketplace Sale', 'Sale through marketplace', 'ShoppingBag', 10.0),

-- Compliance Events
('compliance_verified', 'compliance', 'Compliance Verified', 'Compliance verification passed', 'Shield', 12.0),
('document_uploaded', 'compliance', 'Document Uploaded', 'Document uploaded', 'File', 2.0),

-- Network Events
('connection_made', 'network', 'Connection Made', 'New business connection', 'Users', 4.0),
('testimonial_given', 'network', 'Testimonial Given', 'Testimonial provided', 'MessageSquare', 5.0)
ON CONFLICT (code) DO NOTHING;

-- ===================================================================
-- FILE: 035_verification_pipeline.sql
-- ===================================================================

-- supabase/migrations/035_verification_pipeline.sql

-- Verification requests
CREATE TABLE IF NOT EXISTS verification_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    verification_type TEXT NOT NULL CHECK (verification_type IN ('cipc', 'sars', 'identity', 'bank', 'address')),
    
    -- Document uploads
    document_urls TEXT[] DEFAULT '{}',
    document_hashes TEXT[] DEFAULT '{}',
    
    -- Extracted data
    extracted_data JSONB DEFAULT '{}'::jsonb,
    extracted_confidence INTEGER DEFAULT 0,
    
    -- Verification status
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'review', 'verified', 'rejected', 'expired')),
    verification_method TEXT CHECK (verification_method IN ('ai_upload', 'ai_extract', 'cross_validate', 'human_review', 'full')),
    
    -- AI analysis results
    ai_analysis JSONB DEFAULT '{}'::jsonb,
    fraud_indicators JSONB DEFAULT '[]'::jsonb,
    fraud_score INTEGER DEFAULT 0,
    
    -- Human review (if needed)
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    review_notes TEXT,
    
    -- Verification result
    verified_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '365 days',
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verification logs
CREATE TABLE IF NOT EXISTS verification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES verification_requests(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    status_before TEXT,
    status_after TEXT,
    message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verified documents registry
CREATE TABLE IF NOT EXISTS verified_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    verification_request_id UUID REFERENCES verification_requests(id),
    
    document_type TEXT NOT NULL,
    document_number TEXT,
    document_url TEXT,
    document_hash TEXT,
    
    verification_status TEXT DEFAULT 'active' CHECK (verification_status IN ('active', 'expired', 'revoked')),
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    
    security_seal TEXT,
    qr_code TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verification templates
CREATE TABLE IF NOT EXISTS verification_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('cipc', 'sars', 'identity', 'bank', 'address')),
    description TEXT,
    required_documents JSONB DEFAULT '[]'::jsonb,
    validation_rules JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert templates
INSERT INTO verification_templates (name, type, description, required_documents) VALUES
('CIPC Verification', 'cipc', 'Verify business registration with CIPC', 
 '["CIPC Registration Certificate", "Proof of address", "Director ID copies"]'),
('SARS Verification', 'sars', 'Verify tax compliance with SARS',
 '["SARS IT34/ITR14", "Tax Clearance Certificate", "VAT registration (if applicable)"]'),
('Identity Verification', 'identity', 'Verify individual identity',
 '["ID Document/Passport", "Selfie with ID", "Proof of address"]'),
('Bank Verification', 'bank', 'Verify bank account ownership',
 '["Bank confirmation letter", "Latest statement", "Account holder ID"]');

-- RLS
ALTER TABLE verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE verified_documents ENABLE ROW LEVEL SECURITY;

-- Check if policies exist before creating them to avoid duplication errors
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'verification_requests' AND policyname = 'Business can view own verification requests'
    ) THEN
        CREATE POLICY "Business can view own verification requests"
            ON verification_requests
            FOR SELECT
            TO authenticated
            USING (business_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'verification_requests' AND policyname = 'Business can create verification requests'
    ) THEN
        CREATE POLICY "Business can create verification requests"
            ON verification_requests
            FOR INSERT
            TO authenticated
            WITH CHECK (business_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'verification_requests' AND policyname = 'Service role can manage all'
    ) THEN
        CREATE POLICY "Service role can manage all"
            ON verification_requests
            FOR ALL
            TO service_role
            USING (true)
            WITH CHECK (true);
    END IF;
END
$$;

-- ===================================================================
-- FILE: 036_business_conversations.sql
-- ===================================================================

-- supabase/migrations/036_business_conversations.sql

CREATE TABLE IF NOT EXISTS business_conversations (
    id TEXT PRIMARY KEY,
    business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
    advisor_type TEXT NOT NULL,
    messages JSONB DEFAULT '[]'::jsonb,
    tenant_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE business_conversations ENABLE ROW LEVEL SECURITY;

-- Create policies for business_conversations
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'business_conversations' AND policyname = 'rls_tenant_business_conversations'
    ) THEN
        CREATE POLICY rls_tenant_business_conversations ON business_conversations
            FOR ALL TO authenticated, anon
            USING (
                tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID 
                OR 
                current_setting('app.current_tenant', true) IS NULL 
                OR 
                current_setting('app.current_tenant', true) = ''
            )
            WITH CHECK (
                tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID 
                OR 
                current_setting('app.current_tenant', true) IS NULL 
                OR 
                current_setting('app.current_tenant', true) = ''
            );
    END IF;
END
$$;

-- ===================================================================
-- FILE: 037_bank_statement_verification.sql
-- ===================================================================

-- Bank statement verification records
CREATE TABLE IF NOT EXISTS bank_statement_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    verification_request_id UUID REFERENCES verification_requests(id),
    
    -- Statement data
    bank_name TEXT,
    account_number_last4 TEXT,
    account_holder_name TEXT,
    statement_period TEXT,
    monthly_turnovers DECIMAL(10,2)[] DEFAULT '{}',
    avg_monthly_turnover DECIMAL(10,2),
    transaction_count INTEGER,
    account_type TEXT CHECK (account_type IN ('cheque', 'savings', 'business', 'unknown')),
    
    -- AI analysis
    ai_confidence DECIMAL(3,2),
    ai_analysis JSONB DEFAULT '{}'::jsonb,
    fraud_indicators JSONB DEFAULT '[]'::jsonb,
    fraud_score INTEGER DEFAULT 0,
    
    -- Matching results
    name_match BOOLEAN DEFAULT FALSE,
    name_match_score DECIMAL(3,2),
    
    -- Verification status
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'ai_review', 'verified', 'rejected', 'expired')),
    verified_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '90 days',
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bank_statement_business ON bank_statement_verifications(business_id);
CREATE INDEX IF NOT EXISTS idx_bank_statement_status ON bank_statement_verifications(status);
CREATE INDEX IF NOT EXISTS idx_bank_statement_bank ON bank_statement_verifications(bank_name);

-- RLS
ALTER TABLE bank_statement_verifications ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'bank_statement_verifications' AND policyname = 'Business can view own bank statements'
    ) THEN
        CREATE POLICY "Business can view own bank statements"
            ON bank_statement_verifications
            FOR SELECT
            TO authenticated
            USING (business_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'bank_statement_verifications' AND policyname = 'Business can create bank statements'
    ) THEN
        CREATE POLICY "Business can create bank statements"
            ON bank_statement_verifications
            FOR INSERT
            TO authenticated
            WITH CHECK (business_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'bank_statement_verifications' AND policyname = 'Service role can manage all'
    ) THEN
        CREATE POLICY "Service role can manage all"
            ON bank_statement_verifications
            FOR ALL
            TO service_role
            USING (true)
            WITH CHECK (true);
    END IF;
END
$$;

-- Function to extract last 4 digits
CREATE OR REPLACE FUNCTION extract_last4(account_number TEXT)
RETURNS TEXT AS $$
BEGIN
    RETURN RIGHT(REGEXP_REPLACE(account_number, '[^0-9]', '', 'g'), 4);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ===================================================================
-- FILE: 038_onboarding_schema.sql
-- ===================================================================

-- Migration: 034_onboarding_schema.sql
-- Description: Add structured onboarding columns to businesses table and create onboarding_progress table

-- 1. Alter businesses table to add onboarding_stage and onboarding_answers
ALTER TABLE businesses 
ADD COLUMN IF NOT EXISTS onboarding_stage VARCHAR(50) DEFAULT 'not_started',
ADD COLUMN IF NOT EXISTS onboarding_answers JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMP WITH TIME ZONE;

-- 2. Create onboarding_progress table
CREATE TABLE IF NOT EXISTS onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  step_id VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  completed_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id, step_id)
);

-- 3. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_onboarding_progress_business ON onboarding_progress(business_id);
CREATE INDEX IF NOT EXISTS idx_businesses_onboarding_stage ON businesses(onboarding_stage);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE onboarding_progress ENABLE ROW LEVEL SECURITY;

-- 5. Policies for onboarding_progress
CREATE POLICY "Allow authenticated users access to onboarding progress"
  ON onboarding_progress
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ===================================================================
-- FILE: 101_events_db.sql
-- ===================================================================

-- supabase/migrations/101_events_db.sql

-- Domain events ledger
CREATE TABLE IF NOT EXISTS domain_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id TEXT UNIQUE NOT NULL,
    event_type TEXT NOT NULL,
    aggregate_id TEXT NOT NULL,
    aggregate_type TEXT NOT NULL,
    event_data JSONB NOT NULL,
    metadata JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Async event processing queue
CREATE TABLE IF NOT EXISTS event_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id TEXT REFERENCES domain_events(event_id),
    event_type TEXT NOT NULL,
    aggregate_id TEXT NOT NULL,
    data JSONB NOT NULL,
    status TEXT DEFAULT 'pending',
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 5,
    error_log TEXT,
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===================================================================
-- FILE: 102_workflows_db.sql
-- ===================================================================

-- supabase/migrations/102_workflows_db.sql

-- Workflow engine dynamic execution tracker
CREATE TABLE IF NOT EXISTS workflow_instances (
    id TEXT PRIMARY KEY,
    workflow_type TEXT NOT NULL,
    business_id UUID REFERENCES businesses(id),
    tenant_id TEXT,
    status TEXT NOT NULL,
    current_step_id TEXT NOT NULL,
    context_data JSONB NOT NULL,
    steps_config JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_workflow_instances_business ON workflow_instances(business_id);
CREATE INDEX IF NOT EXISTS idx_workflow_instances_status ON workflow_instances(status);

-- RLS Policies
ALTER TABLE workflow_instances ENABLE ROW LEVEL SECURITY;

-- Allow service role to manage all
CREATE POLICY "Service role can manage instances" ON workflow_instances FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Allow public read/write to prevent client-side failures
CREATE POLICY "Public read workflow_instances" ON workflow_instances FOR SELECT USING (true);
CREATE POLICY "Public insert workflow_instances" ON workflow_instances FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update workflow_instances" ON workflow_instances FOR UPDATE USING (true);
CREATE POLICY "Public delete workflow_instances" ON workflow_instances FOR DELETE USING (true);

-- ===================================================================
-- FILE: 103_rules_db.sql
-- ===================================================================

-- supabase/migrations/103_rules_db.sql

-- Declarative business rules engine database
CREATE TABLE IF NOT EXISTS business_rules (
    id TEXT PRIMARY KEY,
    ruleset_id TEXT NOT NULL,
    name TEXT NOT NULL,
    conditions JSONB NOT NULL,
    actions JSONB NOT NULL,
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_business_rules_ruleset ON business_rules(ruleset_id);

-- RLS Policies
ALTER TABLE business_rules ENABLE ROW LEVEL SECURITY;

-- Allow service role to manage all
CREATE POLICY "Service role can manage rules" ON business_rules FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Allow public read/write to prevent client-side failures
CREATE POLICY "Public read business_rules" ON business_rules FOR SELECT USING (true);
CREATE POLICY "Public insert business_rules" ON business_rules FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update business_rules" ON business_rules FOR UPDATE USING (true);
CREATE POLICY "Public delete business_rules" ON business_rules FOR DELETE USING (true);

-- ===================================================================
-- FILE: 104_recommendations_db.sql
-- ===================================================================

-- supabase/migrations/104_recommendations_db.sql

-- Dynamic Opportunity Pool Table
CREATE TABLE IF NOT EXISTS opportunities (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    provider TEXT NOT NULL,
    potential_value TEXT NOT NULL,
    requirements TEXT[] NOT NULL,
    action_url TEXT NOT NULL,
    sector_requirements TEXT[] NOT NULL,
    min_trust_score INTEGER DEFAULT 0,
    requires_sars BOOLEAN DEFAULT FALSE,
    requires_cipc BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===================================================================
-- FILE: 105_complete_platform.sql
-- ===================================================================

-- supabase/migrations/105_complete_platform.sql

-- 1. Workflow Engine
CREATE TABLE IF NOT EXISTS workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    steps JSONB NOT NULL,
    triggers JSONB NOT NULL,
    conditions JSONB NOT NULL,
    actions JSONB NOT NULL,
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_step_status (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    instance_id TEXT,
    step_id TEXT NOT NULL,
    step_index INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'skipped')),
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Rules Engine

CREATE TABLE IF NOT EXISTS rule_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id TEXT,
    business_id UUID REFERENCES businesses(id),
    triggered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    conditions_met JSONB,
    actions_executed JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Partner API Platform
CREATE TABLE IF NOT EXISTS partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('bank', 'municipality', 'funder', 'insurer', 'supplier', 'developer', 'enterprise')),
    api_key TEXT UNIQUE NOT NULL,
    webhook_url TEXT,
    permissions JSONB DEFAULT '[]'::jsonb,
    rate_limit INTEGER DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    last_used TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS api_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID REFERENCES partners(id),
    endpoint TEXT NOT NULL,
    method TEXT NOT NULL,
    data JSONB DEFAULT '{}'::jsonb,
    response JSONB,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE
);

-- 4. Automation Engine
CREATE TABLE IF NOT EXISTS automations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    type TEXT CHECK (type IN ('certificate', 'badge', 'report', 'reminder', 'renewal', 'compliance', 'funding')),
    trigger JSONB NOT NULL,
    action JSONB NOT NULL,
    schedule JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    last_run TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS automation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    automation_id UUID REFERENCES automations(id),
    business_id UUID REFERENCES businesses(id),
    status TEXT CHECK (status IN ('success', 'failed', 'pending', 'skipped')),
    result JSONB,
    error TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. AI Copilot
CREATE TABLE IF NOT EXISTS copilot_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id),
    query TEXT NOT NULL,
    response TEXT,
    intent TEXT,
    confidence DECIMAL(3,2),
    actions_taken JSONB,
    feedback TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. National Intelligence Platform
CREATE TABLE IF NOT EXISTS intelligence_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type TEXT CHECK (report_type IN ('daily', 'weekly', 'monthly', 'quarterly', 'annual')),
    report_data JSONB NOT NULL,
    insights JSONB DEFAULT '{}'::jsonb,
    predictions JSONB DEFAULT '{}'::jsonb,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_partners_api_key ON partners(api_key);
CREATE INDEX IF NOT EXISTS idx_api_requests_partner ON api_requests(partner_id);
CREATE INDEX IF NOT EXISTS idx_automations_active ON automations(is_active);
CREATE INDEX IF NOT EXISTS idx_copilot_interactions_business ON copilot_interactions(business_id);

-- RLS Policies
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE copilot_interactions ENABLE ROW LEVEL SECURITY;

-- Service role can manage all
CREATE POLICY "Service role can manage workflows" ON workflows FOR ALL TO service_role USING (true);
CREATE POLICY "Service role can manage partners" ON partners FOR ALL TO service_role USING (true);
CREATE POLICY "Service role can manage automations" ON automations FOR ALL TO service_role USING (true);

-- ===================================================================
-- FILE: 106_intelligence_db.sql
-- ===================================================================

-- supabase/migrations/106_intelligence_db.sql

-- Business intelligence warehouse
CREATE TABLE IF NOT EXISTS intelligence_warehouse (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id),
    
    -- Growth metrics
    growth_rate DECIMAL(10,2),
    revenue_trajectory TEXT,
    employee_trajectory TEXT,
    survival_probability DECIMAL(5,2),
    
    -- Industry benchmarks
    industry_percentile INTEGER,
    revenue_percentile INTEGER,
    growth_percentile INTEGER,
    compliance_percentile INTEGER,
    
    -- Predictive insights
    predicted_risk TEXT,
    funding_likelihood DECIMAL(5,2),
    churn_probability DECIMAL(5,2),
    
    -- Aggregate data (anonymized)
    aggregate_growth DECIMAL(10,2),
    aggregate_survival DECIMAL(5,2),
    aggregate_employment DECIMAL(10,2),
    
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===================================================================
-- FILE: 107_business_identity.sql
-- ===================================================================

-- supabase/migrations/107_business_identity.sql

-- Central business identity
CREATE TABLE IF NOT EXISTS business_identities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- SMME411 ID (SB-00094852)
    smme411_id TEXT UNIQUE NOT NULL,
    
    -- External IDs
    cipc_number TEXT,
    vat_number TEXT,
    sars_tax_number TEXT,
    uif_number TEXT,
    bee_certificate_number TEXT,
    
    -- Banking
    bank_account_number TEXT,
    bank_name TEXT,
    bank_branch_code TEXT,
    
    -- Verification status
    identity_verified BOOLEAN DEFAULT FALSE,
    identity_verified_at TIMESTAMP WITH TIME ZONE,
    identity_verified_by UUID REFERENCES auth.users(id),
    
    -- All linked data
    linked_data JSONB DEFAULT '{}'::jsonb,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(business_id)
);

-- Function to generate SMME411 ID
CREATE OR REPLACE FUNCTION generate_smme411_id()
RETURNS TRIGGER AS $$
DECLARE
    year TEXT;
    sequence TEXT;
BEGIN
    year := TO_CHAR(NOW(), 'YY');
    sequence := LPAD((SELECT COUNT(*) + 1 FROM business_identities)::TEXT, 6, '0');
    NEW.smme411_id := 'SB-' || year || '-' || sequence;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER generate_smme411_id_trigger
    BEFORE INSERT ON business_identities
    FOR EACH ROW
    EXECUTE FUNCTION generate_smme411_id();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_business_identities_smme411 ON business_identities(smme411_id);
CREATE INDEX IF NOT EXISTS idx_business_identities_cipc ON business_identities(cipc_number);
CREATE INDEX IF NOT EXISTS idx_business_identities_vat ON business_identities(vat_number);

-- RLS
ALTER TABLE business_identities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business can view own identity"
    ON business_identities
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

CREATE POLICY "Service role can manage identities"
    ON business_identities
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- ===================================================================
-- FILE: 108_business_graph.sql
-- ===================================================================

-- supabase/migrations/108_business_graph.sql

-- Business graph nodes
CREATE TABLE IF NOT EXISTS graph_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    node_type TEXT NOT NULL CHECK (node_type IN (
        'business', 'supplier', 'customer', 'funder', 'municipality',
        'partner', 'training', 'invoice', 'order', 'certificate',
        'badge', 'bank', 'staff', 'location', 'industry'
    )),
    node_id TEXT NOT NULL,
    business_id UUID REFERENCES businesses(id),
    properties JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(node_type, node_id)
);

-- Graph edges (connections)
CREATE TABLE IF NOT EXISTS graph_edges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_node_id UUID NOT NULL REFERENCES graph_nodes(id),
    target_node_id UUID NOT NULL REFERENCES graph_nodes(id),
    edge_type TEXT NOT NULL CHECK (edge_type IN (
        'supplies_to', 'buys_from', 'funded_by', 'located_in',
        'partnered_with', 'trained_by', 'invoiced_by', 'ordered_from',
        'certified_by', 'badged_by', 'verified_by', 'employs',
        'located_at', 'belongs_to'
    )),
    weight DECIMAL(5,2) DEFAULT 1.0,
    properties JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(source_node_id, target_node_id, edge_type)
);

-- Graph query function
CREATE OR REPLACE FUNCTION query_business_graph(
    p_business_id UUID,
    p_radius INTEGER DEFAULT 2
)
RETURNS JSONB AS $$
DECLARE
    result JSONB;
BEGIN
    -- Recursive graph query
    WITH RECURSIVE graph AS (
        -- Start node
        SELECT 
            gn.id,
            gn.node_type,
            gn.properties,
            0 as depth
        FROM graph_nodes gn
        WHERE gn.business_id = p_business_id
        
        UNION ALL
        
        -- Traverse edges
        SELECT 
            gn2.id,
            gn2.node_type,
            gn2.properties,
            graph.depth + 1
        FROM graph
        JOIN graph_edges ge ON ge.source_node_id = graph.id
        JOIN graph_nodes gn2 ON ge.target_node_id = gn2.id
        WHERE graph.depth < p_radius
    )
    SELECT jsonb_agg(
        jsonb_build_object(
            'node_id', id,
            'node_type', node_type,
            'properties', properties,
            'depth', depth
        )
    ) INTO result
    FROM graph;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Indexes for graph queries
CREATE INDEX IF NOT EXISTS idx_graph_nodes_business ON graph_nodes(business_id);
CREATE INDEX IF NOT EXISTS idx_graph_nodes_type ON graph_nodes(node_type);
CREATE INDEX IF NOT EXISTS idx_graph_edges_source ON graph_edges(source_node_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_target ON graph_edges(target_node_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_type ON graph_edges(edge_type);

-- ===================================================================
-- FILE: 109_event_sourcing.sql
-- ===================================================================

-- supabase/migrations/109_event_sourcing.sql

-- Event store - append-only
CREATE TABLE IF NOT EXISTS event_store (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id TEXT UNIQUE NOT NULL,
    event_type TEXT NOT NULL,
    aggregate_id TEXT NOT NULL,
    aggregate_type TEXT NOT NULL,
    event_data JSONB NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Event projections (read models)
CREATE TABLE IF NOT EXISTS event_projections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    projection_name TEXT NOT NULL,
    aggregate_id TEXT NOT NULL,
    data JSONB NOT NULL,
    version INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(projection_name, aggregate_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_event_store_type ON event_store(event_type);
CREATE INDEX IF NOT EXISTS idx_event_store_aggregate ON event_store(aggregate_id);
CREATE INDEX IF NOT EXISTS idx_event_store_created ON event_store(created_at);

-- ===================================================================
-- FILE: 110_marketplace_intelligence.sql
-- ===================================================================

-- supabase/migrations/110_marketplace_intelligence.sql

-- Product intelligence
CREATE TABLE IF NOT EXISTS product_intelligence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    product_id UUID NOT NULL,
    product_name TEXT NOT NULL,
    
    -- Sales patterns
    avg_daily_sales DECIMAL(10,2),
    avg_weekly_sales DECIMAL(10,2),
    avg_monthly_sales DECIMAL(10,2),
    
    -- Seasonal patterns
    seasonal_pattern JSONB DEFAULT '{}'::jsonb,
    day_pattern JSONB DEFAULT '{}'::jsonb,
    
    -- Predictions
    predicted_demand JSONB DEFAULT '{}'::jsonb,
    recommended_stock_level INTEGER,
    reorder_point INTEGER,
    
    -- Last updated
    last_calculated_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(business_id, product_id)
);

-- Predictive recommendations
CREATE TABLE IF NOT EXISTS predictive_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    recommendation_type TEXT CHECK (recommendation_type IN (
        'stock', 'pricing', 'funding', 'supplier', 'training'
    )),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    action TEXT,
    predicted_impact DECIMAL(10,2),
    confidence DECIMAL(5,2),
    metadata JSONB DEFAULT '{}'::jsonb,
    is_actioned BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- ===================================================================
-- FILE: 111_municipality_os.sql
-- ===================================================================

-- supabase/migrations/111_municipality_os.sql

-- Municipality dashboard data
CREATE TABLE IF NOT EXISTS municipality_dashboards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipality_id UUID NOT NULL REFERENCES tenants(id),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Business metrics
    total_businesses INTEGER,
    active_businesses INTEGER,
    new_registrations INTEGER,
    
    -- Employment metrics
    total_jobs INTEGER,
    new_jobs INTEGER,
    
    -- Demographics
    women_owned INTEGER,
    youth_owned INTEGER,
    
    -- Compliance metrics
    tax_compliant INTEGER,
    cipc_compliant INTEGER,
    bank_verified INTEGER,
    
    -- Funding metrics
    total_funding DECIMAL(15,2),
    avg_funding DECIMAL(10,2),
    
    -- Growth metrics
    avg_trust_score INTEGER,
    avg_growth_rate DECIMAL(5,2),
    
    -- Heatmap data
    location_heatmap JSONB DEFAULT '{}'::jsonb,
    
    -- Impact score
    impact_score INTEGER,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(municipality_id, period_start, period_end)
);

-- Function to generate municipality dashboard
CREATE OR REPLACE FUNCTION generate_municipality_dashboard(
    p_municipality_id UUID,
    p_period_start DATE,
    p_period_end DATE
)
RETURNS UUID AS $$
DECLARE
    v_dashboard_id UUID;
    v_businesses RECORD;
BEGIN
    -- Get business stats for municipality
    SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN created_at >= p_period_start THEN 1 END) as new_registrations,
        SUM(employees) as total_jobs,
        COUNT(CASE WHEN women_owned = true THEN 1 END) as women_owned,
        COUNT(CASE WHEN youth_owned = true THEN 1 END) as youth_owned,
        AVG(trust_score) as avg_trust_score,
        AVG(growth_rate) as avg_growth_rate,
        SUM(funding_received) as total_funding
    INTO v_businesses
    FROM businesses b
    LEFT JOIN business_trust_scores ts ON b.id = ts.business_id
    WHERE b.tenant_id = p_municipality_id
    AND b.created_at <= p_period_end;

    -- Insert dashboard
    INSERT INTO municipality_dashboards (
        municipality_id,
        period_start,
        period_end,
        total_businesses,
        active_businesses,
        new_registrations,
        total_jobs,
        women_owned,
        youth_owned,
        avg_trust_score,
        avg_growth_rate,
        total_funding,
        location_heatmap,
        impact_score,
        created_at
    ) VALUES (
        p_municipality_id,
        p_period_start,
        p_period_end,
        v_businesses.total,
        v_businesses.active,
        v_businesses.new_registrations,
        v_businesses.total_jobs,
        v_businesses.women_owned,
        v_businesses.youth_owned,
        v_businesses.avg_trust_score,
        v_businesses.avg_growth_rate,
        v_businesses.total_funding,
        (SELECT jsonb_agg(
            jsonb_build_object(
                'lat', lat,
                'lng', lng,
                'count', count
            )
        ) FROM location_aggregates WHERE municipality_id = p_municipality_id),
        COALESCE(v_businesses.avg_trust_score / 10, 0),
        NOW()
    ) RETURNING id INTO v_dashboard_id;

    RETURN v_dashboard_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================================================
-- FILE: 112_supplier_network.sql
-- ===================================================================

-- supabase/migrations/112_supplier_network.sql

-- Supplier network
CREATE TABLE IF NOT EXISTS supplier_network (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES businesses(id),
    product_category TEXT NOT NULL,
    product_name TEXT NOT NULL,
    unit_price DECIMAL(10,2),
    min_order_quantity INTEGER,
    delivery_time_days INTEGER,
    delivery_radius_km INTEGER,
    rating DECIMAL(3,2),
    reliability_score INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Supplier bids
CREATE TABLE IF NOT EXISTS supplier_bids (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_network_id UUID NOT NULL REFERENCES supplier_network(id),
    business_id UUID NOT NULL REFERENCES businesses(id),
    requested_quantity INTEGER NOT NULL,
    offered_price DECIMAL(10,2) NOT NULL,
    delivery_date TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Supplier promotions
CREATE TABLE IF NOT EXISTS supplier_promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES businesses(id),
    title TEXT NOT NULL,
    description TEXT,
    discount_percentage DECIMAL(5,2),
    target_business_count INTEGER,
    target_location TEXT,
    min_order_quantity INTEGER,
    starts_at TIMESTAMP WITH TIME ZONE,
    ends_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ===================================================================
-- FILE: 113_business_timeline.sql
-- ===================================================================

-- supabase/migrations/113_business_timeline.sql

-- Business timeline events
CREATE TABLE IF NOT EXISTS business_timeline_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    event_name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    importance INTEGER DEFAULT 5,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Timeline templates
CREATE TABLE IF NOT EXISTS timeline_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT UNIQUE NOT NULL,
    event_name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    importance INTEGER DEFAULT 5,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default timeline templates
INSERT INTO timeline_templates (event_type, event_name, description, icon, importance) VALUES
('business_started', 'Business Started', 'Your business journey began', '🚀', 10),
('first_employee', 'First Employee Hired', 'You hired your first team member', '👤', 8),
('cipc_registered', 'CIPC Registered', 'Your business is officially registered', '📋', 9),
('sars_compliant', 'SARS Compliant', 'You are tax compliant', '📊', 9),
('bank_verified', 'Bank Verified', 'Your bank account is verified', '🏦', 8),
('trust_score_500', 'Trust Score 500+', 'You reached Bronze level', '🥉', 7),
('funding_received', 'Funding Received', 'You secured funding', '💰', 10),
('business_passport', 'Business Passport', 'Your business passport is issued', '📕', 9),
('investor_ready', 'Investor Ready', 'Your business is investment ready', '📈', 10),
('first_supplier', 'First Supplier Added', 'Your supply chain started', '📦', 7),
('first_customer', 'First Customer', 'You made your first sale', '🤝', 10),
('certificate_gold', 'Gold Certificate', 'You achieved Gold status', '🥇', 9),
('training_completed', 'Training Completed', 'You completed training', '🎓', 7),
('milestone_revenue', 'Revenue Milestone', 'You reached a revenue milestone', '💹', 8)
ON CONFLICT (event_type) DO UPDATE SET 
    event_name = EXCLUDED.event_name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    importance = EXCLUDED.importance;

-- ===================================================================
-- FILE: 114_national_verification.sql
-- ===================================================================

-- supabase/migrations/114_national_verification.sql

-- Verification dimensions
CREATE TABLE IF NOT EXISTS verification_dimensions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    category TEXT CHECK (category IN (
        'identity', 'business', 'financial', 'location', 'reputation',
        'compliance', 'operational', 'social', 'professional'
    )),
    weight INTEGER DEFAULT 10,
    max_score INTEGER DEFAULT 100,
    verification_method TEXT CHECK (verification_method IN (
        'document', 'api', 'manual', 'peer', 'system'
    )),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verification instances
CREATE TABLE IF NOT EXISTS verification_instances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    dimension_id UUID NOT NULL REFERENCES verification_dimensions(id),
    verification_data JSONB DEFAULT '{}'::jsonb,
    score INTEGER CHECK (score >= 0 AND score <= 100),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected', 'expired')),
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by UUID REFERENCES auth.users(id),
    expires_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(business_id, dimension_id)
);

-- Insert verification dimensions
INSERT INTO verification_dimensions (name, code, description, category, weight, verification_method) VALUES
('Identity Verification', 'identity', 'Government ID or passport verified', 'identity', 15, 'document'),
('Phone Verification', 'phone', 'Phone number verified via OTP', 'identity', 5, 'api'),
('Email Verification', 'email', 'Email address verified', 'identity', 5, 'api'),
('CIPC Verification', 'cipc', 'CIPC registration verified', 'business', 15, 'api'),
('SARS Compliance', 'sars', 'SARS tax compliance verified', 'compliance', 15, 'api'),
('Bank Verification', 'bank', 'Bank account verified', 'financial', 15, 'document'),
('Address Verification', 'address', 'Business address verified', 'location', 10, 'document'),
('Store Photos', 'store_photos', 'Physical store photos verified', 'operational', 10, 'manual'),
('Trading History', 'trading_history', 'Trading history verified', 'operational', 10, 'system'),
('Social Presence', 'social_presence', 'Social media presence verified', 'social', 5, 'manual'),
('Invoice Verification', 'invoices', 'Business invoice verification', 'operational', 10, 'document'),
('Customer Verification', 'customers', 'Customer base verified', 'reputation', 10, 'peer'),
('Supplier Verification', 'suppliers', 'Supplier relationships verified', 'reputation', 10, 'peer'),
('Training Verification', 'training', 'Business training completed', 'professional', 5, 'system'),
('Insurance Verification', 'insurance', 'Business insurance verified', 'financial', 10, 'document')
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    weight = EXCLUDED.weight,
    verification_method = EXCLUDED.verification_method;

-- ===================================================================
-- FILE: 200_kazang_integration.sql
-- ===================================================================

-- Complete migration for Kazang integration
-- supabase/migrations/200_kazang_integration.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Kazang merchants
CREATE TABLE IF NOT EXISTS kazang_merchants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    merchant_code TEXT NOT NULL,
    api_key_hash TEXT NOT NULL,
    terminal_id TEXT,
    terminal_type TEXT CHECK (terminal_type IN ('vas', 'card', 'both')),
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_kazang_merchants_business ON kazang_merchants(business_id);
CREATE INDEX idx_kazang_merchants_code ON kazang_merchants(merchant_code);

-- Kazang transactions
CREATE TABLE IF NOT EXISTS kazang_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    transaction_type TEXT CHECK (transaction_type IN ('airtime', 'electricity', 'dstv', 'bill_payment', 'card_payment', 'cash_withdrawal', 'supplier_payment')),
    amount DECIMAL(12,2) NOT NULL,
    fee DECIMAL(12,2) DEFAULT 0,
    commission DECIMAL(12,2) DEFAULT 0,
    kazang_ref TEXT,
    local_id TEXT,
    client_reference TEXT,
    customer_cell TEXT,
    customer_network TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded')),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_kazang_transactions_business ON kazang_transactions(business_id);
CREATE INDEX idx_kazang_transactions_status ON kazang_transactions(status);
CREATE INDEX idx_kazang_transactions_kazang_ref ON kazang_transactions(kazang_ref);
CREATE INDEX idx_kazang_transactions_created ON kazang_transactions(created_at);

-- Kazang wallet balances
CREATE TABLE IF NOT EXISTS kazang_wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE UNIQUE,
    balance DECIMAL(12,2) DEFAULT 0,
    pending_balance DECIMAL(12,2) DEFAULT 0,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_kazang_wallets_business ON kazang_wallets(business_id);

-- Kazang daily summaries
CREATE TABLE IF NOT EXISTS kazang_daily_summary (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    total_transactions INTEGER DEFAULT 0,
    total_amount DECIMAL(12,2) DEFAULT 0,
    total_commission DECIMAL(12,2) DEFAULT 0,
    by_type JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_kazang_daily_summary_business_date ON kazang_daily_summary(business_id, date);

-- RLS Policies
ALTER TABLE kazang_merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE kazang_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE kazang_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE kazang_daily_summary ENABLE ROW LEVEL SECURITY;

-- Business can view own data
CREATE POLICY "Business can view own merchants" ON kazang_merchants
    FOR SELECT TO authenticated USING (business_id = auth.uid());
    
CREATE POLICY "Business can view own transactions" ON kazang_transactions
    FOR SELECT TO authenticated USING (business_id = auth.uid());
    
CREATE POLICY "Business can view own wallet" ON kazang_wallets
    FOR SELECT TO authenticated USING (business_id = auth.uid());
    
CREATE POLICY "Business can view own summary" ON kazang_daily_summary
    FOR SELECT TO authenticated USING (business_id = auth.uid());

-- Service role can manage all
CREATE POLICY "Service role can manage kazang data" ON kazang_merchants
    FOR ALL TO service_role USING (true) WITH CHECK (true);
    
CREATE POLICY "Service role can manage transactions" ON kazang_transactions
    FOR ALL TO service_role USING (true) WITH CHECK (true);
    
CREATE POLICY "Service role can manage wallets" ON kazang_wallets
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Function to calculate daily summary
CREATE OR REPLACE FUNCTION calculate_kazang_daily_summary(p_business_id UUID, p_date DATE)
RETURNS UUID AS $$
DECLARE
    v_summary_id UUID;
    v_stats RECORD;
BEGIN
    -- Get transaction stats
    SELECT 
        COUNT(*) as total_txns,
        SUM(amount) as total_amount,
        SUM(commission) as total_commission,
        jsonb_object_agg(transaction_type, COUNT(*)) as by_type
    INTO v_stats
    FROM kazang_transactions
    WHERE business_id = p_business_id
    AND DATE(created_at) = p_date
    AND status = 'completed';
    
    -- Insert or update summary
    INSERT INTO kazang_daily_summary (
        business_id,
        date,
        total_transactions,
        total_amount,
        total_commission,
        by_type
    ) VALUES (
        p_business_id,
        p_date,
        COALESCE(v_stats.total_txns, 0),
        COALESCE(v_stats.total_amount, 0),
        COALESCE(v_stats.total_commission, 0),
        COALESCE(v_stats.by_type, '{}'::jsonb)
    ) ON CONFLICT (business_id, date) DO UPDATE SET
        total_transactions = EXCLUDED.total_transactions,
        total_amount = EXCLUDED.total_amount,
        total_commission = EXCLUDED.total_commission,
        by_type = EXCLUDED.by_type
    RETURNING id INTO v_summary_id;
    
    RETURN v_summary_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================================================
-- FILE: 201_certificate_expiry.sql
-- ===================================================================

-- Add expiry and renewal tracking
ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS renewal_status TEXT DEFAULT 'active' 
CHECK (renewal_status IN ('active', 'pending_renewal', 'expired', 'renewed'));

ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS renewal_reminder_sent BOOLEAN DEFAULT FALSE;

ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS last_renewal_reminder_at TIMESTAMP WITH TIME ZONE;

-- Create renewal records
CREATE TABLE IF NOT EXISTS certificate_renewals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID NOT NULL REFERENCES certificates(id),
    renewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    previous_expiry DATE NOT NULL,
    new_expiry DATE NOT NULL,
    fee_amount DECIMAL(10,2),
    status TEXT CHECK (status IN ('pending', 'paid', 'completed', 'failed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Function to check expiring certificates
CREATE OR REPLACE FUNCTION check_expiring_certificates()
RETURNS TABLE(
    certificate_id UUID,
    business_id UUID,
    expiry_date DATE,
    days_until_expiry INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id,
        c.business_id,
        c.expiry_date,
        (c.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
    FROM certificates c
    WHERE c.status = 'ACTIVE'
    AND c.expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
    AND c.renewal_reminder_sent = FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================================================
-- FILE: 300_awards_system.sql
-- ===================================================================

-- supabase/migrations/300_awards_system.sql

-- Award categories
CREATE TABLE IF NOT EXISTS award_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    criteria JSONB DEFAULT '{}'::jsonb,
    frequency TEXT CHECK (frequency IN ('monthly', 'quarterly', 'annual')),
    prize JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Award nominations
CREATE TABLE IF NOT EXISTS award_nominations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    category_id UUID NOT NULL,
    nomination_type TEXT CHECK (nomination_type IN ('auto', 'self', 'third_party')),
    reason TEXT,
    nominator_id UUID,
    nomination_data JSONB DEFAULT '{}'::jsonb,
    score DECIMAL(5,2),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'shortlisted', 'winner', 'runner_up', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID
);

-- Award winners
CREATE TABLE IF NOT EXISTS award_winners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    category_id UUID NOT NULL,
    position TEXT CHECK (position IN ('winner', 'runner_up')),
    score DECIMAL(5,2),
    prize JSONB DEFAULT '{}'::jsonb,
    awarded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    announced_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Prize deliveries
CREATE TABLE IF NOT EXISTS prize_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    winner_id UUID NOT NULL,
    type TEXT CHECK (type IN ('cash', 'membership', 'coaching', 'marketing', 'pr', 'other')),
    amount DECIMAL(10,2),
    description TEXT,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'processing', 'delivered', 'completed')),
    scheduled_date TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Award sponsors
CREATE TABLE IF NOT EXISTS award_sponsors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    logo_url TEXT,
    website_url TEXT,
    contribution_amount DECIMAL(10,2),
    contribution_type TEXT CHECK (contribution_type IN ('cash', 'service', 'product', 'in_kind')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Award year tracking
CREATE TABLE IF NOT EXISTS award_years (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    year INTEGER NOT NULL,
    status TEXT DEFAULT 'planning' CHECK (status IN ('planning', 'nomination', 'judging', 'announcing', 'completed')),
    nomination_start DATE NOT NULL,
    nomination_end DATE NOT NULL,
    judging_start DATE,
    judging_end DATE,
    announcement_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_award_nominations_business ON award_nominations(business_id);
CREATE INDEX IF NOT EXISTS idx_award_nominations_category ON award_nominations(category_id);
CREATE INDEX IF NOT EXISTS idx_award_nominations_status ON award_nominations(status);
CREATE INDEX IF NOT EXISTS idx_award_winners_business ON award_winners(business_id);
CREATE INDEX IF NOT EXISTS idx_award_winners_category ON award_winners(category_id);

-- RLS
ALTER TABLE award_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_nominations ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_winners ENABLE ROW LEVEL SECURITY;
ALTER TABLE prize_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_years ENABLE ROW LEVEL SECURITY;

-- Public can view categories and winners
CREATE POLICY "Public can view categories" ON award_categories
    FOR SELECT TO public USING (is_active = TRUE);

CREATE POLICY "Public can view winners" ON award_winners
    FOR SELECT TO public USING (true);

-- Service role can manage all
CREATE POLICY "Service role can manage awards" ON award_categories
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 301_optimize_certificates_certifications_integrity.sql
-- ===================================================================

-- supabase/migrations/301_optimize_certificates_certifications_integrity.sql
-- Migration: Relationship Integrity Optimization for Certificates, Certifications & Businesses

-- 1. Add missing foreign key connecting certificates to certifications
ALTER TABLE public.certificates 
ADD COLUMN IF NOT EXISTS certification_id UUID REFERENCES public.certifications(id) ON DELETE SET NULL;

-- 2. Add validation check constraint to prevent invalid issue/expiry date logic
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_certificates_dates'
  ) THEN
    ALTER TABLE public.certificates 
    ADD CONSTRAINT chk_certificates_dates CHECK (expiry_date >= issue_date);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_certifications_dates'
  ) THEN
    ALTER TABLE public.certifications 
    ADD CONSTRAINT chk_certifications_dates CHECK (expiry_date >= issue_date);
  END IF;
END $$;

-- 3. Fix foreign key cascade on certificate_verification_logs to prevent FK constraint violations
ALTER TABLE public.certificate_verification_logs
DROP CONSTRAINT IF EXISTS certificate_verification_logs_certificate_id_fkey,
ADD CONSTRAINT certificate_verification_logs_certificate_id_fkey 
  FOREIGN KEY (certificate_id) REFERENCES public.certificates(id) ON DELETE CASCADE;

-- 4. Create high-performance composite indexes for verification queries
CREATE INDEX IF NOT EXISTS idx_certificates_biz_status_expiry 
  ON public.certificates(business_id, status, expiry_date);

CREATE INDEX IF NOT EXISTS idx_certifications_biz_status_expiry 
  ON public.certifications(business_id, status, expiry_date);

CREATE INDEX IF NOT EXISTS idx_certificates_certification_link 
  ON public.certificates(certification_id);

-- 5. Create or replace comprehensive public verification view for verification portal
-- (verification_hash, not verification_uuid as originally written here --
-- that column only ever existed in 024_certificate_security.sql's dead
-- duplicate certificates definition, never the real one from
-- 019_certificate_security.sql; see 024's own fix note. b.trust_score is
-- dropped too -- businesses.trust_score doesn't exist until
-- 404_protect_trust_score.sql, over a hundred files later.)
CREATE OR REPLACE VIEW public.v_unified_verification AS
SELECT
  b.id AS business_id,
  b.business_name,
  b.registration_number,
  c.id AS certificate_id,
  c.certificate_number,
  c.verification_hash,
  c.level,
  c.issue_date,
  c.expiry_date,
  c.status AS certificate_status,
  c.security_hash,
  cert.id AS certification_id,
  cert.status AS certification_status
FROM public.businesses b
JOIN public.certificates c ON c.business_id = b.id
LEFT JOIN public.certifications cert ON c.certification_id = cert.id
WHERE c.status = 'active' AND c.expiry_date >= CURRENT_DATE;

-- 6. Trigger to automatically revoke or expire dependent certificates when parent certification updates
CREATE OR REPLACE FUNCTION sync_certificate_status_from_certification()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('expired', 'revoked') THEN
    UPDATE public.certificates
    SET status = NEW.status,
        revoked_at = CASE WHEN NEW.status = 'revoked' THEN NOW() ELSE revoked_at END,
        revocation_reason = CASE WHEN NEW.status = 'revoked' THEN 'Cascaded from parent certification update' ELSE revocation_reason END
    WHERE certification_id = NEW.id AND status = 'active';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_certificate_status ON public.certifications;

CREATE TRIGGER trg_sync_certificate_status
AFTER UPDATE ON public.certifications
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION sync_certificate_status_from_certification();

-- ===================================================================
-- FILE: 302_agent_knowledge.sql
-- ===================================================================

-- supabase/migrations/302_agent_knowledge.sql

-- Agent knowledge base
CREATE TABLE IF NOT EXISTS agent_knowledge (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_name TEXT NOT NULL,
    category TEXT NOT NULL,
    content JSONB NOT NULL,
    version INTEGER DEFAULT 1,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'draft', 'archived')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agent knowledge cache for fast runtime access
CREATE TABLE IF NOT EXISTS agent_knowledge_cache (
    agent_name TEXT PRIMARY KEY,
    knowledge JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agent interactions
CREATE TABLE IF NOT EXISTS agent_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    agent_name TEXT NOT NULL,
    intent TEXT NOT NULL,
    request JSONB DEFAULT '{}'::jsonb,
    response JSONB DEFAULT '{}'::jsonb,
    confidence DECIMAL(3,2),
    user_satisfaction INTEGER CHECK (user_satisfaction >= 1 AND user_satisfaction <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agent performance metrics
CREATE TABLE IF NOT EXISTS agent_performance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_name TEXT NOT NULL,
    date DATE NOT NULL,
    total_interactions INTEGER DEFAULT 0,
    successful_interactions INTEGER DEFAULT 0,
    failed_interactions INTEGER DEFAULT 0,
    avg_response_time DECIMAL(5,2),
    satisfaction_score DECIMAL(3,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for high throughput querying
CREATE INDEX IF NOT EXISTS idx_agent_knowledge_agent ON agent_knowledge(agent_name);
CREATE INDEX IF NOT EXISTS idx_agent_interactions_business ON agent_interactions(business_id);
CREATE INDEX IF NOT EXISTS idx_agent_interactions_agent ON agent_interactions(agent_name);
CREATE INDEX IF NOT EXISTS idx_agent_performance_agent ON agent_performance(agent_name);
CREATE INDEX IF NOT EXISTS idx_agent_performance_date ON agent_performance(date);

-- ===================================================================
-- FILE: 303_certificates_foreign_keys.sql
-- ===================================================================

-- supabase/migrations/303_certificates_foreign_keys.sql
-- Migration: Foreign Key Constraints & Referential Integrity for Certificates & Certifications

DO $$ 
BEGIN
  -- 1. Ensure FK from certificates(business_id) -> businesses(id)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_certificates_business'
  ) THEN
    ALTER TABLE public.certificates
    ADD CONSTRAINT fk_certificates_business
      FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;
  END IF;

  -- 2. Ensure FK from certifications(business_id) -> businesses(id)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_certifications_business'
  ) THEN
    ALTER TABLE public.certifications
    ADD CONSTRAINT fk_certifications_business
      FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;
  END IF;

  -- 3. Ensure FK from certificates(certification_id) -> certifications(id)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_certificates_certification'
  ) THEN
    ALTER TABLE public.certificates
    ADD CONSTRAINT fk_certificates_certification
      FOREIGN KEY (certification_id) REFERENCES public.certifications(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 4. Clean up orphaned certificate records without a valid business link
DELETE FROM public.certificates 
WHERE business_id NOT IN (SELECT id FROM public.businesses);

DELETE FROM public.certifications 
WHERE business_id NOT IN (SELECT id FROM public.businesses);

-- 5. Additional foreign key index for verification performance
CREATE INDEX IF NOT EXISTS idx_certificates_fk_business ON public.certificates(business_id);
CREATE INDEX IF NOT EXISTS idx_certifications_fk_business ON public.certifications(business_id);

-- ===================================================================
-- FILE: 304_gemini_file_search.sql
-- ===================================================================

-- supabase/migrations/304_gemini_file_search.sql

-- Track indexed files
CREATE TABLE IF NOT EXISTS gemini_indexed_files (
    id TEXT PRIMARY KEY,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    content TEXT,
    business_id UUID REFERENCES businesses(id),
    metadata JSONB DEFAULT '{}'::jsonb,
    token_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Track searches
CREATE TABLE IF NOT EXISTS gemini_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id),
    query TEXT NOT NULL,
    file_types TEXT[],
    result_count INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Track QA interactions
CREATE TABLE IF NOT EXISTS gemini_qa (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id),
    question TEXT NOT NULL,
    answer TEXT,
    sources JSONB DEFAULT '[]'::jsonb,
    confidence DECIMAL(3,2),
    helpful BOOLEAN,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_gemini_files_type ON gemini_indexed_files(file_type);
CREATE INDEX IF NOT EXISTS idx_gemini_files_business ON gemini_indexed_files(business_id);
CREATE INDEX IF NOT EXISTS idx_gemini_searches_business ON gemini_searches(business_id);
CREATE INDEX IF NOT EXISTS idx_gemini_qa_business ON gemini_qa(business_id);

-- ===================================================================
-- FILE: 400_command_centre.sql
-- ===================================================================

-- supabase/migrations/400_command_centre.sql

-- Command Centre Projects
CREATE TABLE IF NOT EXISTS cc_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    settings JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Tasks
CREATE TABLE IF NOT EXISTS cc_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
    priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    assignee_id UUID REFERENCES auth.users(id),
    due_date DATE,
    category TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Team Members
CREATE TABLE IF NOT EXISTS cc_team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'team_member', 'client_view')),
    department TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    permissions JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(project_id, user_id)
);

-- Command Centre Activity
CREATE TABLE IF NOT EXISTS cc_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    action TEXT NOT NULL,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Files
CREATE TABLE IF NOT EXISTS cc_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    size INTEGER,
    file_type TEXT,
    uploaded_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Strategy
CREATE TABLE IF NOT EXISTS cc_strategy (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    goals JSONB DEFAULT '[]'::jsonb,
    challenges JSONB DEFAULT '[]'::jsonb,
    opportunities JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Predictions
CREATE TABLE IF NOT EXISTS cc_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    scenario TEXT NOT NULL CHECK (scenario IN ('best', 'most_likely', 'worst')),
    revenue JSONB DEFAULT '{}'::jsonb,
    clients JSONB DEFAULT '{}'::jsonb,
    growth JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE cc_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_strategy ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_predictions ENABLE ROW LEVEL SECURITY;

-- Project members can view project data
CREATE POLICY "Project members can view" ON cc_projects
    FOR SELECT
    TO authenticated
    USING (id IN (SELECT project_id FROM cc_team_members WHERE user_id = auth.uid()));

-- Project owners can manage everything
CREATE POLICY "Project owners can manage" ON cc_projects
    FOR ALL
    TO authenticated
    USING (id IN (SELECT project_id FROM cc_team_members WHERE user_id = auth.uid() AND role = 'owner'));

-- ===================================================================
-- FILE: 401_whatsapp_opt_outs.sql
-- ===================================================================

-- supabase/migrations/401_whatsapp_opt_outs.sql
--
-- WhatsApp STOP/START opt-out registry. Previously this lived only in
-- browser localStorage (src/lib/whatsapp/whatchimp-client.ts), which meant
-- every server-initiated check -- including the real incoming-webhook
-- handler that processes a user's actual "STOP" reply
-- (src/lib/whatsapp/message-processor.ts, invoked from
-- backend/routes/whatsapp.js) -- silently no-opped, since `window` doesn't
-- exist in Node. A user who replied STOP was told they'd been unsubscribed
-- but nothing was ever persisted anywhere the server could see, so
-- automated/broadcast sends kept going out to them regardless: a real
-- POPIA/Meta compliance gap, not just a demo quirk.
--
-- Opt-out/opt-in is keyed by phone number, not a Supabase Auth identity --
-- a STOP reply can arrive before any account exists for that number, and
-- the WhatChimp API key that gates real sends is itself the thing that
-- makes this table matter, so it is intentionally open to anon/
-- authenticated read and write (worst case someone opts out a number
-- that isn't theirs, which blocks *their own* delivery risk, not funds
-- or account integrity).
CREATE TABLE IF NOT EXISTS whatsapp_opt_outs (
    phone_number TEXT PRIMARY KEY,
    opted_out_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE whatsapp_opt_outs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "whatsapp_opt_outs_read" ON whatsapp_opt_outs;
CREATE POLICY "whatsapp_opt_outs_read" ON whatsapp_opt_outs
    FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "whatsapp_opt_outs_write" ON whatsapp_opt_outs;
CREATE POLICY "whatsapp_opt_outs_write" ON whatsapp_opt_outs
    FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "whatsapp_opt_outs_delete" ON whatsapp_opt_outs;
CREATE POLICY "whatsapp_opt_outs_delete" ON whatsapp_opt_outs
    FOR DELETE
    USING (true);

-- ===================================================================
-- FILE: 402_fix_business_ownership.sql
-- ===================================================================

-- supabase/migrations/402_fix_business_ownership.sql
--
-- businesses.user_id has pointed at the wrong table since 001_initial_schema.sql:
-- a FOREIGN KEY to a standalone `users` table that nothing in the live app
-- ever writes to (its only reader, src/lib/auth/RBAC.ts, has zero callers).
-- Every later migration that actually references businesses.user_id
-- (015_beneficial_ownership.sql, 028_business_directory.sql,
-- 400_command_centre.sql's equivalents) assumes it holds a real Supabase
-- Auth user id instead. That mismatch meant a real per-user business could
-- never actually be created -- inserting a row with a real auth.uid() into
-- user_id would fail the old FK, since no matching row exists in `users`.
-- This is very likely why the onboarding wizard fell back to a single
-- hardcoded demo business id for every visitor instead of creating one per
-- signup: the real path silently couldn't work.
ALTER TABLE businesses DROP CONSTRAINT IF EXISTS fk_businesses_user;
ALTER TABLE businesses
  ADD CONSTRAINT fk_businesses_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 004_tenant_isolation.sql's policy references
-- current_setting('app.current_tenant') with no default/missing_ok, which
-- throws for any session that never called set_tenant_context() -- nothing
-- in the live app calls it, so this policy errors out rather than merely
-- denying. tenant_id itself defaults to a fresh random UUID per row
-- (gen_random_uuid(), not shared per business owner), so it was never a
-- working isolation boundary regardless. Replaced with a real owner-based
-- policy consistent with the auth.uid() pattern the rest of the schema
-- already uses.
DROP POLICY IF EXISTS tenant_isolation_businesses ON businesses;

DROP POLICY IF EXISTS "businesses_owner_select" ON businesses;
CREATE POLICY "businesses_owner_select" ON businesses
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_owner_insert" ON businesses;
CREATE POLICY "businesses_owner_insert" ON businesses
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_owner_update" ON businesses;
CREATE POLICY "businesses_owner_update" ON businesses
  FOR UPDATE
  USING (auth.uid() = user_id);

-- The service role (used by backend/shared.js for onboarding writes) reads
-- and writes every business regardless of policy, same as profiles.
DROP POLICY IF EXISTS "businesses_service_role_all" ON businesses;
CREATE POLICY "businesses_service_role_all" ON businesses
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- backend/routes/onboarding.js's /complete handler has always written to
-- cipc_active, registered, sars_active, sars_number, id_verified, id_number
-- and name -- none of which exist on this table (the real name column is
-- business_name). Supabase/PostgREST rejects an UPDATE payload containing
-- an unknown column for the whole request, so every onboarding step that
-- included a CIPC number, SARS pin, or ID number silently failed to
-- persist ANY of that update, including the otherwise-valid
-- onboarding_stage/onboarding_completed columns bundled in the same call.
-- Adding the columns for real, since this verification state is exactly
-- what should be driving trust score elsewhere in the app.
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS cipc_active BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS sars_active BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS sars_number TEXT,
  ADD COLUMN IF NOT EXISTS id_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS id_number TEXT;

-- ===================================================================
-- FILE: 403_crm_schema.sql
-- ===================================================================

-- supabase/migrations/403_crm_schema.sql
--
-- The Stakeholder CRM (src/components/crm/CRMPage.tsx) had no backing
-- tables at all -- src/lib/crm/crm-service.ts read/wrote exclusively to
-- browser localStorage (contacts, deals, interactions, campaigns, quotes),
-- and the one mounted backend router (backend/routes/crm.js) was a
-- separate, unauthenticated, in-memory-array implementation that the
-- frontend never actually called for CRUD. Every "Contact Registered" /
-- "Deal Created" toast implied a real saved business record, but nothing
-- was ever persisted server-side, visible on another device, or isolated
-- per business. This migration adds real tables, scoped and isolated the
-- same way businesses/onboarding_progress already are (see
-- 402_fix_business_ownership.sql): every row belongs to a business_id,
-- and RLS only lets a business's own owner (auth.uid() = businesses.user_id)
-- see or touch its rows.

CREATE TABLE IF NOT EXISTS crm_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  company_name TEXT,
  role TEXT,
  type TEXT NOT NULL DEFAULT 'retail_customer'
    CHECK (type IN ('retail_customer', 'wholesale_client', 'supplier', 'partner', 'funder')),
  email TEXT,
  phone TEXT NOT NULL,
  whatsapp TEXT,
  address TEXT,
  township TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT 'lead'
    CHECK (stage IN ('lead', 'contacted', 'nurturing', 'verified', 'active_client', 'vip_client', 'at_risk', 'churned')),
  lead_score INTEGER NOT NULL DEFAULT 50 CHECK (lead_score BETWEEN 0 AND 100),
  tags TEXT[] NOT NULL DEFAULT '{}',
  notes JSONB NOT NULL DEFAULT '[]',
  total_purchases NUMERIC(12,2) NOT NULL DEFAULT 0,
  order_count INTEGER NOT NULL DEFAULT 0,
  last_interaction_date TIMESTAMPTZ,
  popia_consent BOOLEAN NOT NULL DEFAULT false,
  consent_date TIMESTAMPTZ,
  preferred_channel TEXT NOT NULL DEFAULT 'whatsapp',
  credit_limit NUMERIC(12,2),
  outstanding_balance NUMERIC(12,2),
  -- Populated only on demand (a real Gemini call, see backend/routes/crm.js
  -- POST /contacts/:id/ai-recommendation) rather than shipped as static
  -- seed text pretending to be a live AI recommendation.
  ai_recommendation TEXT,
  ai_recommendation_generated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_crm_contacts_business ON crm_contacts(business_id);

CREATE TABLE IF NOT EXISTS crm_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES crm_contacts(id) ON DELETE SET NULL,
  contact_name TEXT,
  contact_phone TEXT,
  company_name TEXT,
  title TEXT NOT NULL,
  value NUMERIC(12,2) NOT NULL DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'prospecting'
    CHECK (stage IN ('prospecting', 'qualification', 'proposal_quote', 'negotiation', 'closed_won', 'closed_lost', 'invoiced', 'paid')),
  probability INTEGER NOT NULL DEFAULT 50 CHECK (probability BETWEEN 0 AND 100),
  expected_close_date DATE,
  products JSONB NOT NULL DEFAULT '[]',
  payment_terms TEXT NOT NULL DEFAULT 'cod',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_deals_business ON crm_deals(business_id);
CREATE INDEX IF NOT EXISTS idx_crm_deals_contact ON crm_deals(contact_id);

CREATE TABLE IF NOT EXISTS crm_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES crm_contacts(id) ON DELETE CASCADE,
  contact_name TEXT,
  type TEXT NOT NULL,
  summary TEXT NOT NULL,
  details TEXT,
  "timestamp" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  staff_name TEXT,
  outcome TEXT,
  value NUMERIC(12,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_interactions_business ON crm_interactions(business_id);
CREATE INDEX IF NOT EXISTS idx_crm_interactions_contact ON crm_interactions(contact_id);

CREATE TABLE IF NOT EXISTS crm_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'sms', 'email')),
  target_segment TEXT NOT NULL DEFAULT 'all',
  template_id TEXT,
  content TEXT NOT NULL,
  total_recipients INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  opted_out_count INTEGER NOT NULL DEFAULT 0,
  -- Real reply/engagement attribution would need inbound-message
  -- correlation this app doesn't have yet -- left at 0 rather than a
  -- fabricated percentage (see backend/routes/crm.js POST /outreach/send).
  response_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'completed', 'failed')),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_campaigns_business ON crm_campaigns(business_id);

CREATE TABLE IF NOT EXISTS crm_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  quote_number TEXT NOT NULL,
  contact_id UUID REFERENCES crm_contacts(id) ON DELETE SET NULL,
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  issue_date DATE,
  expiry_date DATE,
  items JSONB NOT NULL DEFAULT '[]',
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  vat NUMERIC(12,2) NOT NULL DEFAULT 0,
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'sent', 'accepted', 'declined', 'converted_invoice')),
  terms TEXT,
  payment_bank TEXT,
  bank_account_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crm_quotes_business ON crm_quotes(business_id);

-- RLS: same owner-via-business pattern as 402_fix_business_ownership.sql.
-- A caller only sees/touches CRM rows for a business they themselves own;
-- the backend's service-role client (backend/shared.js) bypasses this for
-- the ownership-verifying queries it does before every write.
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['crm_contacts', 'crm_deals', 'crm_interactions', 'crm_campaigns', 'crm_quotes']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "%s_owner_all" ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "%s_owner_all" ON %I FOR ALL USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())) WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))',
      tbl, tbl
    );

    EXECUTE format('DROP POLICY IF EXISTS "%s_service_role_all" ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "%s_service_role_all" ON %I FOR ALL TO service_role USING (true) WITH CHECK (true)',
      tbl, tbl
    );
  END LOOP;
END $$;

-- ===================================================================
-- FILE: 404_protect_trust_score.sql
-- ===================================================================

-- supabase/migrations/404_protect_trust_score.sql
--
-- No prior migration ever adds a trust_score (or trustScore) column to
-- businesses -- grep across supabase/migrations/*.sql for
-- "ALTER TABLE businesses ADD COLUMN" confirms it. Yet dozens of backend
-- routes (banking.js, business.js, trust/scoring.js, and the
-- calculate_trust_score_v2/refresh_all_trust_scores() functions in
-- 014_trust_score_algorithm.sql itself) read/write businesses.trust_score
-- as if it already existed, almost always as a *pair* --
-- `{ trust_score: x, trustScore: x }` in the same update call. Per
-- PostgREST's behavior (already hit once this session, see
-- 402_fix_business_ownership.sql), an UPDATE payload containing ANY
-- unknown column is rejected for the whole request -- so if trustScore
-- was never a real column, every one of those dual-write calls has always
-- failed outright, meaning trust score changes may never have actually
-- persisted via Supabase anywhere in this app. Adding both, idempotently,
-- since removing the dozens of call sites that assume they exist is a
-- much larger and riskier change than finally creating the columns they
-- were always written for.
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS trust_score INTEGER DEFAULT 0 CHECK (trust_score >= 0 AND trust_score <= 100),
  ADD COLUMN IF NOT EXISTS "trustScore" INTEGER DEFAULT 0 CHECK ("trustScore" >= 0 AND "trustScore" <= 100),
  ADD COLUMN IF NOT EXISTS trust_level TEXT,
  ADD COLUMN IF NOT EXISTS trust_score_updated_at TIMESTAMPTZ;
--
-- businesses_owner_update (402_fix_business_ownership.sql) lets a business
-- owner UPDATE any column on their own row -- RLS in Postgres only scopes
-- WHICH ROWS a policy applies to, not which columns, so nothing stops a
-- caller from opening devtools and running
-- `supabase.from('businesses').update({ trust_score: 1000 }).eq('id', myId)`
-- directly against the client-side Supabase SDK. This was already being
-- exploited unintentionally by the app's OWN frontend code (several
-- src/lib/*/*.ts files write `trustScore`/`trust_score` directly as a
-- "client-side cache" after a real backend call, completely bypassing
-- whatever the backend actually decided -- see
-- src/lib/banking/BankVerificationService.ts). Since trust_score is the
-- central number funding decisions are based on throughout this app, it
-- needs to be unforgeable from the client regardless of which route or
-- component might attempt it, not patched one call site at a time.
--
-- This trigger silently reverts any attempted change to trust_score/
-- trustScore unless the write comes from the service-role Postgres
-- connection (which backend/shared.js uses, and which already bypasses
-- RLS entirely) -- so legitimate server-side score updates keep working,
-- and any other column in the same UPDATE still goes through normally.
CREATE OR REPLACE FUNCTION protect_trust_score_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('role', true) IS DISTINCT FROM 'service_role' THEN
    NEW.trust_score := OLD.trust_score;
    NEW."trustScore" := OLD."trustScore";
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_trust_score ON businesses;
CREATE TRIGGER trg_protect_trust_score
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION protect_trust_score_columns();

-- ===================================================================
-- FILE: 405_fix_rls_gaps.sql
-- ===================================================================

-- supabase/migrations/405_fix_rls_gaps.sql
-- Fixes three RLS gaps found in a full-system audit:
--
-- 1. onboarding_progress (038_onboarding_schema.sql) was created with
--    `FOR ALL TO authenticated USING (true) WITH CHECK (true)` -- any
--    logged-in user could read or overwrite ANY other business's
--    onboarding step status/answers directly via the Supabase REST API,
--    completely undermining the ownership checks backend/routes/onboarding.js
--    adds on top.
--
-- 2. kazang_merchants / kazang_transactions / kazang_wallets /
--    kazang_daily_summary (200_kazang_integration.sql) compare
--    `business_id = auth.uid()`, but business_id is a businesses-table UUID,
--    not the signed-in user's own auth UID (contrast with the correct
--    `business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())`
--    pattern used everywhere else, e.g. 403_crm_schema.sql). These policies
--    can never match a real row, so a business owner can't see their own
--    Kazang data via a direct Supabase query, and (worse) there was no
--    service-role policy on kazang_daily_summary at all.
--
-- 3. gemini_indexed_files / gemini_searches / gemini_qa
--    (304_gemini_file_search.sql) were created with RLS never enabled --
--    any authenticated caller could read or write any other business's
--    indexed documents, searches, and Q&A history directly.

-- 1. onboarding_progress: scope to the caller's own business.
DROP POLICY IF EXISTS "Allow authenticated users access to onboarding progress" ON onboarding_progress;

CREATE POLICY "onboarding_progress_owner_all" ON onboarding_progress
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "onboarding_progress_service_role_all" ON onboarding_progress
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 2. Kazang tables: fix the business_id = auth.uid() comparison.
DROP POLICY IF EXISTS "Business can view own merchants" ON kazang_merchants;
CREATE POLICY "Business can view own merchants" ON kazang_merchants
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Business can view own transactions" ON kazang_transactions;
CREATE POLICY "Business can view own transactions" ON kazang_transactions
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Business can view own wallet" ON kazang_wallets;
CREATE POLICY "Business can view own wallet" ON kazang_wallets
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Business can view own summary" ON kazang_daily_summary;
CREATE POLICY "Business can view own summary" ON kazang_daily_summary
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- kazang_daily_summary had RLS enabled with no service-role policy at all,
-- so the backend's own writes (via calculate_kazang_daily_summary / the
-- upsert in completeKazangTransaction) had no explicit grant.
CREATE POLICY "Service role can manage summary" ON kazang_daily_summary
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 3. Gemini file-search tables: enable RLS, scope reads/writes to the
-- caller's own business, and let the service-role backend manage all rows.
ALTER TABLE gemini_indexed_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE gemini_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE gemini_qa ENABLE ROW LEVEL SECURITY;

CREATE POLICY "gemini_indexed_files_owner_all" ON gemini_indexed_files
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
CREATE POLICY "gemini_indexed_files_service_role_all" ON gemini_indexed_files
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "gemini_searches_owner_all" ON gemini_searches
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
CREATE POLICY "gemini_searches_service_role_all" ON gemini_searches
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "gemini_qa_owner_all" ON gemini_qa
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
CREATE POLICY "gemini_qa_service_role_all" ON gemini_qa
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 406_ledger_entries.sql
-- ===================================================================

-- supabase/migrations/406_ledger_entries.sql
-- backend/routes/business.js (POST/GET /ledger) has always read and written
-- a `ledger_entries` table that was never created in any prior migration --
-- the insert silently fails (caught and logged as a warning) while the route
-- still responds with a "recorded" success, so ledger data only ever
-- persisted to an in-memory Map backed by a local JSON file, lost on
-- redeploy and not shared across instances. This creates the real table.

CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  type TEXT NOT NULL,
  description TEXT,
  category TEXT,
  payment_method TEXT,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  trust_points_gained INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_business ON ledger_entries(business_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_date ON ledger_entries(date);

ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ledger_entries_owner_all" ON ledger_entries
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "ledger_entries_service_role_all" ON ledger_entries
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 407_certificate_issuance_hardening.sql
-- ===================================================================

-- supabase/migrations/407_certificate_issuance_hardening.sql
--
-- Certificate issuance is being moved end-to-end onto a real payment
-- integration (Payfast) and a service-role-only backend route
-- (backend/routes/certificates.js). This migration closes the gaps that
-- would otherwise undermine that:
--
-- 1. `businesses.certification_level` has never actually existed as a
--    column -- CertificateEngine.updatePublicProfile() has always sent
--    `.update({ certification_level: level })` against a real Supabase
--    project, which PostgREST rejects outright for referencing an unknown
--    column, so a business's displayed certification level has never
--    actually persisted anywhere real. Adding it for real.
-- 2. Even with that column added, `businesses_owner_update`
--    (402_fix_business_ownership.sql) lets an authenticated owner update
--    ANY column on their own row, including certification_level --
--    exactly the class of bug 404_protect_trust_score.sql already fixed
--    for trust_score. The same client-side exploit applies here: anyone
--    could run `supabase.from('businesses').update({certification_level:
--    'elite'}).eq('id', myId)` directly and claim Elite status with no
--    certificate ever issued. Protect it the same way.
-- 3. `certifications` and `badges` both have RLS *enabled*
--    (010_enforce_rls.sql) but were never given a single policy -- with
--    zero policies, every role except service_role/superuser is denied
--    ALL access, not just writes. That means CertificateEngine's own
--    client-side inserts have always been rejected by RLS against a real
--    project (silently, since the insert's error was never checked), and
--    the public "Verify Business" flow could never actually read a
--    certificate by its verification hash either. Real policies: anyone
--    can read (certificates are meant to be publicly verifiable by
--    funders/customers via QR code), only service_role can write.
-- 4. `certificate_purchases` tracks the Payfast payment lifecycle for a
--    paid certification tier so the ITN webhook has something durable and
--    idempotent to confirm against.
-- 5. `wallet_transactions` -- read/written by several revenue features
--    (WalletEngine, the old client-side CertificationRevenue) -- has never
--    existed as a real table either, so the certification fee debit record
--    the ITN handler writes on a confirmed payment has never actually
--    persisted anywhere real. Creating a real table for it.
--
-- NOTE (historical): this migration originally left a note here that
-- agency_partners/agency_commissions didn't exist yet, and that the ITN
-- handler's best-effort agency-commission crediting therefore stayed inert.
-- 409_agency_partners_and_referrals.sql has since created a real
-- agency_partners table for the separate, properly-designed referral/agency
-- network (src/lib/partners/AgencyDistribution.ts, backend/routes/
-- partners.js) -- backend/routes/certificates.js's ITN handler no longer
-- attempts to write to it (that dead code used the wrong column semantics
-- and trusted an unverified client-supplied agencyId); see that file's
-- comments.

ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS certification_level TEXT;

CREATE OR REPLACE FUNCTION protect_certification_level_column()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('role', true) IS DISTINCT FROM 'service_role' THEN
    NEW.certification_level := OLD.certification_level;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_certification_level ON businesses;
CREATE TRIGGER trg_protect_certification_level
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION protect_certification_level_column();

-- Certifications: publicly readable (verification is the whole point),
-- writable only by the backend's service-role connection.
DROP POLICY IF EXISTS "certifications_public_select" ON certifications;
CREATE POLICY "certifications_public_select" ON certifications
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "certifications_service_role_all" ON certifications;
CREATE POLICY "certifications_service_role_all" ON certifications
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Badges: same shape -- embeddable badges are fetched from public sites.
DROP POLICY IF EXISTS "badges_public_select" ON badges;
CREATE POLICY "badges_public_select" ON badges
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "badges_service_role_all" ON badges;
CREATE POLICY "badges_service_role_all" ON badges
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS certificate_purchases (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('member', 'verified', 'trusted', 'elite')),
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  gateway TEXT NOT NULL DEFAULT 'payfast',
  gateway_reference TEXT,
  agency_id TEXT,
  agency_commission NUMERIC(12,2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_certificate_purchases_business ON certificate_purchases(business_id);
CREATE INDEX IF NOT EXISTS idx_certificate_purchases_status ON certificate_purchases(status);

ALTER TABLE certificate_purchases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "certificate_purchases_owner_select" ON certificate_purchases;
CREATE POLICY "certificate_purchases_owner_select" ON certificate_purchases
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "certificate_purchases_service_role_all" ON certificate_purchases;
CREATE POLICY "certificate_purchases_service_role_all" ON certificate_purchases
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('debit', 'credit')),
  category TEXT,
  status TEXT NOT NULL DEFAULT 'cleared',
  reference TEXT,
  description TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wallet_transactions_business ON wallet_transactions(business_id);

ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wallet_transactions_owner_select" ON wallet_transactions;
CREATE POLICY "wallet_transactions_owner_select" ON wallet_transactions
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "wallet_transactions_service_role_all" ON wallet_transactions;
CREATE POLICY "wallet_transactions_service_role_all" ON wallet_transactions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 408_funding_real_tables_and_disbursement.sql
-- ===================================================================

-- supabase/migrations/408_funding_real_tables_and_disbursement.sql
--
-- The entire client-side funding/loan vertical (src/lib/funders/
-- ApplicationProcessor.ts, src/components/funding/FunderHub.tsx) has never
-- been able to persist anything against a real Supabase project:
--
-- 1. funder_profiles, funding_applications and funder_transactions are all
--    read/written by ApplicationProcessor.ts, but NONE of them were ever
--    created by any prior migration (grep confirms no CREATE TABLE for any
--    of the three). 004_tenant_isolation.sql and 010_enforce_rls.sql both
--    enabled RLS and added a policy for a `funding_applications` table that
--    did not exist yet, which is harmless until the table exists -- as of
--    this migration, it does.
-- 2. That existing funding_applications RLS policy
--    (rls_tenant_funding_applications) uses the same broken pattern already
--    fixed for `businesses` in 402_fix_business_ownership.sql:
--    `tenant_id = NULLIF(current_setting('app.current_tenant', true), '')`
--    with nothing in the live app ever calling set_tenant_context(), so
--    current_setting(...) returns NULL and the comparison is never true --
--    this denies ALL access to authenticated/anon, not just enforces
--    isolation. Replacing it with a real owner-based policy.
-- 3. businesses.funding_received/fundingReceived has never existed as a
--    real column either (same class of bug as certification_level in
--    407_certificate_issuance_hardening.sql) -- ApplicationProcessor's
--    disburseLoan has always sent an update PostgREST would reject outright
--    for referencing an unknown column. Adding it, and protecting it with
--    the same trigger pattern used for trust_score/certification_level:
--    RLS only controls which ROWS a policy applies to, not which COLUMNS,
--    so a business owner could otherwise self-inflate their own funding
--    total directly via the client SDK.
-- 4. loan_disbursements is new: it tracks the real bank-payment-batch /
--    confirmation workflow that replaces the old fake auto-disbursement.
--    There is no live bank payout API integrated (Payfast/Ozow are
--    collection-only gateways, not payout rails), so real disbursement here
--    means: the backend generates a real, bank-compatible bulk-EFT batch
--    file for the funder's finance team to execute via their own online
--    banking, and only credits business.funding_received /
--    funder_profiles.total_disbursed once an admin confirms the payment
--    with a real bank reference number -- never on generation alone.

CREATE TABLE IF NOT EXISTS funder_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('micro_lender', 'bank', 'dfi', 'impact_fund', 'corporate')),
  registration_number TEXT,
  ncr_registration TEXT,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  min_loan NUMERIC(12,2) DEFAULT 0,
  max_loan NUMERIC(12,2) DEFAULT 0,
  interest_rate_min NUMERIC(5,2) DEFAULT 0,
  interest_rate_max NUMERIC(5,2) DEFAULT 0,
  term_min INTEGER DEFAULT 0,
  term_max INTEGER DEFAULT 0,
  preferred_sectors TEXT[] DEFAULT '{}',
  preferred_locations TEXT[] DEFAULT '{}',
  kyc_status TEXT DEFAULT 'pending' CHECK (kyc_status IN ('pending', 'verified', 'failed')),
  agreement_signed BOOLEAN DEFAULT false,
  subscription_active BOOLEAN DEFAULT false,
  subscription_end_date DATE,
  applications_received INTEGER DEFAULT 0,
  applications_approved INTEGER DEFAULT 0,
  total_disbursed NUMERIC(14,2) DEFAULT 0,
  default_rate NUMERIC(5,2) DEFAULT 0,
  avg_response_time NUMERIC(6,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP POLICY IF EXISTS rls_tenant_funding_applications ON public.funding_applications;

CREATE TABLE IF NOT EXISTS funding_applications (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  business_name TEXT,
  funder_id TEXT REFERENCES funder_profiles(id),
  amount NUMERIC(12,2) NOT NULL,
  term_months INTEGER NOT NULL,
  interest_rate NUMERIC(5,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'disbursed')),
  business_snapshot JSONB DEFAULT '{}'::jsonb,
  funder_decision JSONB,
  repayment_schedule JSONB,
  next_payment_date DATE,
  total_remaining NUMERIC(12,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS funder_transactions (
  id TEXT PRIMARY KEY,
  funder_id TEXT NOT NULL REFERENCES funder_profiles(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('success_fee', 'subscription', 'other')),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loan_disbursements (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES funding_applications(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  funder_id TEXT REFERENCES funder_profiles(id),
  amount NUMERIC(12,2) NOT NULL,
  beneficiary_name TEXT NOT NULL,
  beneficiary_bank TEXT,
  beneficiary_account_number TEXT,
  beneficiary_branch_code TEXT,
  batch_reference TEXT NOT NULL,
  batch_generated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'pending_confirmation' CHECK (status IN ('pending_confirmation', 'confirmed', 'cancelled')),
  bank_confirmation_reference TEXT,
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_funding_applications_business ON funding_applications(business_id);
CREATE INDEX IF NOT EXISTS idx_funding_applications_funder ON funding_applications(funder_id);
CREATE INDEX IF NOT EXISTS idx_funder_transactions_funder ON funder_transactions(funder_id);
CREATE INDEX IF NOT EXISTS idx_loan_disbursements_application ON loan_disbursements(application_id);
CREATE INDEX IF NOT EXISTS idx_loan_disbursements_business ON loan_disbursements(business_id);
CREATE INDEX IF NOT EXISTS idx_loan_disbursements_status ON loan_disbursements(status);

ALTER TABLE funder_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE funder_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_disbursements ENABLE ROW LEVEL SECURITY;

-- funder_profiles: the funder directory is meant to be browsable by any
-- signed-in trader deciding who to apply to; there is no real funder-user
-- identity mapping yet (no user_id column), so writes are service-role only
-- until that exists -- a known, separate gap, not one this migration solves.
DROP POLICY IF EXISTS "funder_profiles_authenticated_select" ON funder_profiles;
CREATE POLICY "funder_profiles_authenticated_select" ON funder_profiles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "funder_profiles_service_role_all" ON funder_profiles;
CREATE POLICY "funder_profiles_service_role_all" ON funder_profiles
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "funding_applications_owner_select" ON funding_applications;
CREATE POLICY "funding_applications_owner_select" ON funding_applications
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "funding_applications_owner_insert" ON funding_applications;
CREATE POLICY "funding_applications_owner_insert" ON funding_applications
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "funding_applications_service_role_all" ON funding_applications;
CREATE POLICY "funding_applications_service_role_all" ON funding_applications
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "funder_transactions_service_role_all" ON funder_transactions;
CREATE POLICY "funder_transactions_service_role_all" ON funder_transactions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "loan_disbursements_owner_select" ON loan_disbursements;
CREATE POLICY "loan_disbursements_owner_select" ON loan_disbursements
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "loan_disbursements_service_role_all" ON loan_disbursements;
CREATE POLICY "loan_disbursements_service_role_all" ON loan_disbursements
  FOR ALL TO service_role USING (true) WITH CHECK (true);

ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS funding_received NUMERIC(14,2) DEFAULT 0;

CREATE OR REPLACE FUNCTION protect_funding_received_column()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('role', true) IS DISTINCT FROM 'service_role' THEN
    NEW.funding_received := OLD.funding_received;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_funding_received ON businesses;
CREATE TRIGGER trg_protect_funding_received
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION protect_funding_received_column();

-- ===================================================================
-- FILE: 409_agency_partners_and_referrals.sql
-- ===================================================================

-- supabase/migrations/409_agency_partners_and_referrals.sql
--
-- The referral/agency commission vertical (src/lib/partners/
-- AgencyDistribution.ts, src/components/partners/PartnerPortal.tsx) has
-- never been able to persist anything against a real Supabase project:
--
-- 1. agency_partners, partner_referrals were read/written directly but
--    NEVER created by any prior migration (grep confirms no CREATE TABLE
--    for either). The code compensated by silently self-seeding
--    hardcoded demo data into these (nonexistent, then real-but-empty)
--    tables on every cold read -- an anti-pattern that would otherwise
--    plant fake partners/referrals into a real production database.
-- 2. processReferral() used to create a brand-new `businesses` row
--    directly from unverified, partner-submitted form data -- with no
--    owning user account (businesses.user_id is NOT NULL, so this could
--    never have worked against the real schema anyway) and no
--    verification step. This migration's referral row instead stores the
--    submission as unverified metadata; a real business_id is only
--    attached once an admin confirms a real, independently-registered
--    business (its own signup, its own user_id) actually corresponds to
--    the referral.
-- 3. There was no real payout rail for commission, same gap already
--    solved for loans in 408_funding_real_tables_and_disbursement.sql:
--    agency_commission_payouts follows the identical bank-batch-CSV +
--    confirmed-bank-reference pattern.

CREATE TABLE IF NOT EXISTS agency_partners (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('sefa', 'nyda', 'seda', 'dti', 'municipality')),
  region TEXT,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  api_key TEXT,
  webhook_url TEXT,
  commission NUMERIC(10,2) NOT NULL DEFAULT 0,
  monthly_minimum INTEGER NOT NULL DEFAULT 0,
  can_onboard BOOLEAN NOT NULL DEFAULT true,
  can_view_reports BOOLEAN NOT NULL DEFAULT true,
  can_refer BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('active', 'inactive', 'pending')),
  bank_account_number TEXT,
  bank_name TEXT,
  bank_branch_code TEXT,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  last_active TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_commission_payouts (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES agency_partners(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  referral_ids TEXT[] NOT NULL DEFAULT '{}',
  beneficiary_name TEXT NOT NULL,
  beneficiary_bank TEXT,
  beneficiary_account_number TEXT,
  beneficiary_branch_code TEXT,
  batch_reference TEXT NOT NULL,
  batch_generated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'pending_confirmation' CHECK (status IN ('pending_confirmation', 'confirmed', 'cancelled')),
  bank_confirmation_reference TEXT,
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partner_referrals (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES agency_partners(id) ON DELETE CASCADE,
  business_id UUID REFERENCES businesses(id) ON DELETE SET NULL,
  submitted_business_name TEXT NOT NULL,
  submitted_owner_name TEXT,
  submitted_location TEXT,
  submitted_employees INTEGER,
  submitted_revenue NUMERIC(12,2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'onboarded', 'funded', 'rejected')),
  commission NUMERIC(10,2) NOT NULL DEFAULT 0,
  rejection_reason TEXT,
  submitted_by UUID REFERENCES auth.users(id),
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  commission_payout_id TEXT REFERENCES agency_commission_payouts(id) ON DELETE SET NULL,
  referred_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_referrals_partner ON partner_referrals(partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_business ON partner_referrals(business_id);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_status ON partner_referrals(status);
CREATE INDEX IF NOT EXISTS idx_agency_commission_payouts_partner ON agency_commission_payouts(partner_id);

ALTER TABLE agency_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_commission_payouts ENABLE ROW LEVEL SECURITY;

-- agency_partners: the partner directory is browsable by any signed-in
-- user (same posture as funder_profiles in 408) -- there is no real
-- partner-user identity mapping yet (no user_id column on this table), so
-- writes are service-role only (via backend admin-gated routes) until
-- that exists. A known, separate gap, not one this migration solves.
DROP POLICY IF EXISTS "agency_partners_authenticated_select" ON agency_partners;
CREATE POLICY "agency_partners_authenticated_select" ON agency_partners
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "agency_partners_service_role_all" ON agency_partners;
CREATE POLICY "agency_partners_service_role_all" ON agency_partners
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- partner_referrals: any signed-in user can browse the pipeline (matches
-- the existing PartnerPortal UI, which has no partner-specific login) and
-- can submit a new referral for themselves, but can only ever insert a
-- 'pending' row with no business_id/verification fields set -- the actual
-- pending -> onboarded/funded/rejected transition (and attaching a real,
-- independently-registered business_id) is service-role only, done by the
-- admin-gated verify/reject backend routes.
DROP POLICY IF EXISTS "partner_referrals_authenticated_select" ON partner_referrals;
CREATE POLICY "partner_referrals_authenticated_select" ON partner_referrals
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "partner_referrals_authenticated_insert" ON partner_referrals;
CREATE POLICY "partner_referrals_authenticated_insert" ON partner_referrals
  FOR INSERT TO authenticated
  WITH CHECK (
    submitted_by = auth.uid()
    AND status = 'pending'
    AND business_id IS NULL
    AND verified_by IS NULL
    AND commission_payout_id IS NULL
  );

DROP POLICY IF EXISTS "partner_referrals_service_role_all" ON partner_referrals;
CREATE POLICY "partner_referrals_service_role_all" ON partner_referrals
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- agency_commission_payouts: money-moving records -- service-role only,
-- same posture as funder_transactions/loan_disbursements in 408.
DROP POLICY IF EXISTS "agency_commission_payouts_service_role_all" ON agency_commission_payouts;
CREATE POLICY "agency_commission_payouts_service_role_all" ON agency_commission_payouts
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 410_pos_gateway_payments.sql
-- ===================================================================

-- supabase/migrations/410_pos_gateway_payments.sql
--
-- The POS (src/lib/commerce/POSEngine.ts) has always been a purely local,
-- device-only ledger: transactions live in localStorage only, and 'card'/
-- 'mobile' sales are marked 'completed' the instant the trader records them
-- on the honest assumption that settlement already happened on some channel
-- outside this app (their own physical card machine, or a mobile money
-- app). That's a legitimate model for a trader who already owns a card
-- machine, but it gives no path for a trader who does NOT have one to
-- accept a real card/mobile payment through this app itself.
--
-- pos_gateway_payments tracks the one new real payment rail this adds: a
-- Payfast-backed "Pay by Link/QR" checkout (the same integration already
-- proven end-to-end for certificate purchases in
-- 407_certificate_issuance_hardening.sql), keyed to the POS's own
-- client-side transaction id so the local ledger and the real,
-- webhook-confirmed payment status can be reconciled.

CREATE TABLE IF NOT EXISTS pos_gateway_payments (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  local_transaction_id TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  gateway TEXT NOT NULL DEFAULT 'payfast',
  gateway_reference TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_pos_gateway_payments_business ON pos_gateway_payments(business_id);
CREATE INDEX IF NOT EXISTS idx_pos_gateway_payments_local_tx ON pos_gateway_payments(local_transaction_id);
CREATE INDEX IF NOT EXISTS idx_pos_gateway_payments_status ON pos_gateway_payments(status);

ALTER TABLE pos_gateway_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pos_gateway_payments_owner_select" ON pos_gateway_payments;
CREATE POLICY "pos_gateway_payments_owner_select" ON pos_gateway_payments
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "pos_gateway_payments_service_role_all" ON pos_gateway_payments;
CREATE POLICY "pos_gateway_payments_service_role_all" ON pos_gateway_payments
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 412_investor_commitments_and_impact_warehouse_fix.sql
-- ===================================================================

-- supabase/migrations/412_investor_commitments_and_impact_warehouse_fix.sql
--
-- 1. Fixes 005_impact_warehouse.sql, which has never actually applied
--    successfully against a real Postgres database:
--    a. fact_business_funding.funder_id was `UUID REFERENCES funders(id)`
--       -- no `funders` table has ever existed anywhere in this schema
--       (funder_profiles, created later in 408_funding_real_tables_and_
--       disbursement.sql, uses TEXT ids, not UUID). A CREATE TABLE with an
--       FK to a nonexistent table fails outright, which (migrations
--       normally running as one transaction per file) would have rolled
--       back the entire 005 migration -- meaning none of its tables/views
--       have ever really existed in a real project.
--    b. investor_impact_summary selected `amount`/`status` FROM
--       fact_business_registrations, which has neither column -- those
--       belong to fact_business_funding, a different table with no JOIN
--       between them. This view definition could never have been created
--       successfully either.
--    Both are fixed here (funder_id -> TEXT REFERENCES funder_profiles,
--    and the view rewritten with a real JOIN), and every fact table is
--    recreated with IF NOT EXISTS since 005 never durably created them.
--
-- 2. Adds investor_commitments: the real capital-commitment rail this
--    vertical was missing entirely -- there was no way for an investor to
--    express real interest in funding a specific business, and no way for
--    that interest to ever become a real, ledgered capital inflow. Same
--    two-phase pattern as loan_disbursements: an investor's commitment
--    starts 'pending' (an expression of interest, not money), and only a
--    real bank reference an admin confirms after the wire actually clears
--    credits businesses.funding_received and records a real
--    fact_business_funding event -- never on submission alone.

CREATE TABLE IF NOT EXISTS fact_business_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  registration_date DATE,
  registration_type TEXT,
  tier_at_registration TEXT,
  source TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fact_business_funding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  funder_id TEXT REFERENCES funder_profiles(id),
  investor_commitment_id TEXT,
  application_date DATE,
  approval_date DATE,
  amount DECIMAL(12,2),
  status TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- If 005 partially applied in some environment with the old broken FK,
-- this brings it in line for anyone upgrading in place.
ALTER TABLE fact_business_funding DROP CONSTRAINT IF EXISTS fact_business_funding_funder_id_fkey;
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'fact_business_funding' AND column_name = 'funder_id' AND data_type = 'uuid'
  ) THEN
    ALTER TABLE fact_business_funding ALTER COLUMN funder_id TYPE TEXT;
  END IF;
END $$;
ALTER TABLE fact_business_funding
  ADD CONSTRAINT fact_business_funding_funder_id_fkey
  FOREIGN KEY (funder_id) REFERENCES funder_profiles(id);
ALTER TABLE fact_business_funding
  ADD COLUMN IF NOT EXISTS investor_commitment_id TEXT;

CREATE TABLE IF NOT EXISTS fact_jobs_created (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  job_title TEXT,
  employment_type TEXT,
  start_date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fact_sales_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  transaction_date DATE,
  amount DECIMAL(12,2),
  product_category TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fact_compliance_completed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  compliance_type TEXT,
  completion_date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Rewritten with a real LEFT JOIN between registrations and funding,
-- rather than selecting funding's own columns FROM the registrations
-- table with no join at all (which could never have worked).
CREATE OR REPLACE VIEW investor_impact_summary AS
SELECT
  COUNT(DISTINCT r.business_id) AS total_businesses,
  COUNT(DISTINCT CASE WHEN r.registration_date >= NOW() - INTERVAL '30 days' THEN r.business_id END) AS new_businesses_30d,
  COALESCE((SELECT SUM(amount) FROM fact_business_funding WHERE status = 'approved'), 0) AS total_funding_unlocked,
  COALESCE((SELECT COUNT(DISTINCT business_id) FROM fact_business_funding WHERE status = 'approved'), 0) AS businesses_funded,
  (SELECT COUNT(*) FROM fact_jobs_created) AS jobs_created,
  (SELECT COUNT(*) FROM fact_compliance_completed) AS compliance_achieved,
  NOW() AS snapshot_date
FROM fact_business_registrations r;

CREATE TABLE IF NOT EXISTS public.impact_warehouse_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    region_smme_boundary VARCHAR(100) NOT NULL,
    sector_classification VARCHAR(50) NOT NULL,
    aggregated_monetary_delta NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    logged_timestamp TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.impact_warehouse_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Institutions can view fully anonymized economic trends" ON public.impact_warehouse_logs;
CREATE POLICY "Institutions can view fully anonymized economic trends"
ON public.impact_warehouse_logs
FOR SELECT
USING (
    auth.role() = 'authenticated' AND
    ((auth.jwt() -> 'user_metadata' ->> 'platform_role') IN ('FUNDER', 'MUNICIPALITY_ADMIN'))
);

-- Real capital-commitment rail.
CREATE TABLE IF NOT EXISTS investor_commitments (
  id TEXT PRIMARY KEY,
  business_id UUID REFERENCES businesses(id) ON DELETE SET NULL,
  investor_name TEXT NOT NULL,
  investor_email TEXT NOT NULL,
  investor_company TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL,
  instrument TEXT NOT NULL DEFAULT 'equity' CHECK (instrument IN ('equity', 'debt', 'revenue_share')),
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'declined', 'cancelled')),
  bank_confirmation_reference TEXT,
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  decline_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_investor_commitments_business ON investor_commitments(business_id);
CREATE INDEX IF NOT EXISTS idx_investor_commitments_status ON investor_commitments(status);

ALTER TABLE investor_commitments ENABLE ROW LEVEL SECURITY;

-- There is no real investor identity/auth system yet (same known,
-- documented gap as funder_profiles/agency_partners) -- submitting an
-- expression of interest is public (mirrors the existing capital
-- introduction request in PublicBusinessProfile.tsx, which already
-- records unmatched interest for manual follow-up rather than pretending
-- to auto-contact anyone). Reading and confirming is service-role only via
-- the admin-gated backend route.
DROP POLICY IF EXISTS "investor_commitments_service_role_all" ON investor_commitments;
CREATE POLICY "investor_commitments_service_role_all" ON investor_commitments
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 413_journey_engine_real_tables.sql
-- ===================================================================

-- supabase/migrations/413_journey_engine_real_tables.sql
--
-- src/lib/onboarding/AutomatedJourneyEngine.ts (the "Automated Onboarding
-- Journey" a business owner can run from MobileDashboard) writes to
-- supplier_invitations, funding_eligibility and renewal_reminders -- none of
-- which any prior migration ever created. Against a real Supabase project
-- every one of those inserts would return a "relation does not exist"
-- error, but the engine never checked the returned `error` field, so each
-- step was still reported to the user as "completed" with fabricated
-- summary data even though nothing was ever persisted. Creating the real
-- tables here; the engine itself is being fixed separately to actually
-- check for write errors instead of ignoring them.

CREATE TABLE IF NOT EXISTS supplier_invitations (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  pool_name TEXT NOT NULL,
  supplier_name TEXT NOT NULL,
  discount_rate TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS funding_eligibility (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  eligible BOOLEAN NOT NULL DEFAULT false,
  max_limit NUMERIC(12,2) DEFAULT 0,
  programs TEXT[] DEFAULT '{}',
  evaluated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS renewal_reminders (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'sent', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AutomatedJourneyEngine's step 9 also updates businesses.investor_visible /
-- visible_in_matching, neither of which any prior migration added either.
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS investor_visible BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS visible_in_matching BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_supplier_invitations_business ON supplier_invitations(business_id);
CREATE INDEX IF NOT EXISTS idx_funding_eligibility_business ON funding_eligibility(business_id);
CREATE INDEX IF NOT EXISTS idx_renewal_reminders_business ON renewal_reminders(business_id);

ALTER TABLE supplier_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_eligibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE renewal_reminders ENABLE ROW LEVEL SECURITY;

-- Owner-based access, matching the funding_applications policy pattern from
-- 408_funding_real_tables_and_disbursement.sql: AutomatedJourneyEngine runs
-- entirely client-side against the caller's own authenticated session, so
-- there is no service-role backend route to gate these writes instead.
DROP POLICY IF EXISTS "supplier_invitations_owner_select" ON supplier_invitations;
CREATE POLICY "supplier_invitations_owner_select" ON supplier_invitations
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "supplier_invitations_owner_insert" ON supplier_invitations;
CREATE POLICY "supplier_invitations_owner_insert" ON supplier_invitations
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "supplier_invitations_service_role_all" ON supplier_invitations;
CREATE POLICY "supplier_invitations_service_role_all" ON supplier_invitations
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "funding_eligibility_owner_select" ON funding_eligibility;
CREATE POLICY "funding_eligibility_owner_select" ON funding_eligibility
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "funding_eligibility_owner_insert" ON funding_eligibility;
CREATE POLICY "funding_eligibility_owner_insert" ON funding_eligibility
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "funding_eligibility_service_role_all" ON funding_eligibility;
CREATE POLICY "funding_eligibility_service_role_all" ON funding_eligibility
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "renewal_reminders_owner_select" ON renewal_reminders;
CREATE POLICY "renewal_reminders_owner_select" ON renewal_reminders
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "renewal_reminders_owner_insert" ON renewal_reminders;
CREATE POLICY "renewal_reminders_owner_insert" ON renewal_reminders
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "renewal_reminders_service_role_all" ON renewal_reminders;
CREATE POLICY "renewal_reminders_service_role_all" ON renewal_reminders
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 414_field_agent_role.sql
-- ===================================================================

-- supabase/migrations/414_field_agent_role.sql
--
-- Field agents (src/components/agent/FieldAgentApp.tsx, the /agent/* route)
-- have never had any real identity: the route is completely unguarded and
-- the UI hardcodes a placeholder name ("Officer Gugulethu"). Every write
-- that route makes -- onboarding a new business, logging a compliance
-- audit -- has therefore either gone nowhere (see the offline-first.ts sync
-- engine, fixed separately) or would be attributable to no one.
--
-- Adding a real 'agent' role to the same profiles.role used everywhere else
-- (007_auth_profiles.sql) rather than inventing a parallel identity system.
-- Like every other role here, it can only be granted out-of-band by the
-- service role (007's REVOKE/GRANT already locks the `role` column out of
-- the self-service profile UPDATE policy) -- a trader cannot self-promote
-- to field agent any more than they can to admin.
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('trader', 'investor', 'municipal', 'admin', 'agent'));

-- backend/routes/business.js's /register (now gated to this new role, see
-- requireFieldAgentRole) records which agent onboarded a given business --
-- real provenance, not fabricated, and useful for the same reason
-- funder_id/confirmed_by are recorded on loan_disbursements.
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS onboarded_by_agent_id UUID REFERENCES auth.users(id);

-- ===================================================================
-- FILE: 415_fix_business_directory_owner_policy.sql
-- ===================================================================

-- supabase/migrations/415_fix_business_directory_owner_policy.sql
--
-- business_directory's "Business owners can manage their listing" policy
-- (028_business_directory.sql) compares business_id -- a business's own
-- UUID -- directly to auth.uid(), the signed-in USER's id. Those are never
-- the same value (same class of bug already fixed for businesses itself in
-- 402_fix_business_ownership.sql), so this policy has never actually let a
-- real business owner manage their own directory listing; it silently
-- denies everyone except service_role/superuser. Comparing through
-- businesses.user_id instead, the same real ownership chain used
-- everywhere else this session.
DROP POLICY IF EXISTS "Business owners can manage their listing" ON business_directory;
CREATE POLICY "Business owners can manage their listing"
  ON business_directory
  FOR ALL
  TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- Same bug, same fix, for the tenant-admin policy on the same table --
-- current_setting('app.current_tenant')/set_tenant_context() is never
-- actually called anywhere in the live app (already established in
-- 402_fix_business_ownership.sql), so this policy has always been dead.
-- Dropping it rather than leaving a non-functional policy that implies a
-- tenant-isolation guarantee this schema doesn't actually enforce.
DROP POLICY IF EXISTS "Tenant admins can manage tenant listings" ON business_directory;

-- ===================================================================
-- FILE: 416_white_label_instances.sql
-- ===================================================================

-- supabase/migrations/416_white_label_instances.sql
--
-- WhiteLabelPlatform.createInstance() (src/lib/white-label/white-label-platform.ts)
-- did zero real work: it returned an in-memory object with a
-- Date.now()-based id and a hardcoded placeholder domain, which vanished
-- the moment the response was discarded. getInstance() was worse -- it
-- ignored the instanceId argument entirely and always returned the same
-- hardcoded object naming a real bank ("Nedbank SMME Portal"), which
-- ObsidianAdminHub.tsx's admin-only "White-Label Enterprise Deployer"
-- button then showed as if a real enterprise tenant had just been
-- provisioned for Nedbank/Absa.
--
-- Real fix: an actual table so "provisioning an instance" leaves a real,
-- queryable record with a real id, and getInstance() reads back what was
-- actually created instead of a fixed bank name. This is an internal
-- admin-tool config store (no client-side Supabase access -- reads/writes
-- only ever happen via the admin-gated backend routes using the
-- service-role client, same posture as agency_commission_payouts in
-- 409_agency_partners_and_referrals.sql), so service_role-only RLS.
CREATE TABLE IF NOT EXISTS white_label_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  brand_color TEXT,
  logo_url TEXT,
  domain TEXT,
  features TEXT[] NOT NULL DEFAULT ARRAY['trust_score', 'verification', 'ledger', 'funding'],
  pricing_tier TEXT NOT NULL DEFAULT 'ENTERPRISE',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE white_label_instances ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "white_label_instances_service_role_all" ON white_label_instances;
CREATE POLICY "white_label_instances_service_role_all" ON white_label_instances
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 417_agent_operations_log.sql
-- ===================================================================

-- supabase/migrations/417_agent_operations_log.sql
--
-- Until now, AgentOrchestrator.runDailyOperations() (backend/routes/
-- agents.js's admin-only POST /agents/daily-operations, the only real
-- "run the AI workforce" trigger that ever existed) computed a real report
-- and then discarded it the moment the HTTP response was sent -- there was
-- no scheduler calling it automatically (confirmed: no cron/node-cron/
-- scheduled workflow anywhere in this codebase invokes the agent
-- workforce) and no durable record of any run, scheduled or manual. Adding
-- a real log table so automated runs (see backend/server.js's new
-- scheduler) leave a queryable history, the same posture as
-- white_label_instances in 416: an internal admin-tool store, written only
-- by the service-role client from backend/routes/agents.js, never directly
-- from the browser.
CREATE TABLE IF NOT EXISTS agent_operations_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_type TEXT NOT NULL CHECK (run_type IN ('daily', 'weekly')),
  weekly_day TEXT,
  summary JSONB NOT NULL,
  issues_count INTEGER NOT NULL DEFAULT 0,
  triggered_by TEXT NOT NULL DEFAULT 'scheduler' CHECK (triggered_by IN ('scheduler', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_operations_log_created_at ON agent_operations_log (created_at DESC);

ALTER TABLE agent_operations_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agent_operations_log_service_role_all" ON agent_operations_log;
CREATE POLICY "agent_operations_log_service_role_all" ON agent_operations_log
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 418_success_stories.sql
-- ===================================================================

-- supabase/migrations/418_success_stories.sql
--
-- src/components/stories/PublicSuccessStories.tsx (a live public page,
-- reachable via AboutPage.tsx) hardcoded 3 fake success stories naming
-- real companies (Nedbank, Tiger Brands) with fabricated named founders,
-- fake audio testimonial transcripts, and fake platform-wide impact
-- metrics. Its own "Share Your Success Journey" submission form only ever
-- wrote to localStorage -- per-browser, never actually visible to any
-- other visitor -- while telling the submitter "your success journey is
-- now live on the SMME411 platform!". Separately, src/lib/stories/
-- SuccessStoryEngine.ts wrote to a `success_stories` table that no
-- migration had ever created.
--
-- Real fix: a real table, so a submitted story is actually visible to
-- other visitors (not just the submitter's own browser), same posture as
-- business_directory (028_business_directory.sql) -- public read of
-- published rows, an authenticated business owner manages only their own.
CREATE TABLE IF NOT EXISTS success_stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id),
  story_type TEXT NOT NULL DEFAULT 'milestone' CHECK (story_type IN ('funding', 'verification', 'milestone', 'certification')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  founder_name TEXT,
  before_score INTEGER,
  after_score INTEGER,
  employee_count INTEGER,
  funding_amount TEXT,
  challenges TEXT,
  assistance_received TEXT,
  status_text TEXT DEFAULT 'Active',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_success_stories_published ON success_stories (is_published, created_at DESC);

ALTER TABLE success_stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published success stories" ON success_stories;
CREATE POLICY "Public can view published success stories"
  ON success_stories
  FOR SELECT
  TO public
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "Business owners can manage their own success stories" ON success_stories;
CREATE POLICY "Business owners can manage their own success stories"
  ON success_stories
  FOR ALL
  TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "success_stories_service_role_all" ON success_stories;
CREATE POLICY "success_stories_service_role_all" ON success_stories
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 419_fix_verification_pipeline_rls.sql
-- ===================================================================

-- supabase/migrations/419_fix_verification_pipeline_rls.sql
--
-- 035_verification_pipeline.sql's own-business policies compared
-- verification_requests.business_id (a UUID FK to businesses.id) directly
-- to auth.uid() -- the same class of bug fixed repeatedly elsewhere for
-- other tables (see 402_fix_business_ownership.sql, 415_...): business_id
-- is never equal to auth.uid(), so this always evaluated false for a real
-- user, denying them their own rows. backend/routes/trust/verification.js
-- (the only live consumer right now) uses the service-role client and so
-- was never blocked by this, but src/lib/verification/verification-pipeline.ts
-- queries these tables directly as a signed-in user and would hit this
-- exact bug if it's ever wired up. verified_documents and verification_logs
-- had RLS enabled with no policies at all -- not broken today (nothing
-- queries them directly as an authenticated user), but any future direct
-- client read/write would be silently denied with no policy to explain why.

DROP POLICY IF EXISTS "Business can view own verification requests" ON verification_requests;
CREATE POLICY "Business can view own verification requests"
  ON verification_requests
  FOR SELECT
  TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Business can create verification requests" ON verification_requests;
CREATE POLICY "Business can create verification requests"
  ON verification_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "verified_documents_owner_select" ON verified_documents;
CREATE POLICY "verified_documents_owner_select"
  ON verified_documents
  FOR SELECT
  TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "verified_documents_service_role_all" ON verified_documents;
CREATE POLICY "verified_documents_service_role_all"
  ON verified_documents
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- verification_logs has no business_id of its own -- ownership is via its
-- request_id -> verification_requests.business_id chain.
DROP POLICY IF EXISTS "verification_logs_owner_select" ON verification_logs;
CREATE POLICY "verification_logs_owner_select"
  ON verification_logs
  FOR SELECT
  TO authenticated
  USING (
    request_id IN (
      SELECT id FROM verification_requests
      WHERE business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "verification_logs_service_role_all" ON verification_logs;
CREATE POLICY "verification_logs_service_role_all"
  ON verification_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ===================================================================
-- FILE: 420_real_peer_benchmarks.sql
-- ===================================================================

-- supabase/migrations/420_real_peer_benchmarks.sql
--
-- src/lib/benchmarking/IndustryBenchmarks.ts's getPeerGroup() used to
-- invent 15 "Township Enterprise #1-15" peer businesses on every call,
-- scaled off the caller's own trust score and revenue (e.g. peer #7's
-- score = round(myScore * (0.6 + 7*0.08))) -- not real data from any other
-- business, just a deterministic function of the caller's own numbers
-- dressed up as a peer comparison. This adds a real aggregate query: given
-- a business the caller owns, return real peer statistics (average, 75th
-- and 90th percentile, and the caller's own real percentile rank) computed
-- from OTHER real businesses in the same industry. Only aggregates are
-- returned -- no individual peer business is ever exposed to the caller,
-- so this is safe to expose broadly despite `businesses` RLS otherwise
-- restricting reads to each owner's own rows.

CREATE OR REPLACE FUNCTION get_peer_benchmarks(p_business_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_industry TEXT;
  v_trust_score INT;
  v_monthly_turnover NUMERIC;
  v_cipc_active BOOLEAN;
  v_result JSONB;
BEGIN
  -- Only the business's own owner may pull its benchmarks.
  SELECT industry, trust_score, monthly_turnover, cipc_active
  INTO v_industry, v_trust_score, v_monthly_turnover, v_cipc_active
  FROM businesses
  WHERE id = p_business_id
    AND user_id = auth.uid();

  IF v_industry IS NULL THEN
    RAISE EXCEPTION 'Business not found or not owned by caller';
  END IF;

  SELECT jsonb_build_object(
    'peerGroupSize', COUNT(*),
    'trustScore', jsonb_build_object(
      'peerAverage', ROUND(COALESCE(AVG(trust_score), 0)::numeric, 1),
      'top10Percent', ROUND(COALESCE(PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY trust_score), 0)::numeric, 1),
      'top25Percent', ROUND(COALESCE(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY trust_score), 0)::numeric, 1),
      'percentile', ROUND(100.0 * COUNT(*) FILTER (WHERE trust_score < COALESCE(v_trust_score, 0)) / NULLIF(COUNT(*), 0), 1)
    ),
    'monthlyRevenue', jsonb_build_object(
      'peerAverage', ROUND(COALESCE(AVG(monthly_turnover), 0)::numeric, 2),
      'top10Percent', ROUND(COALESCE(PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY monthly_turnover), 0)::numeric, 2),
      'top25Percent', ROUND(COALESCE(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY monthly_turnover), 0)::numeric, 2),
      'percentile', ROUND(100.0 * COUNT(*) FILTER (WHERE monthly_turnover < COALESCE(v_monthly_turnover, 0)) / NULLIF(COUNT(*), 0), 1)
    ),
    'complianceScore', jsonb_build_object(
      'peerAverage', ROUND(COALESCE(AVG(CASE WHEN cipc_active THEN 100 ELSE 0 END), 0)::numeric, 1),
      'top10Percent', ROUND(COALESCE(PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY (CASE WHEN cipc_active THEN 100 ELSE 0 END)), 0)::numeric, 1),
      'top25Percent', ROUND(COALESCE(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY (CASE WHEN cipc_active THEN 100 ELSE 0 END)), 0)::numeric, 1),
      'percentile', ROUND(100.0 * COUNT(*) FILTER (WHERE (CASE WHEN cipc_active THEN 100 ELSE 0 END) < (CASE WHEN COALESCE(v_cipc_active, false) THEN 100 ELSE 0 END)) / NULLIF(COUNT(*), 0), 1)
    )
  )
  INTO v_result
  FROM businesses
  WHERE industry = v_industry
    AND id <> p_business_id
    AND status = 'active'
    AND deleted_at IS NULL;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_peer_benchmarks(UUID) TO authenticated;

-- ===================================================================
-- FILE: 421_bank_accounts.sql
-- ===================================================================

-- supabase/migrations/421_bank_accounts.sql
--
-- bank_accounts never actually existed as a table: 014_trust_score_algorithm.sql's
-- trust score function already queried it (SELECT EXISTS(... FROM bank_accounts
-- WHERE business_id = ... AND verification_status = ...)), and backend/routes/
-- banking.js's routes (the live, mounted-at-/api/banking implementation --
-- see that file's own routes for /accounts, /verify, /verify-document,
-- /verify-amounts, /score/:businessId) already read/write it via both
-- Supabase and a local SQLite mirror, but neither ever had a Supabase table
-- to actually hit -- the trust score function erroring on every call that
-- reaches it, the Supabase writes caught by try/catch and just logged,
-- silently falling back to the SQLite copy only. A separate, now-removed
-- duplicate /banking/* implementation also lived in backend/routes/trust/
-- verification.js, shadowed at this exact path by banking.js's earlier
-- mount order in backend/server.js (and already flagged by banking.js's
-- own in-code comment as "a separate, duplicate route that drifted out of
-- sync") -- that duplicate stored accounts purely in an in-memory
-- global.bankAccounts object, reset to empty on every server restart, and
-- has been deleted rather than fixed in place.
--
-- Columns match what backend/routes/banking.js actually writes: micro_deposit_1/
-- micro_deposit_2 (its primary pair) plus micro_deposit_amounts (a JSONB
-- array it also writes for forward compatibility with readers that expect
-- an array).

CREATE TABLE IF NOT EXISTS bank_accounts (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  account_holder_name TEXT,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  branch_code TEXT DEFAULT '',
  account_type TEXT DEFAULT 'business',
  verification_status TEXT NOT NULL DEFAULT 'processing',
  verification_method TEXT DEFAULT 'micro_deposit',
  micro_deposit_1 NUMERIC,
  micro_deposit_2 NUMERIC,
  micro_deposit_amounts JSONB,
  micro_deposit_verified BOOLEAN DEFAULT false,
  verification_attempts INTEGER DEFAULT 0,
  is_primary BOOLEAN DEFAULT false,
  document_name TEXT,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id, account_number)
);

CREATE INDEX IF NOT EXISTS idx_bank_accounts_business ON bank_accounts(business_id);

ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;

-- Scoped to the caller's own business from the start (see
-- 405_fix_rls_gaps.sql for why `USING (true)` for all authenticated users
-- is the wrong default here).
CREATE POLICY "bank_accounts_owner_all" ON bank_accounts
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "bank_accounts_service_role_all" ON bank_accounts
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 422_fix_overpermissive_rls_policies.sql
-- ===================================================================

-- supabase/migrations/422_fix_overpermissive_rls_policies.sql
-- Closes three RLS policies that granted unrestricted write access to any
-- caller holding the public anon key, not just the app's own authenticated
-- flows. See the migration file itself for the full rationale per table.

DROP POLICY IF EXISTS "Allow write access to business trust stack" ON public.business_trust_stack;

DROP POLICY IF EXISTS "Public insert workflow_instances" ON workflow_instances;
DROP POLICY IF EXISTS "Public update workflow_instances" ON workflow_instances;
DROP POLICY IF EXISTS "Public delete workflow_instances" ON workflow_instances;

DROP POLICY IF EXISTS "Public insert business_rules" ON business_rules;
DROP POLICY IF EXISTS "Public update business_rules" ON business_rules;
DROP POLICY IF EXISTS "Public delete business_rules" ON business_rules;

DROP POLICY IF EXISTS "Allow insert access to certificate audit logs" ON certificate_audit_logs;

-- ===================================================================
-- FILE: 423_mentorship.sql
-- ===================================================================

-- supabase/migrations/423_mentorship.sql
-- Real peer-mentorship network, replacing src/lib/network/mentorship.ts's
-- hardcoded 2-mentor list and fake requestMentorship() success. See the
-- migration file itself for the full rationale.

CREATE TABLE IF NOT EXISTS public.mentors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    bio TEXT,
    specialties TEXT,
    availability TEXT NOT NULL DEFAULT 'By arrangement',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_mentor_business UNIQUE (business_id)
);

CREATE INDEX IF NOT EXISTS idx_mentors_active ON public.mentors(is_active);

CREATE TABLE IF NOT EXISTS public.mentorship_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mentor_id UUID NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
    requester_business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    goal TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'completed')),
    whatsapp_notified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mentorship_requests_mentor ON public.mentorship_requests(mentor_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_requests_requester ON public.mentorship_requests(requester_business_id);

ALTER TABLE public.mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mentors_public_read" ON public.mentors
    FOR SELECT USING (is_active = true);

CREATE POLICY "mentors_owner_manage" ON public.mentors
    FOR ALL TO authenticated
    USING (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()))
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "mentors_service_role_all" ON public.mentors
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "mentorship_requests_participant_read" ON public.mentorship_requests
    FOR SELECT TO authenticated
    USING (
        requester_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid())
        OR mentor_id IN (SELECT id FROM public.mentors WHERE business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()))
    );

CREATE POLICY "mentorship_requests_requester_insert" ON public.mentorship_requests
    FOR INSERT TO authenticated
    WITH CHECK (requester_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "mentorship_requests_mentor_update" ON public.mentorship_requests
    FOR UPDATE TO authenticated
    USING (mentor_id IN (SELECT id FROM public.mentors WHERE business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid())));

CREATE POLICY "mentorship_requests_service_role_all" ON public.mentorship_requests
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 424_stokvel_pools.sql
-- ===================================================================

-- supabase/migrations/424_stokvel_pools.sql
-- Real cooperative bulk-buying pools, replacing StokvelsTab.tsx's 3
-- hardcoded pools and its fake handleCreatePool(). See the migration file
-- itself for the full rationale.

CREATE TABLE IF NOT EXISTS public.stokvel_pools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    captain_business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    region TEXT NOT NULL,
    min_order TEXT,
    next_order_date DATE,
    savings_estimate TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_stokvel_pools_active ON public.stokvel_pools(is_active);
CREATE INDEX IF NOT EXISTS idx_stokvel_pools_captain ON public.stokvel_pools(captain_business_id);

CREATE TABLE IF NOT EXISTS public.stokvel_pool_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pool_id UUID NOT NULL REFERENCES public.stokvel_pools(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_pool_member UNIQUE (pool_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_stokvel_pool_members_pool ON public.stokvel_pool_members(pool_id);
CREATE INDEX IF NOT EXISTS idx_stokvel_pool_members_business ON public.stokvel_pool_members(business_id);

ALTER TABLE public.stokvel_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stokvel_pool_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stokvel_pools_public_read" ON public.stokvel_pools
    FOR SELECT USING (is_active = true);

CREATE POLICY "stokvel_pools_captain_manage" ON public.stokvel_pools
    FOR ALL TO authenticated
    USING (captain_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()))
    WITH CHECK (captain_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "stokvel_pools_service_role_all" ON public.stokvel_pools
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "stokvel_pool_members_public_read" ON public.stokvel_pool_members
    FOR SELECT USING (true);

CREATE POLICY "stokvel_pool_members_self_insert" ON public.stokvel_pool_members
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "stokvel_pool_members_self_delete" ON public.stokvel_pool_members
    FOR DELETE TO authenticated
    USING (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "stokvel_pool_members_service_role_all" ON public.stokvel_pool_members
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 425_business_referrals.sql
-- ===================================================================

-- supabase/migrations/425_business_referrals.sql
-- Real SMME-to-SMME peer referrals, replacing ReferralTab.tsx's hardcoded
-- stats and referrals.ts's trackReferral(), which never persisted
-- anywhere. Distinct from partner_referrals (agency/field-agent commission
-- pipeline) -- this is peer-to-peer, no agent involved. See the migration
-- file itself for the full rationale.

CREATE TABLE IF NOT EXISTS public.business_referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    referred_business_name TEXT NOT NULL,
    referred_phone TEXT NOT NULL,
    referred_phone_normalized TEXT NOT NULL,
    referred_business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'converted')),
    reward_amount NUMERIC(10, 2) NOT NULL DEFAULT 100,
    whatsapp_notified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    converted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_business_referrals_referrer ON public.business_referrals(referrer_business_id);
CREATE INDEX IF NOT EXISTS idx_business_referrals_phone ON public.business_referrals(referred_phone_normalized);
CREATE INDEX IF NOT EXISTS idx_business_referrals_status ON public.business_referrals(status);

ALTER TABLE public.business_referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "business_referrals_referrer_read" ON public.business_referrals
    FOR SELECT TO authenticated
    USING (referrer_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "business_referrals_referrer_insert" ON public.business_referrals
    FOR INSERT TO authenticated
    WITH CHECK (referrer_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "business_referrals_service_role_all" ON public.business_referrals
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 426_forum_posts.sql
-- ===================================================================

-- supabase/migrations/426_forum_posts.sql
-- Real peer discussion forum, replacing ForumTab.tsx's hardcoded posts and
-- fake voice-note player. See the migration file itself for the full
-- rationale.

CREATE TABLE IF NOT EXISTS public.forum_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    category VARCHAR(20) NOT NULL CHECK (category IN ('Trade Deals', 'Compliance', 'Funding Tips', 'Ward Captains', 'General')),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_forum_posts_category ON public.forum_posts(category);
CREATE INDEX IF NOT EXISTS idx_forum_posts_business ON public.forum_posts(business_id);
CREATE INDEX IF NOT EXISTS idx_forum_posts_created ON public.forum_posts(created_at DESC);

CREATE TABLE IF NOT EXISTS public.forum_post_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_forum_post_vote UNIQUE (post_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_forum_post_votes_post ON public.forum_post_votes(post_id);

CREATE TABLE IF NOT EXISTS public.forum_post_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_forum_post_comments_post ON public.forum_post_comments(post_id);

ALTER TABLE public.forum_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_post_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_post_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "forum_posts_public_read" ON public.forum_posts
    FOR SELECT USING (true);

CREATE POLICY "forum_posts_author_insert" ON public.forum_posts
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "forum_posts_service_role_all" ON public.forum_posts
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "forum_post_votes_public_read" ON public.forum_post_votes
    FOR SELECT USING (true);

CREATE POLICY "forum_post_votes_self_insert" ON public.forum_post_votes
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "forum_post_votes_self_delete" ON public.forum_post_votes
    FOR DELETE TO authenticated
    USING (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "forum_post_votes_service_role_all" ON public.forum_post_votes
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "forum_post_comments_public_read" ON public.forum_post_comments
    FOR SELECT USING (true);

CREATE POLICY "forum_post_comments_author_insert" ON public.forum_post_comments
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "forum_post_comments_service_role_all" ON public.forum_post_comments
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ===================================================================
-- FILE: 428_certificate_signing.sql
-- ===================================================================

-- supabase/migrations/428_certificate_signing.sql
-- Real RSA-SHA256 certificate signing. Nullable columns: a certificate
-- issued before this migration has no signature at all (treated as "not
-- cryptographically verifiable", still valid by status/expiry); one that
-- carries a signature but fails to verify is treated as tampered. See the
-- migration file itself for the full rationale.

ALTER TABLE certifications
    ADD COLUMN IF NOT EXISTS signature TEXT,
    ADD COLUMN IF NOT EXISTS signature_algorithm TEXT,
    ADD COLUMN IF NOT EXISTS signing_key_version TEXT;

-- ===================================================================
-- FILE: 429_kazang_merchant_writes.sql
-- ===================================================================

-- supabase/migrations/429_kazang_merchant_writes.sql
--
-- kazang_merchants.api_key_hash was created NOT NULL (200_kazang_integration.sql)
-- back when terminal-linking fabricated a fake-looking hash as if a real
-- Kazang credential had been verified. src/lib/kazang/kazang.service.ts's
-- linkMerchantTerminal() was already fixed to stop fabricating that value
-- and insert NULL instead (self-service registration, unverified against
-- Kazang) -- but the column itself was never relaxed, so every real call
-- hit a NOT NULL constraint violation and the feature could never work.
ALTER TABLE kazang_merchants ALTER COLUMN api_key_hash DROP NOT NULL;


COMMIT;

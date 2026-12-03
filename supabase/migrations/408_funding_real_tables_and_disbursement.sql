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

-- No DROP POLICY for rls_tenant_funding_applications here: on a genuinely
-- fresh database funding_applications doesn't exist yet at this point
-- (004_tenant_isolation.sql and 010_enforce_rls.sql both deliberately skip
-- creating it, since the table itself is never created until right below)
-- -- DROP POLICY ... ON <nonexistent table> fails outright, unlike
-- ALTER TABLE IF EXISTS. Confirmed live against a fresh project. Nothing to
-- drop: this table has never had that policy applied anywhere real.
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

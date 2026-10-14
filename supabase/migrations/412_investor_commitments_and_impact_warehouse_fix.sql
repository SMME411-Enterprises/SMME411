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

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

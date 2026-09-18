-- supabase/migrations/005_impact_warehouse.sql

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

CREATE TABLE fact_business_funding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  funder_id UUID REFERENCES funders(id),
  application_date DATE,
  approval_date DATE,
  amount DECIMAL(12,2),
  status TEXT,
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

-- Aggregate Views for Investors
CREATE VIEW investor_impact_summary AS
SELECT 
  COUNT(DISTINCT business_id) as total_businesses,
  COUNT(DISTINCT CASE WHEN registration_date >= NOW() - INTERVAL '30 days' THEN business_id END) as new_businesses_30d,
  SUM(amount) as total_funding_unlocked,
  COUNT(DISTINCT CASE WHEN status = 'approved' THEN business_id END) as businesses_funded,
  (SELECT COUNT(*) FROM fact_jobs_created) as jobs_created,
  (SELECT COUNT(*) FROM fact_compliance_completed) as compliance_achieved,
  NOW() as snapshot_date
FROM fact_business_registrations;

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

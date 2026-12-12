-- supabase/migrations/457_benchmark_snapshots_and_region_scoping.sql
--
-- IndustryBenchmarks.ts's get_peer_benchmarks() (420_real_peer_benchmarks.sql)
-- is real and honest, but two real gaps: (1) it's point-in-time only --
-- there is no history, so a business can't see whether its percentile is
-- improving; (2) `region` is read on the business type but never used to
-- scope the peer group, so "peers" always means every business nationwide
-- in the same industry, never the same area.

-- 1. A real history table, one row per business per month, captured by a
-- scheduled job (see backend/routes/benchmark-snapshots.js /
-- backend/cron/activate-cron-jobs.sh), not fabricated trend data.
CREATE TABLE IF NOT EXISTS benchmark_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  industry TEXT,
  region TEXT,
  trust_score_percentile NUMERIC(5,1),
  revenue_percentile NUMERIC(5,1),
  compliance_percentile NUMERIC(5,1),
  snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(business_id, snapshot_date)
);

CREATE INDEX IF NOT EXISTS idx_benchmark_snapshots_business_date
  ON benchmark_snapshots (business_id, snapshot_date DESC);

ALTER TABLE benchmark_snapshots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "benchmark_snapshots_owner_select" ON benchmark_snapshots;
CREATE POLICY "benchmark_snapshots_owner_select" ON benchmark_snapshots
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM businesses WHERE businesses.id = benchmark_snapshots.business_id AND businesses.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "benchmark_snapshots_service_role_all" ON benchmark_snapshots;
CREATE POLICY "benchmark_snapshots_service_role_all" ON benchmark_snapshots
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Set-based capture for every active business in one pass, using the same
-- real percentile math as get_peer_benchmarks() below -- PERCENT_RANK()
-- windowed by industry gives each business its real standing (0-100)
-- against every other real business in the same industry, computed once
-- for the whole table rather than business-by-business. Idempotent per
-- (business_id, snapshot_date): re-running the same day's capture updates
-- the row instead of erroring or duplicating.
CREATE OR REPLACE FUNCTION capture_benchmark_snapshots()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  INSERT INTO benchmark_snapshots (business_id, industry, region, trust_score_percentile, revenue_percentile, compliance_percentile, snapshot_date)
  SELECT
    id,
    industry,
    location,
    ROUND((PERCENT_RANK() OVER (PARTITION BY industry ORDER BY trust_score))::numeric * 100, 1),
    ROUND((PERCENT_RANK() OVER (PARTITION BY industry ORDER BY monthly_turnover))::numeric * 100, 1),
    ROUND((PERCENT_RANK() OVER (PARTITION BY industry ORDER BY (CASE WHEN cipc_active THEN 1 ELSE 0 END)))::numeric * 100, 1),
    CURRENT_DATE
  FROM businesses
  WHERE status = 'active' AND deleted_at IS NULL AND industry IS NOT NULL
  ON CONFLICT (business_id, snapshot_date) DO UPDATE SET
    industry = EXCLUDED.industry,
    region = EXCLUDED.region,
    trust_score_percentile = EXCLUDED.trust_score_percentile,
    revenue_percentile = EXCLUDED.revenue_percentile,
    compliance_percentile = EXCLUDED.compliance_percentile;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION capture_benchmark_snapshots() TO service_role;

-- 2. Region-scoped peer matching, with an honest fallback. A business's
-- free-text `location` column (there is no structured region field) is
-- matched with ILIKE against the caller-supplied region -- the same
-- best-effort matching style already used elsewhere in this codebase for
-- ward/area scoping. If fewer than 3 real peers match that region (the
-- same minimum-sample-size threshold IndustryBenchmarks.ts already
-- applies for `insufficientData`), this falls back to the original
-- nationwide industry-only peer group rather than returning a
-- near-empty, misleading comparison -- and says which it did via
-- `regionScoped` in the response, so the caller can disclose it honestly
-- instead of silently narrowing.
CREATE OR REPLACE FUNCTION get_peer_benchmarks(p_business_id UUID, p_region TEXT DEFAULT NULL)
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
  v_region_count INTEGER;
  v_use_region BOOLEAN := false;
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

  IF p_region IS NOT NULL AND p_region <> '' THEN
    SELECT COUNT(*) INTO v_region_count
    FROM businesses
    WHERE industry = v_industry
      AND id <> p_business_id
      AND status = 'active'
      AND deleted_at IS NULL
      AND location ILIKE ('%' || p_region || '%');
    IF v_region_count >= 3 THEN
      v_use_region := true;
    END IF;
  END IF;

  SELECT jsonb_build_object(
    'peerGroupSize', COUNT(*),
    'regionScoped', v_use_region,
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
    AND deleted_at IS NULL
    AND (NOT v_use_region OR location ILIKE ('%' || p_region || '%'));

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_peer_benchmarks(UUID, TEXT) TO authenticated;

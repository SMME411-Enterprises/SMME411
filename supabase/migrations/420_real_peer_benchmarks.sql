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

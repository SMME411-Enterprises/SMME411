-- supabase/migrations/465_trust_score_atomic_update.sql
--
-- TrustScoreEngine.addPoints() -> updateComponentScore() reads the
-- business's single business_trust_scores row (SELECT ... LIMIT 1), merges
-- in just the one component being updated in application code, then
-- upserts the WHOLE component_scores blob back -- with no transaction and
-- no row lock between the read and the write. Nothing prevents a trader
-- from triggering two verification completions (e.g. CIPC then ID) in close
-- succession -- the onboarding wizard lets them jump between step pills
-- mid-flight -- so two concurrent addPoints() calls for different
-- components can both read the same snapshot, and whichever upsert lands
-- second silently overwrites the first caller's just-earned points with
-- its own stale copy of every OTHER component. The upsert succeeds with no
-- error, so the trader sees "verified, +N points" in the UI while the
-- score silently reverts underneath them.
--
-- A Postgres function with SELECT ... FOR UPDATE does the whole
-- read-add-clamp-write as one atomic operation under a row lock: two
-- concurrent calls for the same business_id (any component) now serialize
-- against each other instead of racing, and neither can ever stomp a
-- component it didn't touch.
CREATE OR REPLACE FUNCTION add_trust_score_component_points(
  p_business_id UUID,
  p_component TEXT,
  p_points NUMERIC,
  p_max_score NUMERIC
) RETURNS NUMERIC AS $$
DECLARE
  v_current NUMERIC;
  v_new NUMERIC;
BEGIN
  -- Ensure a row exists before locking it -- ON CONFLICT DO NOTHING so a
  -- concurrent first-touch insert from another call can't error this one
  -- out; whichever insert wins, the SELECT ... FOR UPDATE below sees it.
  INSERT INTO business_trust_scores (business_id, component_scores, calculated_at, updated_at)
  VALUES (p_business_id, '{}'::jsonb, NOW(), NOW())
  ON CONFLICT (business_id) DO NOTHING;

  SELECT COALESCE((component_scores ->> p_component)::NUMERIC, 0)
  INTO v_current
  FROM business_trust_scores
  WHERE business_id = p_business_id
  FOR UPDATE;

  v_new := LEAST(GREATEST(COALESCE(v_current, 0) + p_points, 0), p_max_score);

  UPDATE business_trust_scores
  SET component_scores = jsonb_set(COALESCE(component_scores, '{}'::jsonb), ARRAY[p_component], to_jsonb(v_new)),
      calculated_at = NOW(),
      updated_at = NOW()
  WHERE business_id = p_business_id;

  RETURN v_new;
END;
$$ LANGUAGE plpgsql;

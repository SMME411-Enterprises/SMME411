-- supabase/migrations/433_trust_score_engine_tables.sql
--
-- src/lib/trust/TrustScoreEngine.ts (the component-based 0-1000 trust score
-- used for the "Transparent Trust Breakdown" view) reads/writes four tables
-- that never actually existed in any prior migration: business_trust_scores,
-- trust_score_history, trust_score_audit, trust_level_changes. Every single
-- addPoints() call across the app (Kazang VAS sales, onboarding steps, event
-- tracking, trust-stack-service.ts) has therefore always failed silently --
-- caught and swallowed by empty `catch {}` blocks -- so no component score
-- has ever actually persisted, regardless of real business activity.
-- Downstream, src/lib/trust/trust-centre-service.ts's getTrustScoreSummary()
-- then always hit its "Score not found" catch branch and fabricated a fixed
-- fake "overall: 785, level: 'SILVER'" result for every business, which is
-- fixed separately in this same change. Creating the tables the engine
-- already assumes exist, matching the exact columns it reads/writes,
-- rather than building a new feature (same pattern as migration 432).
--
-- This does NOT touch businesses.trust_score, the separate authoritative
-- score already read everywhere else in the app (AIAdvisorHub, dashboards,
-- ledger bumps) -- that field is deliberately left alone to avoid creating
-- a second, divergent trust score; this component system is supplementary
-- transparency detail for the Trust Centre breakdown view only.

CREATE TABLE IF NOT EXISTS business_trust_scores (
  business_id UUID PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
  component_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS trust_score_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL,
  level TEXT NOT NULL,
  component_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trust_score_history_business ON trust_score_history(business_id, calculated_at DESC);

CREATE TABLE IF NOT EXISTS trust_score_audit (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  component TEXT NOT NULL,
  points_added NUMERIC NOT NULL,
  new_score NUMERIC NOT NULL,
  reason TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trust_score_audit_business ON trust_score_audit(business_id, created_at DESC);

CREATE TABLE IF NOT EXISTS trust_level_changes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  previous_level TEXT NOT NULL,
  new_level TEXT NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_trust_level_changes_business ON trust_level_changes(business_id, changed_at DESC);

ALTER TABLE business_trust_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_score_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_score_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_level_changes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "business_trust_scores_owner_select" ON business_trust_scores;
CREATE POLICY "business_trust_scores_owner_select" ON business_trust_scores
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "business_trust_scores_service_role_all" ON business_trust_scores;
CREATE POLICY "business_trust_scores_service_role_all" ON business_trust_scores
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "trust_score_history_owner_select" ON trust_score_history;
CREATE POLICY "trust_score_history_owner_select" ON trust_score_history
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "trust_score_history_service_role_all" ON trust_score_history;
CREATE POLICY "trust_score_history_service_role_all" ON trust_score_history
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "trust_score_audit_owner_select" ON trust_score_audit;
CREATE POLICY "trust_score_audit_owner_select" ON trust_score_audit
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "trust_score_audit_service_role_all" ON trust_score_audit;
CREATE POLICY "trust_score_audit_service_role_all" ON trust_score_audit
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "trust_level_changes_owner_select" ON trust_level_changes;
CREATE POLICY "trust_level_changes_owner_select" ON trust_level_changes
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "trust_level_changes_service_role_all" ON trust_level_changes;
CREATE POLICY "trust_level_changes_service_role_all" ON trust_level_changes
  FOR ALL TO service_role USING (true) WITH CHECK (true);

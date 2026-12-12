-- supabase/migrations/434_coach_alerts.sql
--
-- src/lib/coach/automatic-business-coach.ts's storeAlerts() has always
-- upserted into a coach_alerts table that never existed in any prior
-- migration -- every call threw and was swallowed by a catch block logging
-- "Skipping db upsert for coach alert in sandbox environment," mischaracterizing
-- a structurally broken write (missing table, not an environment/sandbox
-- condition) as expected behavior. The alerts themselves are computed
-- honestly from real data and returned to the caller for the current
-- request, but no alert history has ever actually persisted. Creating the
-- table the code already assumes exists, matching its columns exactly
-- (same pattern as migrations 432/433).

CREATE TABLE IF NOT EXISTS coach_alerts (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('warning', 'opportunity', 'achievement', 'recommendation')),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  action TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_coach_alerts_business ON coach_alerts(business_id, created_at DESC);

ALTER TABLE coach_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "coach_alerts_owner_select" ON coach_alerts;
CREATE POLICY "coach_alerts_owner_select" ON coach_alerts
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "coach_alerts_service_role_all" ON coach_alerts;
CREATE POLICY "coach_alerts_service_role_all" ON coach_alerts
  FOR ALL TO service_role USING (true) WITH CHECK (true);

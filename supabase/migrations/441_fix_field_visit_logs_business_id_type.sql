-- supabase/migrations/441_fix_field_visit_logs_business_id_type.sql
--
-- Replaying every migration from 001 through 440 in order against a fresh
-- Postgres database (to validate 440's new SQL) surfaced a real,
-- independent bug: 431_field_visit_logs.sql declares
-- `business_id TEXT NOT NULL REFERENCES businesses(id)`, but
-- businesses.id has been UUID since 001_initial_schema.sql and has never
-- been anything else. Postgres rejects a text->uuid foreign key outright
-- ("foreign key constraint cannot be implemented ... incompatible
-- types"), so this table could never actually have been created by
-- running the migrations in order against a real fresh project -- the
-- exact same failure reproduced here. If the real production project
-- has this table at all, it was created some other way (e.g. a manual
-- fix applied directly, diverging from this migration history); if not,
-- backend/routes/business.js's POST /field-visits has been inserting
-- into a table that was never actually created, and -- before this
-- session's separate fix to backend/shared.js's mock-fallback proxy --
-- that failure would have been silently swallowed and reported back to
-- the field agent as a fake success.
--
-- Fixing forward with an idempotent ALTER rather than editing 431 in
-- place, matching the pattern already used in
-- 412_investor_commitments_and_impact_warehouse_fix.sql for the same
-- class of type-mismatch bug on fact_business_funding.funder_id.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'field_visit_logs' AND column_name = 'business_id' AND data_type = 'text'
  ) THEN
    ALTER TABLE field_visit_logs DROP CONSTRAINT IF EXISTS field_visit_logs_business_id_fkey;
    ALTER TABLE field_visit_logs ALTER COLUMN business_id TYPE UUID USING business_id::UUID;
    ALTER TABLE field_visit_logs
      ADD CONSTRAINT field_visit_logs_business_id_fkey
      FOREIGN KEY (business_id) REFERENCES businesses(id);
  END IF;
END $$;

-- If no real project ever got far enough to create the table at all
-- (the likelier case, per the reasoning above), create it now with the
-- correct type from the start.
CREATE TABLE IF NOT EXISTS field_visit_logs (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id),
  agent_id UUID NOT NULL REFERENCES auth.users(id),
  visited BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_field_visit_logs_agent_created ON field_visit_logs(agent_id, created_at);
CREATE INDEX IF NOT EXISTS idx_field_visit_logs_business ON field_visit_logs(business_id);

ALTER TABLE field_visit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "field_visit_logs_agent_own_select" ON field_visit_logs;
CREATE POLICY "field_visit_logs_agent_own_select" ON field_visit_logs
  FOR SELECT TO authenticated
  USING (agent_id = auth.uid());

DROP POLICY IF EXISTS "field_visit_logs_service_role_all" ON field_visit_logs;
CREATE POLICY "field_visit_logs_service_role_all" ON field_visit_logs
  FOR ALL TO service_role USING (true) WITH CHECK (true);

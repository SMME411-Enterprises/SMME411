-- supabase/migrations/431_field_visit_logs.sql
--
-- FieldAgentApp.tsx's "Field Visits" tab used to show a hardcoded, static
-- list of four invented businesses (names, addresses, and a fabricated
-- "recommended stock" line that was never wired to any real inventory
-- signal) with a toggle that only flipped local React state -- nothing
-- was ever persisted, so a visit "logged" by an agent was gone the moment
-- the tab unmounted or the page reloaded, and the weekly progress chart
-- was reduced to counting that same in-memory array.
--
-- This table gives a field agent's visit check-ins a real, durable record,
-- attributable to the real signed-in agent (profiles.role = 'agent', see
-- 414_field_agent_role.sql) rather than the "Officer Gugulethu" placeholder
-- name the UI used to hardcode regardless of who was actually signed in.

CREATE TABLE IF NOT EXISTS field_visit_logs (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id),
  agent_id UUID NOT NULL REFERENCES auth.users(id),
  visited BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_field_visit_logs_agent_created ON field_visit_logs(agent_id, created_at);
CREATE INDEX IF NOT EXISTS idx_field_visit_logs_business ON field_visit_logs(business_id);

ALTER TABLE field_visit_logs ENABLE ROW LEVEL SECURITY;

-- Agents may read their own check-in history. All writes go through the
-- backend's requireFieldAgentRole-gated route (service role), matching
-- businesses' own insert policy, which a field agent checking in on
-- someone else's business record could never satisfy directly from the
-- client (auth.uid() = user_id does not hold for the business being
-- visited).
DROP POLICY IF EXISTS "field_visit_logs_agent_own_select" ON field_visit_logs;
CREATE POLICY "field_visit_logs_agent_own_select" ON field_visit_logs
  FOR SELECT TO authenticated
  USING (agent_id = auth.uid());

DROP POLICY IF EXISTS "field_visit_logs_service_role_all" ON field_visit_logs;
CREATE POLICY "field_visit_logs_service_role_all" ON field_visit_logs
  FOR ALL TO service_role USING (true) WITH CHECK (true);

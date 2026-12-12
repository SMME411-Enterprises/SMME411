-- supabase/migrations/417_agent_operations_log.sql
--
-- Until now, AgentOrchestrator.runDailyOperations() (backend/routes/
-- agents.js's admin-only POST /agents/daily-operations, the only real
-- "run the AI workforce" trigger that ever existed) computed a real report
-- and then discarded it the moment the HTTP response was sent -- there was
-- no scheduler calling it automatically (confirmed: no cron/node-cron/
-- scheduled workflow anywhere in this codebase invokes the agent
-- workforce) and no durable record of any run, scheduled or manual. Adding
-- a real log table so automated runs (see backend/server.js's new
-- scheduler) leave a queryable history, the same posture as
-- white_label_instances in 416: an internal admin-tool store, written only
-- by the service-role client from backend/routes/agents.js, never directly
-- from the browser.
CREATE TABLE IF NOT EXISTS agent_operations_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_type TEXT NOT NULL CHECK (run_type IN ('daily', 'weekly')),
  weekly_day TEXT,
  summary JSONB NOT NULL,
  issues_count INTEGER NOT NULL DEFAULT 0,
  triggered_by TEXT NOT NULL DEFAULT 'scheduler' CHECK (triggered_by IN ('scheduler', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_operations_log_created_at ON agent_operations_log (created_at DESC);

ALTER TABLE agent_operations_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agent_operations_log_service_role_all" ON agent_operations_log;
CREATE POLICY "agent_operations_log_service_role_all" ON agent_operations_log
  FOR ALL TO service_role USING (true) WITH CHECK (true);

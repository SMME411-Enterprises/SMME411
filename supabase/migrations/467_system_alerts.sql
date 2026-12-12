-- supabase/migrations/467_system_alerts.sql
--
-- src/lib/alerts.ts's createSupportTicket() was just a console.log --
-- never a real ticketing system, and no ticketing integration exists
-- anywhere in this codebase to call instead. If SLACK_WEBHOOK_URL/Twilio
-- env vars weren't configured, a 'critical' or 'high' alert's only trace
-- was a console log line nobody was watching -- it never reached a human
-- or even a durable record. This table makes every alert a real, durable
-- row an admin can actually see (CommandCentre/an admin alerts view),
-- regardless of whether Slack/SMS are configured.
CREATE TABLE IF NOT EXISTS system_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  level TEXT NOT NULL CHECK (level IN ('critical', 'high', 'medium', 'low')),
  title TEXT NOT NULL,
  data JSONB DEFAULT '{}'::jsonb,
  acknowledged BOOLEAN NOT NULL DEFAULT false,
  acknowledged_by UUID REFERENCES auth.users(id),
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_system_alerts_unacknowledged ON system_alerts (created_at DESC) WHERE acknowledged = false;

ALTER TABLE system_alerts ENABLE ROW LEVEL SECURITY;

-- AlertSystem.sendAlert runs from both server-side code (agent-orchestrator,
-- the observability pipeline's Express-middleware path) and, via the same
-- isomorphic src/lib/db/supabase client CertificateEngine.ts already uses
-- this way, potentially from a signed-in user's own session -- so INSERT
-- needs to work for any authenticated caller, not just service_role.
-- Reading the alert feed back is admin-only.
DROP POLICY IF EXISTS "system_alerts_authenticated_insert" ON system_alerts;
CREATE POLICY "system_alerts_authenticated_insert" ON system_alerts
  FOR INSERT TO authenticated, anon WITH CHECK (true);

DROP POLICY IF EXISTS "system_alerts_service_role_all" ON system_alerts;
CREATE POLICY "system_alerts_service_role_all" ON system_alerts
  FOR ALL TO service_role USING (true) WITH CHECK (true);

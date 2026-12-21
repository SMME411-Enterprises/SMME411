-- supabase/migrations/505_system_alerts_escalation.sql
--
-- AlertSystem.sendAlert() (src/lib/alerts.ts) already dispatches to Slack/
-- Twilio when those secrets are configured, and always persists a row here
-- regardless -- but an infrastructure audit found SLACK_WEBHOOK_URL/
-- ON_CALL_PHONE/TWILIO_* aren't documented anywhere in docs/deployment.md,
-- so in the real deployment today, a 'critical' alert's only real trace is
-- this table, which nothing proactively watches. backend/lib/
-- alert-escalation.js is the real fix: a scheduled job that finds critical
-- alerts unacknowledged past a threshold and emails a real person via the
-- existing emailQueue. escalated_at records that this email already went
-- out for a given alert, so a still-unacknowledged alert doesn't get
-- re-emailed on every run of that job.
ALTER TABLE system_alerts ADD COLUMN IF NOT EXISTS escalated_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_system_alerts_unescalated
  ON system_alerts (created_at)
  WHERE acknowledged = false AND escalated_at IS NULL;

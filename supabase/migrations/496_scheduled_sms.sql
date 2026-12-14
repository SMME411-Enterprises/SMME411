-- supabase/migrations/496_scheduled_sms.sql
--
-- backend/routes/sms.js used to persist scheduled SMS campaigns to a
-- local file (scheduled-sms.json) on process disk. fly.toml runs
-- min_machines_running = 2 with no shared disk between Machines, so:
-- (1) GET /scheduled could show an empty list while a campaign was still
--     genuinely pending on the other Machine (whichever one originally
--     received the POST /scheduled that created it),
-- (2) POST /scheduled/:id/cancel would 404 "not found" for a campaign
--     that is live and will still fire from wherever it actually lives,
--     telling the admin cancellation isn't possible when the real send
--     simply isn't reachable from that request, and
-- (3) each Machine's own 60s processScheduledSms() tick only ever sees
--     its own local file, so a campaign could be read/sent more than
--     once if different Machines ever raced on the same file path (not
--     possible today since each Machine's disk is private, but it means
--     no Machine other than the one that created a campaign can ever see
--     or process it).
-- Moving this to a real, shared table (same fix as 466_email_queue_
-- persistence.sql) fixes all three: every Machine reads/writes the same
-- state, and the atomic claim added in backend/routes/sms.js's
-- processScheduledSms() rewrite prevents two Machines' ticks from both
-- sending the same campaign.
CREATE TABLE IF NOT EXISTS scheduled_sms (
  id TEXT PRIMARY KEY,
  recipients JSONB NOT NULL,
  message TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | processing | sent | failed | cancelled
  sent_at TIMESTAMPTZ,
  result JSONB,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scheduled_sms_status_scheduled_at ON scheduled_sms(status, scheduled_at);

-- Admin-only feature (backend/routes/sms.js's router.use(requireAdminRole)
-- gates every route in this file) -- RLS enabled with no policies means
-- only the service-role client the backend already uses can read/write.
ALTER TABLE scheduled_sms ENABLE ROW LEVEL SECURITY;

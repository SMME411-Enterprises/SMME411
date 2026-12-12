-- supabase/migrations/466_email_queue_persistence.sql
--
-- backend/config/email.js's EmailQueue kept its entire queue (and retry
-- state) in a module-level in-memory array (emailState.queue) with no
-- durable backing. A server restart or redeploy while any email was
-- queued or mid-retry silently dropped it -- no DB row, no retry on next
-- boot, and nothing surfacing that a certificate-expiry reminder or
-- monthly performance report never actually went out. This table makes
-- Supabase the durable store of record; the in-memory array becomes a
-- working cache that's rehydrated from here on boot.
CREATE TABLE IF NOT EXISTS email_queue (
  id TEXT PRIMARY KEY,
  to_address TEXT NOT NULL,
  subject TEXT NOT NULL,
  html TEXT NOT NULL,
  from_address TEXT NOT NULL,
  is_marketing BOOLEAN NOT NULL DEFAULT false,
  attempts INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'retry_pending', 'sent', 'failed')),
  last_error TEXT,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The queue processor's only real query at boot/runtime is "every row not
-- yet finished", so index on exactly that.
CREATE INDEX IF NOT EXISTS idx_email_queue_pending ON email_queue (next_attempt_at)
  WHERE status IN ('queued', 'retry_pending');

ALTER TABLE email_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "email_queue_service_role_all" ON email_queue;
CREATE POLICY "email_queue_service_role_all" ON email_queue
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- supabase/migrations/508_whatsapp_delivery_retry_queue.sql
--
-- Closes a real gap found while auditing the app's resilience to external
-- outages (WhatsApp providers, Supabase, etc.): when a trader's funding
-- decision or trust-score update is correctly computed and persisted but
-- the outbound WhatsApp send to Meta/WhatChimp then fails (provider
-- outage, rate limit, transient network error), the reply text was only
-- logged (backend/routes/whatsapp.js's "Outgoing Dispatch Warning") and
-- then dropped -- the trader never received it, and nothing retried the
-- send. Meta/WhatChimp's own webhook redelivery (if it even happens) is
-- not a substitute: it would reprocess the inbound message and could
-- recompute a different result, not just resend the one already decided.
--
-- This table lets that already-computed reply be persisted instead of
-- lost, and a new cron-triggered route (backend/routes/
-- whatsapp-delivery-retry.js) retries only the SEND on a schedule -- it
-- never reruns business logic, so a retry can never produce a different
-- trust score or funding decision than the one already recorded at the
-- time of the original webhook call.
CREATE TABLE IF NOT EXISTS whatsapp_delivery_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('meta', 'whatchimp')),
  phone TEXT NOT NULL,
  message_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  last_error TEXT,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The cron drain job's only query: pending rows whose next attempt is due,
-- oldest first.
CREATE INDEX IF NOT EXISTS idx_whatsapp_delivery_queue_due
  ON whatsapp_delivery_queue (next_attempt_at)
  WHERE status = 'pending';

ALTER TABLE whatsapp_delivery_queue ENABLE ROW LEVEL SECURITY;

-- Service-role only, same as agency_partners/partner_referrals
-- (409_agency_partners_and_referrals.sql) -- this queue holds raw reply
-- text keyed by phone number, not business_id, since the trader isn't
-- necessarily a registered business yet when a webhook fires; only the
-- backend's own service-role client (backend/shared.js, cron routes)
-- ever touches it, so there's no per-user policy that applies here.
DROP POLICY IF EXISTS "whatsapp_delivery_queue_service_role_all" ON whatsapp_delivery_queue;
CREATE POLICY "whatsapp_delivery_queue_service_role_all" ON whatsapp_delivery_queue
  FOR ALL TO service_role USING (true) WITH CHECK (true);

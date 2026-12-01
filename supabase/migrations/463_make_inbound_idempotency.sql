-- supabase/migrations/463_make_inbound_idempotency.sql
--
-- scripts/check-webhook-security.js's KNOWN_EXEMPT comment for
-- backend/routes/make.js's POST /webhook explicitly said: "the handler
-- itself only logs the payload and acknowledges... If this handler is
-- ever extended to act on the payload, it needs a real idempotency
-- guard at that point." It was then extended (462_make_integration.sql)
-- to insert every verified call into make_inbound_events -- unconditionally,
-- with no guard, exactly the condition that comment warned about. A
-- retried delivery (standard webhook-sender behavior on a timeout) would
-- insert a duplicate row every time.
--
-- payload_hash is a content hash of the exact raw body, checked within a
-- short window (backend/routes/make.js) rather than a permanent unique
-- constraint -- a permanent constraint would incorrectly reject two
-- genuinely separate events that happen to share an identical payload
-- (e.g. two different test pings) sent far apart in time; a short window
-- matches real retry behavior (seconds to a few minutes) without that
-- false-rejection risk.

ALTER TABLE public.make_inbound_events
  ADD COLUMN IF NOT EXISTS payload_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_make_inbound_events_payload_hash
  ON public.make_inbound_events (payload_hash, received_at DESC);

-- supabase/migrations/436_webhook_message_dedup.sql
--
-- backend/routes/whatsapp.js's POST /webhook (Meta) and POST /webhook/
-- whatchimp/incoming never recorded the inbound message id anywhere, so a
-- redelivered webhook (a real retry from Meta/WhatChimp on a slow
-- response, or a replay of a captured payload -- the HMAC signature is
-- identical on every redelivery of the same payload) was fully
-- reprocessed: the auto-reply got sent to the customer a second time,
-- message-processor.ts's unknown-intent counter was double-incremented,
-- and duplicate handoff tickets could be created. This table lets those
-- routes record "already handled this message id" and skip exact
-- repeats, namespaced by provider (`id` is "<provider>:<their message
-- id>") so Meta's and WhatChimp's own id spaces can never collide.

CREATE TABLE IF NOT EXISTS webhook_processed_messages (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhook_processed_messages_received_at ON webhook_processed_messages(received_at);

-- Service-role only (the backend always talks to Supabase with the
-- service-role key here) -- no public RLS policy is needed or added.
ALTER TABLE webhook_processed_messages ENABLE ROW LEVEL SECURITY;

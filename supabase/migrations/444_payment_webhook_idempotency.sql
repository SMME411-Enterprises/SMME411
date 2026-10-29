-- supabase/migrations/444_payment_webhook_idempotency.sql
--
-- supabase/functions/payment-webhook/index.ts (Paystack charge.success
-- handler) had no idempotency check: a retried webhook delivery for the
-- exact same Paystack transaction (Paystack retries on timeout or any
-- non-2xx response) re-inserted a duplicate `badges` row and re-sent the
-- "certification issued" WhatsApp notification every time. This table
-- gives it (and any future webhook handler needing the same guard) a
-- durable place to record "this exact upstream event id was already
-- processed" before doing the real work, keyed on the gateway's own
-- unique transaction reference so a replay is detected by a unique-
-- constraint violation rather than a time-based guess.
CREATE TABLE IF NOT EXISTS processed_webhook_events (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE processed_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "processed_webhook_events_service_role_all" ON processed_webhook_events;
CREATE POLICY "processed_webhook_events_service_role_all" ON processed_webhook_events
  FOR ALL TO service_role USING (true) WITH CHECK (true);

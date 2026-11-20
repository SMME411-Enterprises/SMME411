-- supabase/migrations/462_make_integration.sql
--
-- Real Make.com event bridge. Before this, the only Make.com-related
-- surfaces were: backend/routes/make.js's inbound webhook (correctly
-- HMAC-verified, but its handler only logged the payload and discarded
-- it -- nothing was ever done with a verified call) and
-- backend/routes/automation.js's GET/POST endpoints, which were a
-- fully in-memory simulation with zero frontend callers anywhere in the
-- app (confirmed via grep) -- dead, fake weight pretending to be a real
-- automation engine. These three tables make both directions real:
-- make_event_subscriptions lets an admin wire a real platform event
-- (trust tier change, CIPC verification, funding decision) to a Make.com
-- scenario's webhook URL without a code deploy; make_webhook_deliveries
-- is the real send-attempt audit trail; make_inbound_events durably
-- records what a verified inbound call actually contained, replacing
-- "verified then discarded."

CREATE TABLE IF NOT EXISTS public.make_event_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  webhook_url TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_make_event_subscriptions_event_type
  ON public.make_event_subscriptions (event_type) WHERE is_active = true;

CREATE TABLE IF NOT EXISTS public.make_webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID REFERENCES public.make_event_subscriptions(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  business_id TEXT,
  payload JSONB NOT NULL,
  success BOOLEAN NOT NULL,
  http_status INTEGER,
  error TEXT,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_make_webhook_deliveries_subscription
  ON public.make_webhook_deliveries (subscription_id, attempted_at DESC);

CREATE TABLE IF NOT EXISTS public.make_inbound_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payload JSONB NOT NULL,
  source TEXT NOT NULL DEFAULT 'make.com',
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_make_inbound_events_received_at
  ON public.make_inbound_events (received_at DESC);

ALTER TABLE public.make_event_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.make_webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.make_inbound_events ENABLE ROW LEVEL SECURITY;

-- Same pattern as partner_applications (458): the real access gate is
-- backend/middleware/adminAuth.js's requireAdminRole, and the backend's
-- Supabase client runs as service_role, which bypasses RLS entirely. A
-- Make.com webhook_url and its delivery history/inbound payloads are
-- internal operational config and event data -- no anon/authenticated
-- policy of any kind, admin-only via the backend routes.
DROP POLICY IF EXISTS "make_event_subscriptions_service_role" ON public.make_event_subscriptions;
CREATE POLICY "make_event_subscriptions_service_role" ON public.make_event_subscriptions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "make_webhook_deliveries_service_role" ON public.make_webhook_deliveries;
CREATE POLICY "make_webhook_deliveries_service_role" ON public.make_webhook_deliveries
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "make_inbound_events_service_role" ON public.make_inbound_events;
CREATE POLICY "make_inbound_events_service_role" ON public.make_inbound_events
  FOR ALL TO service_role USING (true) WITH CHECK (true);

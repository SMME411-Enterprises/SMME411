-- 499_newsletter_subscribers.sql
--
-- src/components/layout/FooterAboutUs.tsx's newsletter signup form used to
-- show "Subscribed! Check your inbox for a confirmation" on every submit
-- with no backend call at all -- no real subscription was ever recorded,
-- for any address, even an obviously fake one. This table is the real
-- store POST /api/public/newsletter-subscribe (backend/routes/public.js)
-- writes to.
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ
);

ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- No public SELECT/INSERT policy: the backend route writes through the
-- service-role client (same pattern as every other anonymous-writable
-- public.js route -- the Postgres-level write happens with elevated
-- privilege, the app-level rate limiting is what actually guards this
-- endpoint against abuse, not RLS). A real email address list is PII and
-- has no reason to be client-readable or client-writable directly.
DROP POLICY IF EXISTS "newsletter_subscribers_service_role_all" ON newsletter_subscribers;
CREATE POLICY "newsletter_subscribers_service_role_all" ON newsletter_subscribers
  FOR ALL TO service_role USING (true) WITH CHECK (true);

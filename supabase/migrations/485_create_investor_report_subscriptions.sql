-- Backs the real "Schedule Weekly Report" flow in InvestorPitchHub.tsx
-- (previously a disabled "Coming Soon" button with no backend at all).
-- Same posture as the existing investors table: service-role only, no
-- client-side Supabase access -- an investor's email/name/firm is PII,
-- so all reads/writes go through backend routes using the service-role
-- key, never a direct browser Supabase call.
CREATE TABLE public.investor_report_subscriptions (
  email text PRIMARY KEY,
  name text,
  firm text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.investor_report_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY investor_report_subscriptions_service_role_all ON public.investor_report_subscriptions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

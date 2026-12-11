-- supabase/migrations/475_tighten_whatsapp_opt_outs_and_system_alerts.sql
--
-- Two RLS exemptions scripts/check-rls-policies.js already treats as
-- "known, reviewed, intentional" turned out to understate their real
-- risk on closer, independent review:
--
-- 1. whatsapp_opt_outs (401_whatsapp_opt_outs.sql): all three policies
--    (INSERT/DELETE/SELECT) are `true` with NO role restriction at all
--    (PUBLIC, not even scoped to anon+authenticated) -- confirmed live
--    via pg_policy.polroles. The original "worst case: blocks your own
--    delivery" justification missed that DELETE also lets anyone
--    silently re-subscribe ("START") a number that genuinely opted out
--    via STOP (a real POPIA/Meta consent violation), that INSERT lets
--    anyone opt out a third party's number (a business-disruption vector
--    against a competitor's WhatsApp campaigns), and that the public
--    SELECT exposes the entire opted-out-number list to any anonymous
--    caller (PII enumeration) -- none of which were in scope of the
--    original INSERT/DELETE-only review.
--    The one real caller of this table from the browser
--    (src/lib/whatsapp/whatchimp-client.ts, used only by
--    src/components/admin/WhatChimpIntegrationDashboard.tsx, an
--    admin-only tool) always goes through a signed-in session; the real
--    server-side webhook path (backend/routes/whatsapp.js, via
--    backend/shared.js's service-role client) bypasses RLS entirely
--    regardless of these policies. So restricting all three operations
--    to `authenticated` (removing the current unauthenticated-anon
--    access) closes the real exposure above without breaking either
--    real caller.
--
-- 2. system_alerts (467_system_alerts.sql): INSERT policy is
--    `TO authenticated, anon WITH CHECK (true)` -- justified as "no
--    money/PII touched, worst case is noise," which held at the time
--    (nothing read this table back into any UI). Tightening to
--    `authenticated` only as defense-in-depth now, ahead of the
--    designed-but-not-yet-built admin alert feed this table exists for
--    -- an anonymous, unauthenticated caller has no legitimate reason to
--    write a system alert row at all.

DROP POLICY IF EXISTS whatsapp_opt_outs_write ON public.whatsapp_opt_outs;
CREATE POLICY whatsapp_opt_outs_write ON public.whatsapp_opt_outs
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS whatsapp_opt_outs_delete ON public.whatsapp_opt_outs;
CREATE POLICY whatsapp_opt_outs_delete ON public.whatsapp_opt_outs
  FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS whatsapp_opt_outs_read ON public.whatsapp_opt_outs;
CREATE POLICY whatsapp_opt_outs_read ON public.whatsapp_opt_outs
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS system_alerts_authenticated_insert ON public.system_alerts;
CREATE POLICY system_alerts_authenticated_insert ON public.system_alerts
  FOR INSERT TO authenticated WITH CHECK (true);

-- supabase/migrations/470_fix_business_conversations_and_fact_tables_rls.sql
--
-- Two CRITICAL RLS gaps surfaced by a full-codebase audit (2026-12-06),
-- both missed by 469's own fix pass:
--
-- 1. `business_conversations` (036_business_conversations.sql) ORs in
--    `current_setting('app.current_tenant', true) IS NULL` as an escape
--    hatch. Nothing in the live app ever calls set_tenant_context(), so
--    that setting is always NULL on every real request -- the OR branch
--    is always true, degenerating `FOR ALL TO authenticated, anon` to
--    `USING (true) WITH CHECK (true)`. Directly reachable from the
--    browser via src/components/ai/AIBusinessManager.tsx's plain
--    supabase.from('business_conversations') calls: any signed-in (or
--    anonymous) caller can read or corrupt every business's AI-advisor
--    conversation history platform-wide. Fixed by replacing the
--    tenant-setting check with real ownership.
--
-- 2. `is_own_business_or_funder_municipality()` (440_fix_critical_rls_gaps.sql)
--    still reads `auth.jwt() -> 'user_metadata' ->> 'platform_role'`
--    instead of `app_metadata` -- the exact bug class 469 fixed for four
--    *other* policies, missed here because the vulnerable check lives
--    inside a SQL helper function rather than inline policy text, so
--    469's own text-based review never surfaced it. This function gates
--    SELECT on fact_business_registrations, fact_jobs_created,
--    fact_sales_transactions, fact_compliance_completed, and
--    fact_business_funding -- raw per-business rows. Any authenticated
--    user can call `supabase.auth.updateUser({ data: { platform_role:
--    'FUNDER' } })` (an ordinary, un-privileged client SDK call) and
--    immediately read every other business's raw registration/funding/
--    jobs/compliance data platform-wide. Fixed the same way 469 fixed
--    the other four: user_metadata -> app_metadata (only a service-role
--    admin.updateUserById call can ever set app_metadata).

-- ============================================================
-- 1. business_conversations: real ownership, not a tenant-setting
--    escape hatch that's always true in practice.
-- ============================================================

DROP POLICY IF EXISTS rls_tenant_business_conversations ON public.business_conversations;

CREATE POLICY business_conversations_owner_all ON public.business_conversations
  FOR ALL
  TO authenticated
  USING (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS business_conversations_service_role_all ON public.business_conversations;
CREATE POLICY business_conversations_service_role_all ON public.business_conversations
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ============================================================
-- 2. is_own_business_or_funder_municipality: user_metadata -> app_metadata
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_own_business_or_funder_municipality(target_business_id UUID)
RETURNS BOOLEAN AS $$
  SELECT (
    target_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid())
    OR (auth.jwt() -> 'app_metadata' ->> 'platform_role') IN ('FUNDER', 'MUNICIPALITY_ADMIN')
  );
$$ LANGUAGE sql STABLE;

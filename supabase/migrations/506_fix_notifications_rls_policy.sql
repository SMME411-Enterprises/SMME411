-- supabase/migrations/506_fix_notifications_rls_policy.sql
--
-- notifications' only-ever RLS policy (rls_tenant_notifications, since
-- 010_enforce_rls.sql, mechanically rewritten but not logically changed
-- by 480_fix_auth_rls_initplan_current_setting.sql) gated solely on
-- `tenant_id = current_setting('app.current_tenant', true)` -- a session
-- setting nothing in this live app ever sets (no real caller of
-- set_tenant_context()), so tenant_id was always compared against NULL
-- and this policy evaluated false for every real anon/authenticated
-- session, regardless of how much real data existed. The table's writers
-- (src/lib/ai/quiet-ai-engine.ts, src/lib/certificates/CertificateEngine.ts,
-- src/components/public/PublicBusinessProfile.tsx,
-- src/components/compliance/BeneficialOwnership.tsx) that go through the
-- service-role client were unaffected (RLS doesn't apply to it), but any
-- real browser client -- anon or authenticated -- could never read or
-- write a single row.
--
-- Same fix already applied to `businesses` in
-- 481_consolidate_multiple_permissive_policies.sql: OR in a real
-- auth.uid()-based ownership check (the signed-in user owns the business
-- this notification's business_id belongs to) alongside the dead tenant
-- check, which stays as a harmless no-op fallback rather than being
-- ripped out outright. Split FOR ALL into SELECT/INSERT/UPDATE (the only
-- actions anything in this app actually performs on this table --
-- backend/routes/business.js's GET/PUT /notifications routes, and the
-- INSERT-only writers above); no DELETE policy existed for this table
-- before either.
DROP POLICY IF EXISTS rls_tenant_notifications ON public.notifications;

CREATE POLICY notifications_owner_or_tenant_select ON public.notifications
  FOR SELECT TO anon, authenticated
  USING (
    business_id IN (SELECT id FROM businesses WHERE user_id = (select auth.uid()))
    OR tenant_id = (NULLIF((select current_setting('app.current_tenant', true)), ''))::uuid
  );

CREATE POLICY notifications_owner_or_tenant_insert ON public.notifications
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    business_id IN (SELECT id FROM businesses WHERE user_id = (select auth.uid()))
    OR tenant_id = (NULLIF((select current_setting('app.current_tenant', true)), ''))::uuid
  );

CREATE POLICY notifications_owner_or_tenant_update ON public.notifications
  FOR UPDATE TO anon, authenticated
  USING (
    business_id IN (SELECT id FROM businesses WHERE user_id = (select auth.uid()))
    OR tenant_id = (NULLIF((select current_setting('app.current_tenant', true)), ''))::uuid
  )
  WITH CHECK (
    business_id IN (SELECT id FROM businesses WHERE user_id = (select auth.uid()))
    OR tenant_id = (NULLIF((select current_setting('app.current_tenant', true)), ''))::uuid
  );

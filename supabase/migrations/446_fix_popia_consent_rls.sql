-- supabase/migrations/446_fix_popia_consent_rls.sql
--
-- 012_popia_compliance.sql's RLS policy compares
-- tenant_id = current_setting('app.current_tenant', true)::UUID, but
-- nothing in this codebase ever calls set_config('app.current_tenant', ...)
-- and tenant_id is never backfilled on any row either -- both sides are
-- always NULL, and `NULL = NULL` is NULL (not true) in Postgres, so this
-- policy silently denies every read and write from the browser's
-- authenticated/anon Supabase client. src/components/legal/
-- POPIADashboard.tsx and DataSubjectRights.tsx (the real-looking "Save
-- consent" UI on /legal/popia) were falling into their own catch-block
-- fallbacks on every single call, showing a successful save that never
-- actually reached the database. Replaced with the same owner-based
-- policy 402_fix_business_ownership.sql already established for
-- `businesses` itself: a consent/audit row is reachable only through the
-- business that owns it, scoped to that business's real auth.uid() owner.

-- One consent row per (business, consent type) -- needed so the frontend
-- can upsert a toggle by (business_id, consent_type) instead of inventing
-- a non-UUID string as the UUID primary key (which DataSubjectRights.tsx
-- used to do against a different, nonexistent table, and would otherwise
-- fail outright against this real uuid-typed `id` column).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'popia_consent_business_type_unique'
  ) THEN
    ALTER TABLE public.popia_consent
      ADD CONSTRAINT popia_consent_business_type_unique UNIQUE (business_id, consent_type);
  END IF;
END $$;

DROP POLICY IF EXISTS rls_tenant_popia_consent ON public.popia_consent;
CREATE POLICY "popia_consent_owner_all" ON public.popia_consent
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "popia_consent_service_role_all" ON public.popia_consent;
CREATE POLICY "popia_consent_service_role_all" ON public.popia_consent
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- popia_audit_trail.business_id has no FK to businesses (it's a plain
-- UUID column), but the same ownership subquery still applies correctly.
DROP POLICY IF EXISTS rls_tenant_popia_audit_trail ON public.popia_audit_trail;
CREATE POLICY "popia_audit_trail_owner_all" ON public.popia_audit_trail
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "popia_audit_trail_service_role_all" ON public.popia_audit_trail;
CREATE POLICY "popia_audit_trail_service_role_all" ON public.popia_audit_trail
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

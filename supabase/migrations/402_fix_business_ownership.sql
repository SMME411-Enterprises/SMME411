-- supabase/migrations/402_fix_business_ownership.sql
--
-- businesses.user_id has pointed at the wrong table since 001_initial_schema.sql:
-- a FOREIGN KEY to a standalone `users` table that nothing in the live app
-- ever writes to (its only reader, src/lib/auth/RBAC.ts, has zero callers).
-- Every later migration that actually references businesses.user_id
-- (015_beneficial_ownership.sql, 028_business_directory.sql,
-- 400_command_centre.sql's equivalents) assumes it holds a real Supabase
-- Auth user id instead. That mismatch meant a real per-user business could
-- never actually be created -- inserting a row with a real auth.uid() into
-- user_id would fail the old FK, since no matching row exists in `users`.
-- This is very likely why the onboarding wizard fell back to a single
-- hardcoded demo business id for every visitor instead of creating one per
-- signup: the real path silently couldn't work.
ALTER TABLE businesses DROP CONSTRAINT IF EXISTS fk_businesses_user;
ALTER TABLE businesses
  ADD CONSTRAINT fk_businesses_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 004_tenant_isolation.sql's policy references
-- current_setting('app.current_tenant') with no default/missing_ok, which
-- throws for any session that never called set_tenant_context() -- nothing
-- in the live app calls it, so this policy errors out rather than merely
-- denying. tenant_id itself defaults to a fresh random UUID per row
-- (gen_random_uuid(), not shared per business owner), so it was never a
-- working isolation boundary regardless. Replaced with a real owner-based
-- policy consistent with the auth.uid() pattern the rest of the schema
-- already uses.
DROP POLICY IF EXISTS tenant_isolation_businesses ON businesses;

DROP POLICY IF EXISTS "businesses_owner_select" ON businesses;
CREATE POLICY "businesses_owner_select" ON businesses
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_owner_insert" ON businesses;
CREATE POLICY "businesses_owner_insert" ON businesses
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_owner_update" ON businesses;
CREATE POLICY "businesses_owner_update" ON businesses
  FOR UPDATE
  USING (auth.uid() = user_id);

-- The service role (used by backend/shared.js for onboarding writes) reads
-- and writes every business regardless of policy, same as profiles.
DROP POLICY IF EXISTS "businesses_service_role_all" ON businesses;
CREATE POLICY "businesses_service_role_all" ON businesses
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- backend/routes/onboarding.js's /complete handler has always written to
-- cipc_active, registered, sars_active, sars_number, id_verified, id_number
-- and name -- none of which exist on this table (the real name column is
-- business_name). Supabase/PostgREST rejects an UPDATE payload containing
-- an unknown column for the whole request, so every onboarding step that
-- included a CIPC number, SARS pin, or ID number silently failed to
-- persist ANY of that update, including the otherwise-valid
-- onboarding_stage/onboarding_completed columns bundled in the same call.
-- Adding the columns for real, since this verification state is exactly
-- what should be driving trust score elsewhere in the app.
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS cipc_active BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS sars_active BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS sars_number TEXT,
  ADD COLUMN IF NOT EXISTS id_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS id_number TEXT;

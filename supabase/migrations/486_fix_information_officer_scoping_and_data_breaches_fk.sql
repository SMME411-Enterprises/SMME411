-- supabase/migrations/486_fix_information_officer_scoping_and_data_breaches_fk.sql
--
-- information_officer (016_popia_compliance.sql) has no business_id/
-- tenant column at all -- it's a single global record, which is wrong
-- for a multi-tenant platform where each registered company legally
-- needs its own registered Information Officer under POPIA. Its only
-- RLS policy is `FOR SELECT USING (true)` -- the officer's real name,
-- email and phone number are publicly readable to every authenticated
-- user, and there is no INSERT/UPDATE/DELETE policy at all, so nothing
-- short of a migration or the service role could ever populate it.
-- Nothing in the app currently reads or writes this table (confirmed by
-- a full repo grep), so there is no real data to migrate -- this adds
-- the missing column and replaces the policy before any real row exists.
ALTER TABLE information_officer ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES businesses(id) ON DELETE CASCADE;

DROP POLICY IF EXISTS info_officer_view ON information_officer;

CREATE POLICY information_officer_business ON information_officer
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- Admin/compliance-review tooling needs unrestricted access, same pattern
-- used for every other RLS-protected table in this schema (see e.g.
-- beneficial_declarations_service_role_all in
-- 443_fix_beneficial_declarations_rls_and_status.sql).
CREATE POLICY information_officer_service_role_all ON information_officer
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- data_breaches.user_id still references the legacy `users` table from
-- 001_initial_schema.sql, which nothing in the live app inserts into any
-- more (402_fix_business_ownership.sql already repointed businesses.user_id
-- to auth.users for the same reason). Its existing policy
-- (`user_id = auth.uid()`) is correctly shaped, but every real insert
-- setting user_id = auth.uid() -- the obvious real value -- would fail
-- this FK, since the signed-in user's id almost never exists in the
-- empty legacy table. Repointing to auth.users, the same fix already
-- applied to beneficial_owners/beneficial_declarations.declared_by in
-- 443_fix_beneficial_declarations_rls_and_status.sql.
ALTER TABLE data_breaches DROP CONSTRAINT IF EXISTS data_breaches_user_id_fkey;
ALTER TABLE data_breaches ADD CONSTRAINT data_breaches_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

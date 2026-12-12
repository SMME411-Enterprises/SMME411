-- supabase/migrations/443_fix_beneficial_declarations_rls_and_status.sql
--
-- 015_beneficial_ownership.sql enabled RLS on beneficial_declarations but
-- never created a policy for it -- unlike beneficial_owners and
-- securities_register two lines below it, which both got owner-scoped
-- policies. With RLS enabled and zero policies, Postgres denies ALL
-- access to authenticated/anon roles, so every real-Supabase read/write
-- against this table from BeneficialOwnership.tsx (which talks to
-- Supabase directly, there is no backend route for it) has been silently
-- failing: fetchData()'s select swallows the error and just shows
-- "Not Declared" forever, and submitDeclaration()'s insert/update never
-- actually persists. check-rls-policies.js's own audit only flags tables
-- where RLS was never enabled, not RLS-enabled-with-zero-policies, so
-- this gap went undetected.
DROP POLICY IF EXISTS beneficial_declarations_business ON beneficial_declarations;

CREATE POLICY beneficial_declarations_business ON beneficial_declarations
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- Service role needs unrestricted access for admin/CIPC-filing review
-- workflows, same pattern used for every other RLS-protected table in
-- this schema.
DROP POLICY IF EXISTS beneficial_declarations_service_role_all ON beneficial_declarations;

CREATE POLICY beneficial_declarations_service_role_all ON beneficial_declarations
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- src/components/compliance/BeneficialOwnership.tsx's submitDeclaration()
-- sets beneficial_declarations.status to 'declared', and its own inline
-- comment claimed that's a real value in this table's check constraint --
-- it is not: 'declared' is only valid for beneficial_owners.status.
-- beneficial_declarations.status only ever allowed
-- ('draft', 'submitted', 'filed', 'rejected'), so that update has always
-- failed a DB constraint violation even once RLS stopped blocking it.
-- Adding 'declared' here (rather than changing the application code to
-- use 'submitted') keeps the column's own value self-descriptive for a
-- declaration that has been completed by the business but not yet filed
-- with CIPC, mirroring beneficial_owners.status's existing use of the
-- same word for the same real-world state.
ALTER TABLE beneficial_declarations DROP CONSTRAINT IF EXISTS beneficial_declarations_status_check;
ALTER TABLE beneficial_declarations ADD CONSTRAINT beneficial_declarations_status_check
  CHECK (status IN ('draft', 'declared', 'submitted', 'filed', 'rejected'));

-- beneficial_owners.declared_by and beneficial_declarations.declared_by both
-- still reference the legacy `users` table from 001_initial_schema.sql.
-- 402_fix_business_ownership.sql already repointed businesses.user_id's FK
-- from that same legacy table to auth.users (the real one Supabase Auth
-- populates) because nothing ever inserts into public.users any more --
-- these two columns were missed at the time. Left as-is, setting
-- declared_by = auth.uid() (the obvious real value to populate it with)
-- would fail an FK violation on every insert, since the signed-in user's
-- id almost never exists in the empty legacy table.
ALTER TABLE beneficial_owners DROP CONSTRAINT IF EXISTS beneficial_owners_declared_by_fkey;
ALTER TABLE beneficial_owners ADD CONSTRAINT beneficial_owners_declared_by_fkey
  FOREIGN KEY (declared_by) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE beneficial_declarations DROP CONSTRAINT IF EXISTS beneficial_declarations_declared_by_fkey;
ALTER TABLE beneficial_declarations ADD CONSTRAINT beneficial_declarations_declared_by_fkey
  FOREIGN KEY (declared_by) REFERENCES auth.users(id) ON DELETE SET NULL;

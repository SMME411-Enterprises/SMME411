-- supabase/migrations/490_fix_information_officer_initplan_and_index.sql
--
-- Two regressions in 486_fix_information_officer_scoping_and_data_breaches_fk.sql,
-- caught by a fresh Supabase advisors pass:
--
-- 1. information_officer_business's USING/WITH CHECK called auth.uid()
--    directly, re-evaluating it per row -- the exact auth_rls_initplan
--    class of issue this project already swept and fixed everywhere else
--    (see 469/481 and others). Rewritten to (select auth.uid()), same
--    pattern used throughout this schema.
-- 2. The business_id column 486 added had no covering index, so the
--    subquery this policy runs on every row touched would do a full
--    table scan against businesses for every information_officer query.

DROP POLICY IF EXISTS information_officer_business ON information_officer;

CREATE POLICY information_officer_business ON information_officer
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = (select auth.uid())))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = (select auth.uid())));

CREATE INDEX IF NOT EXISTS idx_information_officer_business_id ON information_officer(business_id);

-- Two more findings from the same advisors pass, both pre-dating this
-- session's current window (483_create_feature_flags_table.sql):
--
-- 3. feature_flags.updated_by (REFERENCES auth.users(id)) had no
--    covering index either.
-- 4. feature_flags_admin_write was FOR ALL TO authenticated, which also
--    covers SELECT -- redundant with feature_flags_select_all's FOR
--    SELECT TO public (public already includes authenticated), so every
--    authenticated SELECT evaluated both policies. Scoped to the writes
--    it actually needs to gate; the open SELECT policy is untouched.
CREATE INDEX IF NOT EXISTS idx_feature_flags_updated_by ON public.feature_flags(updated_by);

DROP POLICY IF EXISTS feature_flags_admin_write ON public.feature_flags;

CREATE POLICY feature_flags_admin_write ON public.feature_flags
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));

CREATE POLICY feature_flags_admin_update ON public.feature_flags
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));

CREATE POLICY feature_flags_admin_delete ON public.feature_flags
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));

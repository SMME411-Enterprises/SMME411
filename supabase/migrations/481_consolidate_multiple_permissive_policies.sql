-- Fixes all 39 "multiple_permissive_policies" advisor findings across 11
-- tables. Each finding is a case where 2+ PERMISSIVE policies apply to the
-- same role+action, which Postgres ORs together but evaluates separately
-- (extra planner work with no semantic benefit over one policy with an
-- explicit OR). Resolution per group, chosen by actual logical relationship:
--   - sales: tenant_isolation_sales is a dead duplicate from migration 004,
--     superseded by rls_tenant_sales (migration 010's safer NULLIF guard)
--     but never dropped. Just drop it.
--   - business_passports/event_store/licence_applications/tenants: the two
--     policies' conditions are independent, same role scope -> merge into
--     one policy with an OR'd USING clause, zero role/behavior change.
--   - cc_projects: owner-role condition is a strict subset of the
--     member-view condition -> the ALL policy's SELECT grant is redundant;
--     split ALL into INSERT/UPDATE/DELETE only, leave the view policy as
--     the sole SELECT grant.
--   - mentors/stokvel_pools/success_stories/business_directory: owner
--     condition and public-read condition are independent AND scoped to
--     different roles (authenticated vs public). Split the owner ALL
--     policy into INSERT/UPDATE/DELETE (unchanged) + a SELECT policy
--     scoped to authenticated merging both conditions; narrow the
--     standalone public-read policy from `public` to `anon` (authenticated
--     is now covered by the merged policy; the roles this drops --
--     authenticator/dashboard_user/supabase_privileged_role -- are
--     Supabase-internal connection roles with no real session auth.uid()
--     context, so this condition was never meaningfully reachable by them).
--   - businesses: owner-based and tenant-based access are two independent
--     models on the same table; merge into one OR'd policy per action,
--     scoped to the tenant policy's actual role set (anon, authenticated).
--
-- Verified after applying: Supabase's performance advisor no longer lists
-- multiple_permissive_policies at all (0 remaining findings).

-- sales: drop the dead duplicate
DROP POLICY tenant_isolation_sales ON public.sales;

-- business_passports: merge admin + owner SELECT (same role: public)
DROP POLICY business_passports_admin_select ON public.business_passports;
DROP POLICY business_passports_owner_select ON public.business_passports;
CREATE POLICY business_passports_select ON public.business_passports
  FOR SELECT TO public
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin')
    OR EXISTS (SELECT 1 FROM businesses WHERE businesses.id = business_passports.business_id AND businesses.user_id = (select auth.uid()))
  );

-- event_store: merge admin + owner SELECT (same role: public)
DROP POLICY event_store_admin_select ON public.event_store;
DROP POLICY event_store_owner_select ON public.event_store;
CREATE POLICY event_store_select ON public.event_store
  FOR SELECT TO public
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin')
    OR (aggregate_type = 'business' AND EXISTS (SELECT 1 FROM businesses WHERE businesses.id::text = event_store.aggregate_id AND businesses.user_id = (select auth.uid())))
  );

-- licence_applications: merge admin + owner SELECT (same role: public)
DROP POLICY licence_applications_admin_select ON public.licence_applications;
DROP POLICY licence_applications_owner_select ON public.licence_applications;
CREATE POLICY licence_applications_select ON public.licence_applications
  FOR SELECT TO public
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin')
    OR EXISTS (SELECT 1 FROM businesses WHERE businesses.id = licence_applications.business_id AND businesses.user_id = (select auth.uid()))
  );

-- tenants: "Users can view tenants they belong to" already grants
-- service_role SELECT via its own OR clause, so split "System can manage
-- tenants" to stop contributing a redundant SELECT grant.
DROP POLICY "System can manage tenants" ON public.tenants;
CREATE POLICY tenants_service_role_insert ON public.tenants
  FOR INSERT TO public
  WITH CHECK ((select auth.role()) = 'service_role');
CREATE POLICY tenants_service_role_update ON public.tenants
  FOR UPDATE TO public
  USING ((select auth.role()) = 'service_role')
  WITH CHECK ((select auth.role()) = 'service_role');
CREATE POLICY tenants_service_role_delete ON public.tenants
  FOR DELETE TO public
  USING ((select auth.role()) = 'service_role');

-- cc_projects: owner-role rows are a subset of member rows for SELECT
DROP POLICY "Project owners can manage" ON public.cc_projects;
CREATE POLICY "Project owners can insert" ON public.cc_projects
  FOR INSERT TO authenticated
  WITH CHECK (id IN (SELECT cc_team_members.project_id FROM cc_team_members WHERE cc_team_members.user_id = (select auth.uid()) AND cc_team_members.role = 'owner'));
CREATE POLICY "Project owners can update" ON public.cc_projects
  FOR UPDATE TO authenticated
  USING (id IN (SELECT cc_team_members.project_id FROM cc_team_members WHERE cc_team_members.user_id = (select auth.uid()) AND cc_team_members.role = 'owner'))
  WITH CHECK (id IN (SELECT cc_team_members.project_id FROM cc_team_members WHERE cc_team_members.user_id = (select auth.uid()) AND cc_team_members.role = 'owner'));
CREATE POLICY "Project owners can delete" ON public.cc_projects
  FOR DELETE TO authenticated
  USING (id IN (SELECT cc_team_members.project_id FROM cc_team_members WHERE cc_team_members.user_id = (select auth.uid()) AND cc_team_members.role = 'owner'));

-- mentors: owner ALL + public-read SELECT, independent conditions, split roles
DROP POLICY mentors_owner_manage ON public.mentors;
DROP POLICY mentors_public_read ON public.mentors;
CREATE POLICY mentors_owner_insert ON public.mentors
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY mentors_owner_update ON public.mentors
  FOR UPDATE TO authenticated
  USING (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())))
  WITH CHECK (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY mentors_owner_delete ON public.mentors
  FOR DELETE TO authenticated
  USING (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY mentors_select_authenticated ON public.mentors
  FOR SELECT TO authenticated
  USING (
    business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid()))
    OR is_active = true
  );
CREATE POLICY mentors_select_anon ON public.mentors
  FOR SELECT TO anon
  USING (is_active = true);

-- stokvel_pools: same pattern as mentors
DROP POLICY stokvel_pools_captain_manage ON public.stokvel_pools;
DROP POLICY stokvel_pools_public_read ON public.stokvel_pools;
CREATE POLICY stokvel_pools_captain_insert ON public.stokvel_pools
  FOR INSERT TO authenticated
  WITH CHECK (captain_business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY stokvel_pools_captain_update ON public.stokvel_pools
  FOR UPDATE TO authenticated
  USING (captain_business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())))
  WITH CHECK (captain_business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY stokvel_pools_captain_delete ON public.stokvel_pools
  FOR DELETE TO authenticated
  USING (captain_business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY stokvel_pools_select_authenticated ON public.stokvel_pools
  FOR SELECT TO authenticated
  USING (
    captain_business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid()))
    OR is_active = true
  );
CREATE POLICY stokvel_pools_select_anon ON public.stokvel_pools
  FOR SELECT TO anon
  USING (is_active = true);

-- success_stories: same pattern
DROP POLICY "Business owners can manage their own success stories" ON public.success_stories;
DROP POLICY "Public can view published success stories" ON public.success_stories;
CREATE POLICY success_stories_owner_insert ON public.success_stories
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY success_stories_owner_update ON public.success_stories
  FOR UPDATE TO authenticated
  USING (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())))
  WITH CHECK (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY success_stories_owner_delete ON public.success_stories
  FOR DELETE TO authenticated
  USING (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY success_stories_select_authenticated ON public.success_stories
  FOR SELECT TO authenticated
  USING (
    business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid()))
    OR is_published = true
  );
CREATE POLICY success_stories_select_anon ON public.success_stories
  FOR SELECT TO anon
  USING (is_published = true);

-- business_directory: owner ALL + two SELECT-only (authenticated, public);
-- the public-visibility condition is already a subset of the
-- authenticated-registered condition, so authenticated only needs the merge.
DROP POLICY "Business owners can manage their listing" ON public.business_directory;
DROP POLICY "Authenticated can view registered listings" ON public.business_directory;
DROP POLICY "Public can view published listings" ON public.business_directory;
CREATE POLICY business_directory_owner_insert ON public.business_directory
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY business_directory_owner_update ON public.business_directory
  FOR UPDATE TO authenticated
  USING (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())))
  WITH CHECK (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY business_directory_owner_delete ON public.business_directory
  FOR DELETE TO authenticated
  USING (business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid())));
CREATE POLICY business_directory_select_authenticated ON public.business_directory
  FOR SELECT TO authenticated
  USING (
    business_id IN (SELECT businesses.id FROM businesses WHERE businesses.user_id = (select auth.uid()))
    OR (is_published = true AND visibility = ANY (ARRAY['PUBLIC','REGISTERED_ONLY']))
  );
CREATE POLICY business_directory_select_anon ON public.business_directory
  FOR SELECT TO anon
  USING (is_published = true AND visibility = 'PUBLIC');

-- businesses: owner-based and tenant-based access are independent models;
-- merge into the tenant policy's actual role set (anon, authenticated).
DROP POLICY businesses_owner_insert ON public.businesses;
DROP POLICY businesses_owner_select ON public.businesses;
DROP POLICY businesses_owner_update ON public.businesses;
DROP POLICY rls_tenant_businesses ON public.businesses;
CREATE POLICY businesses_owner_or_tenant_insert ON public.businesses
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    OR tenant_id = (NULLIF((select current_setting('app.current_tenant', true)), ''))::uuid
  );
CREATE POLICY businesses_owner_or_tenant_select ON public.businesses
  FOR SELECT TO anon, authenticated
  USING (
    (select auth.uid()) = user_id
    OR tenant_id = (NULLIF((select current_setting('app.current_tenant', true)), ''))::uuid
  );
CREATE POLICY businesses_owner_or_tenant_update ON public.businesses
  FOR UPDATE TO anon, authenticated
  USING (
    (select auth.uid()) = user_id
    OR tenant_id = (NULLIF((select current_setting('app.current_tenant', true)), ''))::uuid
  )
  WITH CHECK (
    (select auth.uid()) = user_id
    OR tenant_id = (NULLIF((select current_setting('app.current_tenant', true)), ''))::uuid
  );

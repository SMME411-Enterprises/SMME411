-- supabase/migrations/501_fix_zone_captain_applications_initplan.sql
--
-- zone_captain_applications_owner_insert/owner_read (500_zone_captain_
-- applications.sql) called bare auth.uid() in their WITH CHECK/USING
-- clauses, re-evaluating it once per row. The same pattern was already
-- fixed project-wide in migrations 479/480; 500 just missed it. Wrap it
-- in (select auth.uid()) so Postgres evaluates it once per query instead.

DROP POLICY IF EXISTS zone_captain_applications_owner_insert ON public.zone_captain_applications;
CREATE POLICY zone_captain_applications_owner_insert
  ON public.zone_captain_applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    business_id IN (
      SELECT businesses.id FROM public.businesses
      WHERE businesses.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS zone_captain_applications_owner_read ON public.zone_captain_applications;
CREATE POLICY zone_captain_applications_owner_read
  ON public.zone_captain_applications
  FOR SELECT
  TO authenticated
  USING (
    business_id IN (
      SELECT businesses.id FROM public.businesses
      WHERE businesses.user_id = (select auth.uid())
    )
  );

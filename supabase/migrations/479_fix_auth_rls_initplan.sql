-- Fixes the Supabase "auth_rls_initplan" performance advisor: RLS policies
-- calling auth.uid()/auth.jwt()/auth.role() directly in their USING/WITH
-- CHECK clauses cause Postgres to re-evaluate that call once per row
-- instead of once per query. Wrapping each call as (select auth.uid())
-- etc. is Postgres/Supabase's documented fix -- it makes the call an
-- InitPlan the planner evaluates once, with zero change in behavior since
-- auth.uid()/jwt()/role() are STABLE within a statement.
--
-- Rather than hand-transcribing ~95 distinct policy definitions (risky in
-- a security-sensitive area), this generates and executes the exact
-- DROP POLICY/CREATE POLICY pair for every affected policy directly from
-- the live pg_policies catalog, using regexp_replace to perform the
-- mechanical substitution and format() to safely quote identifiers.
DO $$
DECLARE
  r RECORD;
  new_qual text;
  new_with_check text;
  sql_stmt text;
  n int := 0;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname='public'
    AND (
      (qual IS NOT NULL AND qual ~ 'auth\.(uid|jwt|role)\s*\(\s*\)' AND qual !~ '\(select\s+auth\.(uid|jwt|role)\s*\(\s*\)\)')
      OR
      (with_check IS NOT NULL AND with_check ~ 'auth\.(uid|jwt|role)\s*\(\s*\)' AND with_check !~ '\(select\s+auth\.(uid|jwt|role)\s*\(\s*\)\)')
    )
  LOOP
    new_qual := CASE WHEN r.qual IS NULL THEN NULL ELSE
      regexp_replace(
        regexp_replace(
          regexp_replace(r.qual, 'auth\.uid\s*\(\s*\)', '(select auth.uid())', 'g'),
          'auth\.jwt\s*\(\s*\)', '(select auth.jwt())', 'g'),
        'auth\.role\s*\(\s*\)', '(select auth.role())', 'g')
    END;
    new_with_check := CASE WHEN r.with_check IS NULL THEN NULL ELSE
      regexp_replace(
        regexp_replace(
          regexp_replace(r.with_check, 'auth\.uid\s*\(\s*\)', '(select auth.uid())', 'g'),
          'auth\.jwt\s*\(\s*\)', '(select auth.jwt())', 'g'),
        'auth\.role\s*\(\s*\)', '(select auth.role())', 'g')
    END;

    EXECUTE format('DROP POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);

    sql_stmt := format('CREATE POLICY %I ON %I.%I FOR %s TO %s',
      r.policyname, r.schemaname, r.tablename, r.cmd, array_to_string(r.roles, ', '));
    IF new_qual IS NOT NULL THEN
      sql_stmt := sql_stmt || format(' USING (%s)', new_qual);
    END IF;
    IF new_with_check IS NOT NULL THEN
      sql_stmt := sql_stmt || format(' WITH CHECK (%s)', new_with_check);
    END IF;

    EXECUTE sql_stmt;
    n := n + 1;
  END LOOP;

  RAISE NOTICE 'Rewrote % RLS policies to wrap auth.*() calls in (select ...)', n;
END $$;

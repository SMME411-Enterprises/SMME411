-- Follow-up to 479: that migration only targeted auth.uid()/jwt()/role()
-- calls. The advisor's auth_rls_initplan lint also flags current_setting()
-- calls re-evaluated per row, which 7 older tenant-isolation policies
-- (rls_tenant_users/sales/compliance_records/notifications/audit_logs/
-- businesses, tenant_isolation_sales) use directly via
-- current_setting('app.current_tenant', ...) instead of auth.uid(). Same
-- fix, same mechanical generation approach: wrap each current_setting(...)
-- call as (select current_setting(...)).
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
      (qual IS NOT NULL AND qual ~ 'current_setting\s*\(' AND qual !~ '\(select\s+current_setting\s*\(')
      OR
      (with_check IS NOT NULL AND with_check ~ 'current_setting\s*\(' AND with_check !~ '\(select\s+current_setting\s*\(')
    )
  LOOP
    new_qual := CASE WHEN r.qual IS NULL THEN NULL ELSE
      regexp_replace(r.qual, '(current_setting\s*\([^)]*\))', '(select \1)', 'g')
    END;
    new_with_check := CASE WHEN r.with_check IS NULL THEN NULL ELSE
      regexp_replace(r.with_check, '(current_setting\s*\([^)]*\))', '(select \1)', 'g')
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

  RAISE NOTICE 'Rewrote % RLS policies to wrap current_setting() calls in (select ...)', n;
END $$;

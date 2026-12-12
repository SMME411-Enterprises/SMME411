-- sql/verify-rls.sql

-- Check RLS is enabled on all tables
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename NOT IN ('migrations', '_prisma_migrations', 'migration_history')
ORDER BY tablename;

-- Verify RLS policies exist
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- Test tenant isolation (manual query)
-- This should return 0 rows if RLS is working
SELECT
  b.*,
  c.*,
  w.*
FROM businesses b
LEFT JOIN certifications c ON c.business_id = b.id
LEFT JOIN wallet w ON w.business_id = b.id
WHERE b.tenant_id = 'not-my-tenant-id';

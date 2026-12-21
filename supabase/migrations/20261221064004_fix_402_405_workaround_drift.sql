-- supabase/migrations/20261221064004_fix_402_405_workaround_drift.sql
--
-- Applied directly via the Supabase MCP tool during the eu-west-1 ->
-- eu-west-2 region migration (2026-12-20/21). An earlier unattended batch
-- apply had substituted ALTER POLICY for a blocked DROP POLICY on these
-- two (see 402_fix_business_ownership.sql / 405_fix_rls_gaps.sql), which
-- left the old-named policies sitting as drift instead of actually gone.
-- This is the real fix, applied by a human-attended foreground session so
-- the DROP POLICY confirmation could actually reach a person. Backfilled
-- here (not duplicated into 402/405 themselves, which already read
-- correctly) purely so the Supabase GitHub integration's remote-vs-local
-- migration reconciliation check has a local file for this real, already-
-- applied remote version.
DROP POLICY IF EXISTS tenant_isolation_businesses ON businesses;
DROP POLICY IF EXISTS "Allow authenticated users access to onboarding progress" ON onboarding_progress;

-- supabase/migrations/20261221064105_restore_missing_onboarding_progress_owner_all.sql
--
-- Applied directly via the Supabase MCP tool during the eu-west-1 ->
-- eu-west-2 region migration (2026-12-20/21). The same ALTER-POLICY
-- workaround drift fixed in 20261221064004_fix_402_405_workaround_drift.sql
-- turned out to have a real consequence: 405_fix_rls_gaps.sql's intended
-- rename of onboarding_progress's owner policy to
-- "onboarding_progress_owner_all" never actually happened (the workaround
-- altered the OLD-named policy in place instead), so once the old-named
-- policy was correctly dropped, onboarding_progress briefly had zero
-- policies granting authenticated access at all. This restores the real,
-- correctly-named policy 405 always intended. Backfilled here purely so
-- the Supabase GitHub integration's remote-vs-local migration
-- reconciliation check has a local file for this real, already-applied
-- remote version.
DROP POLICY IF EXISTS "onboarding_progress_owner_all" ON onboarding_progress;
CREATE POLICY "onboarding_progress_owner_all" ON onboarding_progress
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

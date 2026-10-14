-- supabase/migrations/405_fix_rls_gaps.sql
-- Fixes three RLS gaps found in a full-system audit:
--
-- 1. onboarding_progress (038_onboarding_schema.sql) was created with
--    `FOR ALL TO authenticated USING (true) WITH CHECK (true)` -- any
--    logged-in user could read or overwrite ANY other business's
--    onboarding step status/answers directly via the Supabase REST API,
--    completely undermining the ownership checks backend/routes/onboarding.js
--    adds on top.
--
-- 2. kazang_merchants / kazang_transactions / kazang_wallets /
--    kazang_daily_summary (200_kazang_integration.sql) compare
--    `business_id = auth.uid()`, but business_id is a businesses-table UUID,
--    not the signed-in user's own auth UID (contrast with the correct
--    `business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())`
--    pattern used everywhere else, e.g. 403_crm_schema.sql). These policies
--    can never match a real row, so a business owner can't see their own
--    Kazang data via a direct Supabase query, and (worse) there was no
--    service-role policy on kazang_daily_summary at all.
--
-- 3. gemini_indexed_files / gemini_searches / gemini_qa
--    (304_gemini_file_search.sql) were created with RLS never enabled --
--    any authenticated caller could read or write any other business's
--    indexed documents, searches, and Q&A history directly.

-- 1. onboarding_progress: scope to the caller's own business.
DROP POLICY IF EXISTS "Allow authenticated users access to onboarding progress" ON onboarding_progress;

CREATE POLICY "onboarding_progress_owner_all" ON onboarding_progress
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "onboarding_progress_service_role_all" ON onboarding_progress
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 2. Kazang tables: fix the business_id = auth.uid() comparison.
DROP POLICY IF EXISTS "Business can view own merchants" ON kazang_merchants;
CREATE POLICY "Business can view own merchants" ON kazang_merchants
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Business can view own transactions" ON kazang_transactions;
CREATE POLICY "Business can view own transactions" ON kazang_transactions
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Business can view own wallet" ON kazang_wallets;
CREATE POLICY "Business can view own wallet" ON kazang_wallets
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Business can view own summary" ON kazang_daily_summary;
CREATE POLICY "Business can view own summary" ON kazang_daily_summary
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- kazang_daily_summary had RLS enabled with no service-role policy at all,
-- so the backend's own writes (via calculate_kazang_daily_summary / the
-- upsert in completeKazangTransaction) had no explicit grant.
CREATE POLICY "Service role can manage summary" ON kazang_daily_summary
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 3. Gemini file-search tables: enable RLS, scope reads/writes to the
-- caller's own business, and let the service-role backend manage all rows.
ALTER TABLE gemini_indexed_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE gemini_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE gemini_qa ENABLE ROW LEVEL SECURITY;

CREATE POLICY "gemini_indexed_files_owner_all" ON gemini_indexed_files
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
CREATE POLICY "gemini_indexed_files_service_role_all" ON gemini_indexed_files
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "gemini_searches_owner_all" ON gemini_searches
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
CREATE POLICY "gemini_searches_service_role_all" ON gemini_searches
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "gemini_qa_owner_all" ON gemini_qa
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));
CREATE POLICY "gemini_qa_service_role_all" ON gemini_qa
  FOR ALL TO service_role USING (true) WITH CHECK (true);

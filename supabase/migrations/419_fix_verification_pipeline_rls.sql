-- supabase/migrations/419_fix_verification_pipeline_rls.sql
--
-- 035_verification_pipeline.sql's own-business policies compared
-- verification_requests.business_id (a UUID FK to businesses.id) directly
-- to auth.uid() -- the same class of bug fixed repeatedly elsewhere for
-- other tables (see 402_fix_business_ownership.sql, 415_...): business_id
-- is never equal to auth.uid(), so this always evaluated false for a real
-- user, denying them their own rows. backend/routes/trust/verification.js
-- (the only live consumer right now) uses the service-role client and so
-- was never blocked by this, but src/lib/verification/verification-pipeline.ts
-- queries these tables directly as a signed-in user and would hit this
-- exact bug if it's ever wired up. verified_documents and verification_logs
-- had RLS enabled with no policies at all -- not broken today (nothing
-- queries them directly as an authenticated user), but any future direct
-- client read/write would be silently denied with no policy to explain why.

DROP POLICY IF EXISTS "Business can view own verification requests" ON verification_requests;
CREATE POLICY "Business can view own verification requests"
  ON verification_requests
  FOR SELECT
  TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Business can create verification requests" ON verification_requests;
CREATE POLICY "Business can create verification requests"
  ON verification_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "verified_documents_owner_select" ON verified_documents;
CREATE POLICY "verified_documents_owner_select"
  ON verified_documents
  FOR SELECT
  TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "verified_documents_service_role_all" ON verified_documents;
CREATE POLICY "verified_documents_service_role_all"
  ON verified_documents
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- verification_logs has no business_id of its own -- ownership is via its
-- request_id -> verification_requests.business_id chain.
DROP POLICY IF EXISTS "verification_logs_owner_select" ON verification_logs;
CREATE POLICY "verification_logs_owner_select"
  ON verification_logs
  FOR SELECT
  TO authenticated
  USING (
    request_id IN (
      SELECT id FROM verification_requests
      WHERE business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "verification_logs_service_role_all" ON verification_logs;
CREATE POLICY "verification_logs_service_role_all"
  ON verification_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

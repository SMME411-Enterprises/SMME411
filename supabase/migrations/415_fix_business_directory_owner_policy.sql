-- supabase/migrations/415_fix_business_directory_owner_policy.sql
--
-- business_directory's "Business owners can manage their listing" policy
-- (028_business_directory.sql) compares business_id -- a business's own
-- UUID -- directly to auth.uid(), the signed-in USER's id. Those are never
-- the same value (same class of bug already fixed for businesses itself in
-- 402_fix_business_ownership.sql), so this policy has never actually let a
-- real business owner manage their own directory listing; it silently
-- denies everyone except service_role/superuser. Comparing through
-- businesses.user_id instead, the same real ownership chain used
-- everywhere else this session.
DROP POLICY IF EXISTS "Business owners can manage their listing" ON business_directory;
CREATE POLICY "Business owners can manage their listing"
  ON business_directory
  FOR ALL
  TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- Same bug, same fix, for the tenant-admin policy on the same table --
-- current_setting('app.current_tenant')/set_tenant_context() is never
-- actually called anywhere in the live app (already established in
-- 402_fix_business_ownership.sql), so this policy has always been dead.
-- Dropping it rather than leaving a non-functional policy that implies a
-- tenant-isolation guarantee this schema doesn't actually enforce.
DROP POLICY IF EXISTS "Tenant admins can manage tenant listings" ON business_directory;

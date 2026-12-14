-- supabase/migrations/497_tighten_partner_referrals_select.sql
--
-- 409_agency_partners_and_referrals.sql's partner_referrals_authenticated_select
-- policy lets ANY authenticated user read EVERY partner's entire referral
-- pipeline (submitted_business_name, submitted_owner_name,
-- submitted_location, submitted_employees, submitted_revenue) -- its own
-- comment rationalized this as a stopgap ("no partner-user identity
-- mapping yet"), but every real caller of this table (backend/routes/
-- partners.js, disbursements.js) already goes through the service-role
-- client, which bypasses RLS entirely -- confirmed via repo-wide grep:
-- there is no direct client-side Supabase call against this table
-- anywhere. This policy was therefore never needed by any real frontend
-- code; it only ever controlled what a signed-in user's own JWT could
-- read by calling Supabase's PostgREST endpoint directly (a path that
-- exists independent of what this app's own frontend code calls), which
-- is real cross-partner PII exposure with no legitimate caller relying
-- on it.
--
-- Unlike agency_partners (no user_id column at all), partner_referrals
-- already has `submitted_by UUID REFERENCES auth.users(id)` -- the same
-- column the INSERT policy already scopes writes by -- so SELECT can be
-- scoped to it too without any new schema or breaking the admin-gated
-- backend routes (service-role, unaffected by RLS).
DROP POLICY IF EXISTS "partner_referrals_authenticated_select" ON partner_referrals;
CREATE POLICY "partner_referrals_authenticated_select" ON partner_referrals
  FOR SELECT TO authenticated USING (submitted_by = (select auth.uid()));

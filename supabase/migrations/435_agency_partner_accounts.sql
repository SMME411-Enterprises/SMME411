-- supabase/migrations/435_agency_partner_accounts.sql
--
-- Real distribution infrastructure for agency partners (SEDA/SEFA/NYDA/dti/
-- municipalities) to refer businesses to SMME411 once an actual partnership
-- is onboarded by an admin -- this does NOT seed or imply any such
-- partnership exists; agency_partners still has zero rows unless an admin
-- explicitly creates one via PartnerPortal.tsx / POST /api/partners.
--
-- 409_agency_partners_and_referrals.sql's own comment already flagged the
-- gap this closes: "there is no real partner-user identity mapping yet (no
-- user_id column on this table)". Adding it lets a real agency contact sign
-- into their own scoped dashboard instead of agency_partners data being
-- readable by any signed-in user via direct client/RLS access (previously
-- true for agency_partners and partner_referrals alike -- including the
-- agency_partners bank_account_number/api_key/webhook_url columns). All
-- real reads now go through backend/routes/partners.js (admin-gated, or
-- self-scoped via the new /me routes using the service-role key), so the
-- broad "any authenticated user" SELECT policies are no longer needed and
-- are removed.

ALTER TABLE agency_partners ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

DROP INDEX IF EXISTS idx_agency_partners_user;
CREATE UNIQUE INDEX idx_agency_partners_user ON agency_partners(user_id) WHERE user_id IS NOT NULL;

DROP POLICY IF EXISTS "agency_partners_authenticated_select" ON agency_partners;
DROP POLICY IF EXISTS "agency_partners_own_select" ON agency_partners;
CREATE POLICY "agency_partners_own_select" ON agency_partners
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "partner_referrals_authenticated_select" ON partner_referrals;
DROP POLICY IF EXISTS "partner_referrals_own_select" ON partner_referrals;
CREATE POLICY "partner_referrals_own_select" ON partner_referrals
  FOR SELECT TO authenticated
  USING (partner_id IN (SELECT id FROM agency_partners WHERE user_id = auth.uid()));

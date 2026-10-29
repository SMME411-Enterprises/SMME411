-- supabase/migrations/440_fix_critical_rls_gaps.sql
--
-- Fresh full-system audit (2026-10-21) found four real, exploitable RLS
-- gaps that survived the earlier triage passes (402/404/407/408/422/438/439).
-- All four fail the same way: a business (or anyone signed in, or anyone
-- at all) can read or write data this app's own trust/compliance/funding
-- decisions depend on, bypassing the real verification flow entirely via
-- the anon/authenticated Supabase client directly. Read-only recon that
-- found these is recorded in this session; this migration is the fix.

-- ============================================================
-- 1. businesses: trust_level/verification_state/cipc_active/sars_active/
--    id_verified/bbbee_level are compliance attestations, not "my own
--    data" a business should be able to self-certify. 404_protect_trust_score.sql
--    and 407_certificate_issuance_hardening.sql already established this
--    exact pattern for trust_score/trustScore/certification_level --
--    extending it to the remaining columns that 402/404's own migrations
--    added but never protected. `status` (001_initial_schema.sql, plain
--    active/inactive listing visibility) is deliberately left out here --
--    that's an operational toggle a business legitimately self-manages,
--    not a compliance claim.
-- ============================================================
CREATE OR REPLACE FUNCTION protect_business_compliance_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('role', true) IS DISTINCT FROM 'service_role' THEN
    NEW.trust_level := OLD.trust_level;
    NEW.verification_state := OLD.verification_state;
    NEW.cipc_active := OLD.cipc_active;
    NEW.sars_active := OLD.sars_active;
    NEW.id_verified := OLD.id_verified;
    NEW.bbbee_level := OLD.bbbee_level;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_business_compliance_columns ON businesses;
CREATE TRIGGER trg_protect_business_compliance_columns
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION protect_business_compliance_columns();

-- ============================================================
-- 2. business_verifications: owner had FOR ALL (032_trust_centre.sql),
--    meaning any business owner could directly upsert their own row
--    setting bank_verified/cipc_verified/tax_verified/id_verified to
--    true, bypassing TrustStackService.verifyElement() entirely and
--    firing trigger_update_trust_progress() straight to "Funding Ready".
--    The real write path (src/lib/trust/trust-stack-service.ts) already
--    only ever runs through createServerSupabaseClient() from backend
--    routes (trust/verification.js, trust/scoring.js,
--    admin/verification-review.js) -- service_role, which bypasses RLS
--    regardless -- so owners never needed direct write access at all.
-- ============================================================
DROP POLICY IF EXISTS "business_verifications_owner_all" ON business_verifications;
CREATE POLICY "business_verifications_owner_select" ON business_verifications
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

-- business_verifications_service_role_all already exists (032) and is left
-- as-is.

-- ============================================================
-- 3. agency_partners: the "browsable by any signed-in user" SELECT
--    (409_agency_partners_and_referrals.sql) exposes bank_account_number,
--    bank_branch_code, bank_name, and api_key/webhook_url columns on the
--    same row to any authenticated user. Confirmed by grep that the only
--    real reader of this table anywhere in src/ or backend/ is
--    backend/routes/partners.js, which already uses the service-role
--    client (bypasses RLS) and already exposes a safe, column-filtered
--    public endpoint (GET /:partnerId/public, selecting only id/name/type/
--    status) for the partner directory the frontend actually uses -- so
--    this broad policy had no legitimate caller to begin with.
-- ============================================================
DROP POLICY IF EXISTS "agency_partners_authenticated_select" ON agency_partners;
-- agency_partners_service_role_all (409) already covers every real need.

-- ============================================================
-- 4. fact_business_registrations / fact_business_funding /
--    fact_jobs_created / fact_sales_transactions /
--    fact_compliance_completed (439_triage_unreviewed_legacy_rls_baseline.sql):
--    granted "Public can read" TO anon, authenticated USING (true). 439's
--    own comment calls these "aggregate warehouse facts, genuinely meant
--    to be publicly readable" -- but per their real schema
--    (412_investor_commitments_and_impact_warehouse_fix.sql), every one of
--    these is a raw per-business row (business_id + an individual
--    amount/date), not an aggregate. The sibling impact_warehouse_logs
--    table (005) deliberately required a FUNDER/MUNICIPALITY_ADMIN
--    platform_role and real aggregation instead -- apply the same
--    platform_role gate here, scoped to either your own business or that
--    role, and stop granting anon anything beyond a real aggregate.
-- ============================================================
CREATE OR REPLACE FUNCTION is_own_business_or_funder_municipality(target_business_id UUID)
RETURNS BOOLEAN AS $$
  SELECT (
    target_business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())
    OR (auth.jwt() -> 'user_metadata' ->> 'platform_role') IN ('FUNDER', 'MUNICIPALITY_ADMIN')
  );
$$ LANGUAGE sql STABLE;

DROP POLICY IF EXISTS "Public can read fact_business_registrations" ON fact_business_registrations;
CREATE POLICY "fact_business_registrations_scoped_select" ON fact_business_registrations
  FOR SELECT TO authenticated
  USING (is_own_business_or_funder_municipality(business_id));
DROP POLICY IF EXISTS "fact_business_registrations_service_role_all" ON fact_business_registrations;
CREATE POLICY "fact_business_registrations_service_role_all" ON fact_business_registrations
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can read fact_jobs_created" ON fact_jobs_created;
CREATE POLICY "fact_jobs_created_scoped_select" ON fact_jobs_created
  FOR SELECT TO authenticated
  USING (is_own_business_or_funder_municipality(business_id));
DROP POLICY IF EXISTS "fact_jobs_created_service_role_all" ON fact_jobs_created;
CREATE POLICY "fact_jobs_created_service_role_all" ON fact_jobs_created
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can read fact_sales_transactions" ON fact_sales_transactions;
CREATE POLICY "fact_sales_transactions_scoped_select" ON fact_sales_transactions
  FOR SELECT TO authenticated
  USING (is_own_business_or_funder_municipality(business_id));
DROP POLICY IF EXISTS "fact_sales_transactions_service_role_all" ON fact_sales_transactions;
CREATE POLICY "fact_sales_transactions_service_role_all" ON fact_sales_transactions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can read fact_compliance_completed" ON fact_compliance_completed;
CREATE POLICY "fact_compliance_completed_scoped_select" ON fact_compliance_completed
  FOR SELECT TO authenticated
  USING (is_own_business_or_funder_municipality(business_id));
DROP POLICY IF EXISTS "fact_compliance_completed_service_role_all" ON fact_compliance_completed;
CREATE POLICY "fact_compliance_completed_service_role_all" ON fact_compliance_completed
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public can read fact_business_funding" ON fact_business_funding;
CREATE POLICY "fact_business_funding_scoped_select" ON fact_business_funding
  FOR SELECT TO authenticated
  USING (is_own_business_or_funder_municipality(business_id));
DROP POLICY IF EXISTS "fact_business_funding_service_role_all" ON fact_business_funding;
CREATE POLICY "fact_business_funding_service_role_all" ON fact_business_funding
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- src/components/home/HeroSection.tsx is the one genuine anon (public
-- homepage, no sign-in) consumer, and it only ever needs a single total
-- (sum of approved funding) -- never per-business rows. A plain view
-- (owned by the migration role, not security_invoker) runs with the
-- view owner's privileges rather than the querying role's RLS, so this
-- exposes exactly that one aggregate number without reopening row-level
-- access to anon.
CREATE OR REPLACE VIEW public_funding_summary AS
SELECT COALESCE(SUM(amount), 0)::NUMERIC AS total_approved_funding
FROM fact_business_funding
WHERE status = 'approved';

GRANT SELECT ON public_funding_summary TO anon, authenticated;

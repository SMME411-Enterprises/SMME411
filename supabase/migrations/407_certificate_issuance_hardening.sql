-- supabase/migrations/407_certificate_issuance_hardening.sql
--
-- Certificate issuance is being moved end-to-end onto a real payment
-- integration (Payfast) and a service-role-only backend route
-- (backend/routes/certificates.js). This migration closes the gaps that
-- would otherwise undermine that:
--
-- 1. `businesses.certification_level` has never actually existed as a
--    column -- CertificateEngine.updatePublicProfile() has always sent
--    `.update({ certification_level: level })` against a real Supabase
--    project, which PostgREST rejects outright for referencing an unknown
--    column, so a business's displayed certification level has never
--    actually persisted anywhere real. Adding it for real.
-- 2. Even with that column added, `businesses_owner_update`
--    (402_fix_business_ownership.sql) lets an authenticated owner update
--    ANY column on their own row, including certification_level --
--    exactly the class of bug 404_protect_trust_score.sql already fixed
--    for trust_score. The same client-side exploit applies here: anyone
--    could run `supabase.from('businesses').update({certification_level:
--    'elite'}).eq('id', myId)` directly and claim Elite status with no
--    certificate ever issued. Protect it the same way.
-- 3. `certifications` and `badges` both have RLS *enabled*
--    (010_enforce_rls.sql) but were never given a single policy -- with
--    zero policies, every role except service_role/superuser is denied
--    ALL access, not just writes. That means CertificateEngine's own
--    client-side inserts have always been rejected by RLS against a real
--    project (silently, since the insert's error was never checked), and
--    the public "Verify Business" flow could never actually read a
--    certificate by its verification hash either. Real policies: anyone
--    can read (certificates are meant to be publicly verifiable by
--    funders/customers via QR code), only service_role can write.
-- 4. `certificate_purchases` tracks the Payfast payment lifecycle for a
--    paid certification tier so the ITN webhook has something durable and
--    idempotent to confirm against.
-- 5. `certificate_fee_ledger` (originally named `wallet_transactions` here)
--    -- the certification fee debit record the ITN handler writes on a
--    confirmed payment has never actually persisted anywhere real.
--    Creating a real table for it, named for what it actually is: a
--    write-only audit record of the Payfast fee charge, not a mutation of
--    any real wallet balance (the fee was already collected externally via
--    Payfast, so there's no wallet balance to debit here). Named
--    `wallet_transactions` originally, which collided with
--    468_wallet_and_pos_sync.sql's real, later-added `wallet_transactions`
--    table (the actual backend-synced wallet ledger balance.js reads and
--    writes) -- same table name, two incompatible schemas and two
--    unrelated live callers (this file's ITN handler vs.
--    backend/routes/wallet.js). Since `CREATE TABLE IF NOT EXISTS` runs in
--    file order, this one (407) would always win on a fresh database,
--    silently breaking every real wallet.js insert (unknown wallet_id/
--    payment_method columns, and a type CHECK that rejects 'deposit'/
--    'withdrawal'/...). Renamed here before this ever ran against a real
--    project (confirmed via a fresh project's empty migration history) --
--    no data migration needed.
--
-- NOTE (historical): this migration originally left a note here that
-- agency_partners/agency_commissions didn't exist yet, and that the ITN
-- handler's best-effort agency-commission crediting therefore stayed inert.
-- 409_agency_partners_and_referrals.sql has since created a real
-- agency_partners table for the separate, properly-designed referral/agency
-- network (src/lib/partners/AgencyDistribution.ts, backend/routes/
-- partners.js) -- backend/routes/certificates.js's ITN handler no longer
-- attempts to write to it (that dead code used the wrong column semantics
-- and trusted an unverified client-supplied agencyId); see that file's
-- comments.

ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS certification_level TEXT;

CREATE OR REPLACE FUNCTION protect_certification_level_column()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('role', true) IS DISTINCT FROM 'service_role' THEN
    NEW.certification_level := OLD.certification_level;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_certification_level ON businesses;
CREATE TRIGGER trg_protect_certification_level
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION protect_certification_level_column();

-- Certifications: publicly readable (verification is the whole point),
-- writable only by the backend's service-role connection.
DROP POLICY IF EXISTS "certifications_public_select" ON certifications;
CREATE POLICY "certifications_public_select" ON certifications
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "certifications_service_role_all" ON certifications;
CREATE POLICY "certifications_service_role_all" ON certifications
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Badges: same shape -- embeddable badges are fetched from public sites.
DROP POLICY IF EXISTS "badges_public_select" ON badges;
CREATE POLICY "badges_public_select" ON badges
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "badges_service_role_all" ON badges;
CREATE POLICY "badges_service_role_all" ON badges
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS certificate_purchases (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('member', 'verified', 'trusted', 'elite')),
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'ZAR',
  gateway TEXT NOT NULL DEFAULT 'payfast',
  gateway_reference TEXT,
  agency_id TEXT,
  agency_commission NUMERIC(12,2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_certificate_purchases_business ON certificate_purchases(business_id);
CREATE INDEX IF NOT EXISTS idx_certificate_purchases_status ON certificate_purchases(status);

ALTER TABLE certificate_purchases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "certificate_purchases_owner_select" ON certificate_purchases;
CREATE POLICY "certificate_purchases_owner_select" ON certificate_purchases
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "certificate_purchases_service_role_all" ON certificate_purchases;
CREATE POLICY "certificate_purchases_service_role_all" ON certificate_purchases
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS certificate_fee_ledger (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('debit', 'credit')),
  category TEXT,
  status TEXT NOT NULL DEFAULT 'cleared',
  reference TEXT,
  description TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certificate_fee_ledger_business ON certificate_fee_ledger(business_id);

ALTER TABLE certificate_fee_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "certificate_fee_ledger_owner_select" ON certificate_fee_ledger;
CREATE POLICY "certificate_fee_ledger_owner_select" ON certificate_fee_ledger
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "certificate_fee_ledger_service_role_all" ON certificate_fee_ledger;
CREATE POLICY "certificate_fee_ledger_service_role_all" ON certificate_fee_ledger
  FOR ALL TO service_role USING (true) WITH CHECK (true);

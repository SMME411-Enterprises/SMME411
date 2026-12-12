-- supabase/migrations/409_agency_partners_and_referrals.sql
--
-- The referral/agency commission vertical (src/lib/partners/
-- AgencyDistribution.ts, src/components/partners/PartnerPortal.tsx) has
-- never been able to persist anything against a real Supabase project:
--
-- 1. agency_partners, partner_referrals were read/written directly but
--    NEVER created by any prior migration (grep confirms no CREATE TABLE
--    for either). The code compensated by silently self-seeding
--    hardcoded demo data into these (nonexistent, then real-but-empty)
--    tables on every cold read -- an anti-pattern that would otherwise
--    plant fake partners/referrals into a real production database.
-- 2. processReferral() used to create a brand-new `businesses` row
--    directly from unverified, partner-submitted form data -- with no
--    owning user account (businesses.user_id is NOT NULL, so this could
--    never have worked against the real schema anyway) and no
--    verification step. This migration's referral row instead stores the
--    submission as unverified metadata; a real business_id is only
--    attached once an admin confirms a real, independently-registered
--    business (its own signup, its own user_id) actually corresponds to
--    the referral.
-- 3. There was no real payout rail for commission, same gap already
--    solved for loans in 408_funding_real_tables_and_disbursement.sql:
--    agency_commission_payouts follows the identical bank-batch-CSV +
--    confirmed-bank-reference pattern.

CREATE TABLE IF NOT EXISTS agency_partners (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('sefa', 'nyda', 'seda', 'dti', 'municipality')),
  region TEXT,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  api_key TEXT,
  webhook_url TEXT,
  commission NUMERIC(10,2) NOT NULL DEFAULT 0,
  monthly_minimum INTEGER NOT NULL DEFAULT 0,
  can_onboard BOOLEAN NOT NULL DEFAULT true,
  can_view_reports BOOLEAN NOT NULL DEFAULT true,
  can_refer BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('active', 'inactive', 'pending')),
  bank_account_number TEXT,
  bank_name TEXT,
  bank_branch_code TEXT,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  last_active TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agency_commission_payouts (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES agency_partners(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  referral_ids TEXT[] NOT NULL DEFAULT '{}',
  beneficiary_name TEXT NOT NULL,
  beneficiary_bank TEXT,
  beneficiary_account_number TEXT,
  beneficiary_branch_code TEXT,
  batch_reference TEXT NOT NULL,
  batch_generated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'pending_confirmation' CHECK (status IN ('pending_confirmation', 'confirmed', 'cancelled')),
  bank_confirmation_reference TEXT,
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partner_referrals (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES agency_partners(id) ON DELETE CASCADE,
  business_id UUID REFERENCES businesses(id) ON DELETE SET NULL,
  submitted_business_name TEXT NOT NULL,
  submitted_owner_name TEXT,
  submitted_location TEXT,
  submitted_employees INTEGER,
  submitted_revenue NUMERIC(12,2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'onboarded', 'funded', 'rejected')),
  commission NUMERIC(10,2) NOT NULL DEFAULT 0,
  rejection_reason TEXT,
  submitted_by UUID REFERENCES auth.users(id),
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  commission_payout_id TEXT REFERENCES agency_commission_payouts(id) ON DELETE SET NULL,
  referred_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_referrals_partner ON partner_referrals(partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_business ON partner_referrals(business_id);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_status ON partner_referrals(status);
CREATE INDEX IF NOT EXISTS idx_agency_commission_payouts_partner ON agency_commission_payouts(partner_id);

ALTER TABLE agency_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE agency_commission_payouts ENABLE ROW LEVEL SECURITY;

-- agency_partners: the partner directory is browsable by any signed-in
-- user (same posture as funder_profiles in 408) -- there is no real
-- partner-user identity mapping yet (no user_id column on this table), so
-- writes are service-role only (via backend admin-gated routes) until
-- that exists. A known, separate gap, not one this migration solves.
DROP POLICY IF EXISTS "agency_partners_authenticated_select" ON agency_partners;
CREATE POLICY "agency_partners_authenticated_select" ON agency_partners
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "agency_partners_service_role_all" ON agency_partners;
CREATE POLICY "agency_partners_service_role_all" ON agency_partners
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- partner_referrals: any signed-in user can browse the pipeline (matches
-- the existing PartnerPortal UI, which has no partner-specific login) and
-- can submit a new referral for themselves, but can only ever insert a
-- 'pending' row with no business_id/verification fields set -- the actual
-- pending -> onboarded/funded/rejected transition (and attaching a real,
-- independently-registered business_id) is service-role only, done by the
-- admin-gated verify/reject backend routes.
DROP POLICY IF EXISTS "partner_referrals_authenticated_select" ON partner_referrals;
CREATE POLICY "partner_referrals_authenticated_select" ON partner_referrals
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "partner_referrals_authenticated_insert" ON partner_referrals;
CREATE POLICY "partner_referrals_authenticated_insert" ON partner_referrals
  FOR INSERT TO authenticated
  WITH CHECK (
    submitted_by = auth.uid()
    AND status = 'pending'
    AND business_id IS NULL
    AND verified_by IS NULL
    AND commission_payout_id IS NULL
  );

DROP POLICY IF EXISTS "partner_referrals_service_role_all" ON partner_referrals;
CREATE POLICY "partner_referrals_service_role_all" ON partner_referrals
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- agency_commission_payouts: money-moving records -- service-role only,
-- same posture as funder_transactions/loan_disbursements in 408.
DROP POLICY IF EXISTS "agency_commission_payouts_service_role_all" ON agency_commission_payouts;
CREATE POLICY "agency_commission_payouts_service_role_all" ON agency_commission_payouts
  FOR ALL TO service_role USING (true) WITH CHECK (true);

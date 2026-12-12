-- supabase/migrations/413_journey_engine_real_tables.sql
--
-- src/lib/onboarding/AutomatedJourneyEngine.ts (the "Automated Onboarding
-- Journey" a business owner can run from MobileDashboard) writes to
-- supplier_invitations, funding_eligibility and renewal_reminders -- none of
-- which any prior migration ever created. Against a real Supabase project
-- every one of those inserts would return a "relation does not exist"
-- error, but the engine never checked the returned `error` field, so each
-- step was still reported to the user as "completed" with fabricated
-- summary data even though nothing was ever persisted. Creating the real
-- tables here; the engine itself is being fixed separately to actually
-- check for write errors instead of ignoring them.

CREATE TABLE IF NOT EXISTS supplier_invitations (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  pool_name TEXT NOT NULL,
  supplier_name TEXT NOT NULL,
  discount_rate TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS funding_eligibility (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  eligible BOOLEAN NOT NULL DEFAULT false,
  max_limit NUMERIC(12,2) DEFAULT 0,
  programs TEXT[] DEFAULT '{}',
  evaluated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS renewal_reminders (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'sent', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AutomatedJourneyEngine's step 9 also updates businesses.investor_visible /
-- visible_in_matching, neither of which any prior migration added either.
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS investor_visible BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS visible_in_matching BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_supplier_invitations_business ON supplier_invitations(business_id);
CREATE INDEX IF NOT EXISTS idx_funding_eligibility_business ON funding_eligibility(business_id);
CREATE INDEX IF NOT EXISTS idx_renewal_reminders_business ON renewal_reminders(business_id);

ALTER TABLE supplier_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_eligibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE renewal_reminders ENABLE ROW LEVEL SECURITY;

-- Owner-based access, matching the funding_applications policy pattern from
-- 408_funding_real_tables_and_disbursement.sql: AutomatedJourneyEngine runs
-- entirely client-side against the caller's own authenticated session, so
-- there is no service-role backend route to gate these writes instead.
DROP POLICY IF EXISTS "supplier_invitations_owner_select" ON supplier_invitations;
CREATE POLICY "supplier_invitations_owner_select" ON supplier_invitations
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "supplier_invitations_owner_insert" ON supplier_invitations;
CREATE POLICY "supplier_invitations_owner_insert" ON supplier_invitations
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "supplier_invitations_service_role_all" ON supplier_invitations;
CREATE POLICY "supplier_invitations_service_role_all" ON supplier_invitations
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "funding_eligibility_owner_select" ON funding_eligibility;
CREATE POLICY "funding_eligibility_owner_select" ON funding_eligibility
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "funding_eligibility_owner_insert" ON funding_eligibility;
CREATE POLICY "funding_eligibility_owner_insert" ON funding_eligibility
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "funding_eligibility_service_role_all" ON funding_eligibility;
CREATE POLICY "funding_eligibility_service_role_all" ON funding_eligibility
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "renewal_reminders_owner_select" ON renewal_reminders;
CREATE POLICY "renewal_reminders_owner_select" ON renewal_reminders
  FOR SELECT TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "renewal_reminders_owner_insert" ON renewal_reminders;
CREATE POLICY "renewal_reminders_owner_insert" ON renewal_reminders
  FOR INSERT TO authenticated
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "renewal_reminders_service_role_all" ON renewal_reminders;
CREATE POLICY "renewal_reminders_service_role_all" ON renewal_reminders
  FOR ALL TO service_role USING (true) WITH CHECK (true);

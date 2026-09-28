-- supabase/migrations/416_white_label_instances.sql
--
-- WhiteLabelPlatform.createInstance() (src/lib/white-label/white-label-platform.ts)
-- did zero real work: it returned an in-memory object with a
-- Date.now()-based id and a hardcoded placeholder domain, which vanished
-- the moment the response was discarded. getInstance() was worse -- it
-- ignored the instanceId argument entirely and always returned the same
-- hardcoded object naming a real bank ("Nedbank SMME Portal"), which
-- ObsidianAdminHub.tsx's admin-only "White-Label Enterprise Deployer"
-- button then showed as if a real enterprise tenant had just been
-- provisioned for Nedbank/Absa.
--
-- Real fix: an actual table so "provisioning an instance" leaves a real,
-- queryable record with a real id, and getInstance() reads back what was
-- actually created instead of a fixed bank name. This is an internal
-- admin-tool config store (no client-side Supabase access -- reads/writes
-- only ever happen via the admin-gated backend routes using the
-- service-role client, same posture as agency_commission_payouts in
-- 409_agency_partners_and_referrals.sql), so service_role-only RLS.
CREATE TABLE IF NOT EXISTS white_label_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  brand_color TEXT,
  logo_url TEXT,
  domain TEXT,
  features TEXT[] NOT NULL DEFAULT ARRAY['trust_score', 'verification', 'ledger', 'funding'],
  pricing_tier TEXT NOT NULL DEFAULT 'ENTERPRISE',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE white_label_instances ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "white_label_instances_service_role_all" ON white_label_instances;
CREATE POLICY "white_label_instances_service_role_all" ON white_label_instances
  FOR ALL TO service_role USING (true) WITH CHECK (true);

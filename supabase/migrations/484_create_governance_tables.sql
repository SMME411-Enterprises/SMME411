-- Backs src/lib/stakeholder-management.ts and src/lib/system-governance.ts,
-- both previously pure localStorage (safeStorage) -- explicitly disclosed
-- in OwnerGovernanceHub.tsx as "saved to this browser only... design
-- preview, not a live control plane." All admin-only: this is internal
-- platform governance data (stakeholder PII including SA tax pins/CIPC
-- numbers, system-wide operating config, audit trail), never customer
-- business data.

CREATE TABLE public.governance_stakeholders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  organization text NOT NULL,
  email text NOT NULL,
  phone text,
  region text,
  role_title text,
  status text NOT NULL DEFAULT 'active',
  trust_score integer NOT NULL DEFAULT 750,
  kyc_tier text NOT NULL DEFAULT 'tier2',
  cipc_number text,
  sars_tax_pin text,
  assigned_district text,
  credit_allocation_zar numeric,
  api_quota_monthly integer,
  permissions text[] NOT NULL DEFAULT '{}',
  notes text,
  onboarded_at timestamptz NOT NULL DEFAULT now(),
  last_active_at timestamptz NOT NULL DEFAULT now(),
  removed_at timestamptz,
  removal_reason text
);

CREATE TABLE public.governance_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  target_name text NOT NULL,
  details text NOT NULL,
  executed_by text NOT NULL,
  severity text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Singleton row (id always 1) -- there is exactly one platform-wide config.
CREATE TABLE public.governance_system_config (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  system_mode text NOT NULL DEFAULT 'production',
  system_name text NOT NULL DEFAULT 'SMME411 National Operating System & Trust Stack',
  system_version text NOT NULL DEFAULT 'v4.2.0-Enterprise',
  maintenance_message text NOT NULL DEFAULT 'System undergoing scheduled optimization. Trading operations resume shortly.',
  platform_commission_rate_pct numeric NOT NULL DEFAULT 0.0,
  micro_loan_interest_rate_pct numeric NOT NULL DEFAULT 4.5,
  minimum_trust_score_for_grants integer NOT NULL DEFAULT 750,
  minimum_trust_score_for_micro_loans integer NOT NULL DEFAULT 650,
  max_wholesale_credit_zar numeric NOT NULL DEFAULT 50000,
  max_offline_queue_batch_size integer NOT NULL DEFAULT 50,
  agent_geofence_radius_meters integer NOT NULL DEFAULT 500,
  nfc_audit_enforcement boolean NOT NULL DEFAULT true,
  bulk_qr_continuous_scanning boolean NOT NULL DEFAULT true,
  auto_kyc_verification_enabled boolean NOT NULL DEFAULT true,
  auto_kyc_threshold_score integer NOT NULL DEFAULT 780,
  cipc_sars_live_gateway_enabled boolean NOT NULL DEFAULT true,
  popia_encryption_level text NOT NULL DEFAULT 'military_grade',
  require_bee_verification_for_funding boolean NOT NULL DEFAULT true,
  sms_gateway_enabled boolean NOT NULL DEFAULT true,
  whatsapp_bot_auto_responder boolean NOT NULL DEFAULT true,
  email_alerts_to_stakeholders boolean NOT NULL DEFAULT true,
  funder_auto_matching_webhooks boolean NOT NULL DEFAULT true,
  feature_flags jsonb NOT NULL DEFAULT '{"pointOfSaleLedger":true,"collectiveWholesalePooling":true,"investorPitchCohortHub":true,"municipalityPermitsOS":true,"fieldAgentPttComms":true,"digitalCertificatesLocker":true,"kazangVasTerminals":true,"aiBusinessCoach":true}'::jsonb,
  last_updated_by text NOT NULL DEFAULT 'Executive Owner',
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.governance_system_config (id) VALUES (1);

-- Seed the one real stakeholder record (the platform owner) -- matches
-- stakeholder-management.ts's own existing comment about not seeding
-- fabricated additional records.
INSERT INTO public.governance_stakeholders (
  name, category, organization, email, phone, region, role_title, status,
  trust_score, kyc_tier, cipc_number, permissions, notes, onboarded_at
) VALUES (
  'Thokozani Nkwanyana', 'system_admin', 'SMME411 National Core',
  'thokozaninkwanyana113@gmail.com', '+27 82 555 0199', 'National / All Provinces',
  'Master System Owner & Executive Director', 'active', 1000, 'tier4',
  'K2023/910244/07', ARRAY['*'],
  'Platform Owner & Executive Authority. Unrestricted system-wide governance access.',
  '2026-01-01T08:00:00.000Z'
);

ALTER TABLE public.governance_stakeholders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.governance_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.governance_system_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY governance_stakeholders_admin_all ON public.governance_stakeholders
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));
CREATE POLICY governance_stakeholders_service_role_all ON public.governance_stakeholders
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY governance_audit_logs_admin_all ON public.governance_audit_logs
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));
CREATE POLICY governance_audit_logs_service_role_all ON public.governance_audit_logs
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY governance_system_config_admin_all ON public.governance_system_config
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.role = 'admin'));
CREATE POLICY governance_system_config_service_role_all ON public.governance_system_config
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE INDEX idx_governance_audit_logs_created_at ON public.governance_audit_logs (created_at DESC);

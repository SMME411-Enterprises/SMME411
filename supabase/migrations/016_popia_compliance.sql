-- supabase/migrations/016_popia_compliance.sql

-- POPIA consent tracking
CREATE TABLE IF NOT EXISTS popia_consent (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  consent_type TEXT CHECK (consent_type IN ('marketing', 'data_processing', 'third_party_sharing')),
  form_4_compliant BOOLEAN DEFAULT TRUE,
  consent_given BOOLEAN DEFAULT FALSE,
  consent_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  withdrawal_date TIMESTAMP WITH TIME ZONE,
  ip_address TEXT,
  user_agent TEXT
);

-- Data breach reporting (Section 22)
CREATE TABLE IF NOT EXISTS data_breaches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  breach_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  discovery_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  description TEXT,
  affected_records INTEGER,
  reported_to_regulator BOOLEAN DEFAULT FALSE,
  regulator_report_date TIMESTAMP WITH TIME ZONE,
  notified_affected BOOLEAN DEFAULT FALSE
);

-- Information Officer registration
CREATE TABLE IF NOT EXISTS information_officer (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT,
  email TEXT,
  phone TEXT,
  registered_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  registration_reference TEXT
);

-- Enable RLS
ALTER TABLE popia_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_breaches ENABLE ROW LEVEL SECURITY;
ALTER TABLE information_officer ENABLE ROW LEVEL SECURITY;

-- Safety checks to drop existing policy names to avoid migration conflicts
DROP POLICY IF EXISTS popia_consent_user ON popia_consent;
DROP POLICY IF EXISTS data_breaches_user ON data_breaches;
DROP POLICY IF EXISTS info_officer_view ON information_officer;

-- Create Policies
CREATE POLICY popia_consent_user ON popia_consent
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY data_breaches_user ON data_breaches
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY info_officer_view ON information_officer
  FOR SELECT
  USING (true);

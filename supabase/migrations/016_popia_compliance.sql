-- supabase/migrations/016_popia_compliance.sql
--
-- This duplicated 012_popia_compliance.sql's popia_consent table under an
-- incompatible schema (user_id-keyed here vs. the real, live-used
-- business_id-keyed version 012 actually creates -- see
-- src/components/legal/POPIADashboard.tsx, which queries/inserts
-- popia_consent by business_id). Since 012 runs first, its
-- `CREATE TABLE IF NOT EXISTS popia_consent` here was always a silent
-- no-op -- but the policy below it was not: `CREATE POLICY
-- popia_consent_user ... USING (user_id = auth.uid())` fails outright
-- against the real (business_id-only) table, on a genuinely fresh
-- database, before data_breaches/information_officer ever get created.
-- Dropping the duplicate popia_consent table/policy entirely; 012 already
-- owns that table. data_breaches and information_officer are untouched
-- below -- they're new, don't conflict with anything, and do have real
-- user_id columns of their own.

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
ALTER TABLE data_breaches ENABLE ROW LEVEL SECURITY;
ALTER TABLE information_officer ENABLE ROW LEVEL SECURITY;

-- Safety checks to drop existing policy names to avoid migration conflicts
DROP POLICY IF EXISTS data_breaches_user ON data_breaches;
DROP POLICY IF EXISTS info_officer_view ON information_officer;

-- Create Policies
CREATE POLICY data_breaches_user ON data_breaches
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY info_officer_view ON information_officer
  FOR SELECT
  USING (true);

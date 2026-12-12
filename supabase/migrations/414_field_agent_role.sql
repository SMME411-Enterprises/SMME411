-- supabase/migrations/414_field_agent_role.sql
--
-- Field agents (src/components/agent/FieldAgentApp.tsx, the /agent/* route)
-- have never had any real identity: the route is completely unguarded and
-- the UI hardcodes a placeholder name ("Officer Gugulethu"). Every write
-- that route makes -- onboarding a new business, logging a compliance
-- audit -- has therefore either gone nowhere (see the offline-first.ts sync
-- engine, fixed separately) or would be attributable to no one.
--
-- Adding a real 'agent' role to the same profiles.role used everywhere else
-- (007_auth_profiles.sql) rather than inventing a parallel identity system.
-- Like every other role here, it can only be granted out-of-band by the
-- service role (007's REVOKE/GRANT already locks the `role` column out of
-- the self-service profile UPDATE policy) -- a trader cannot self-promote
-- to field agent any more than they can to admin.
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('trader', 'investor', 'municipal', 'admin', 'agent'));

-- backend/routes/business.js's /register (now gated to this new role, see
-- requireFieldAgentRole) records which agent onboarded a given business --
-- real provenance, not fabricated, and useful for the same reason
-- funder_id/confirmed_by are recorded on loan_disbursements.
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS onboarded_by_agent_id UUID REFERENCES auth.users(id);

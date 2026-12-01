-- supabase/migrations/461_agency_role.sql
--
-- profiles.role's CHECK constraint (007_auth_profiles.sql, then
-- 414_field_agent_role.sql) only ever allowed 'trader', 'investor',
-- 'municipal', 'admin', 'agent' -- but real, already-shipped functional
-- code assumes a real 'agency' role exists and has for a while:
-- src/App.tsx gates /agency and /agency/apply behind
-- `allowedRoles={['agency']}`, and backend/middleware/adminAuth.js:119
-- checks `profile.role !== 'agency'`. Since the constraint never actually
-- allowed that value, no real signup could ever be granted it -- the
-- entire partner/agency self-service portal was reachable only by an
-- admin account (RequireSignedIn's `|| user.role === 'admin'` fallback),
-- never by a real partner. Adding it now, alongside the existing roles.

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('trader', 'investor', 'municipal', 'admin', 'agent', 'agency'));

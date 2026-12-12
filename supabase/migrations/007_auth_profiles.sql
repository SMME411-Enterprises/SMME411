-- Real authentication: profile + role storage tied to Supabase Auth's
-- built-in auth.users, replacing any client-chosen-role login flow.
--
-- Roles are never settable by the authenticated user themselves: new
-- profiles always start as 'trader', and the `role` column has no UPDATE
-- grant for the `authenticated` role, so a signed-in user can update their
-- own name/business/phone but cannot self-promote to admin/investor/
-- municipal. Elevating a role is an out-of-band action performed with the
-- service role (e.g. via the Supabase dashboard or a trusted admin tool).

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'trader' CHECK (role IN ('trader', 'investor', 'municipal', 'admin')),
  full_name TEXT,
  business_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Users may read and update their own profile row.
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- The service role (used server-side) can read every profile, e.g. to
-- authorize API requests by role.
DROP POLICY IF EXISTS "profiles_service_role_select_all" ON profiles;
CREATE POLICY "profiles_service_role_select_all" ON profiles
  FOR SELECT TO service_role USING (true);

-- Lock down which columns a signed-in user may write to their own row via
-- the UPDATE policy above: role is deliberately excluded, so a self-service
-- profile edit can never change it. Only the service role (which bypasses
-- column grants) can change role.
REVOKE UPDATE ON profiles FROM authenticated;
GRANT UPDATE (full_name, business_name, phone, updated_at) ON profiles TO authenticated;

-- Auto-create a profile row whenever a new auth user is created. Role is
-- always 'trader' regardless of any metadata the client sent at sign-up.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name, business_name, phone)
  VALUES (
    NEW.id,
    'trader',
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'business_name',
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

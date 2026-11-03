-- supabase/migrations/448_licence_applications.sql
--
-- src/lib/integrations/municipal/municipal-integration.ts (backed by
-- backend/routes/municipal.js's POST /municipal/licence/apply,
-- GET /municipal/licence/status/:businessId and
-- GET /municipal/compliance/:businessId) has always read/written a
-- `licence_applications` table that no prior migration ever created --
-- grep across supabase/migrations/*.sql for "CREATE TABLE licence_applications"
-- confirms it. Against a real Supabase project, applyForLicence's insert
-- fails outright (relation does not exist) and getLicenceStatus/
-- getMunicipalCompliance silently swallow that same error and return an
-- empty list, so a business's permit application has never actually been
-- able to persist: the real municipality permit pipeline (onboarding/
-- pipeline audit item #11) was missing its own table.
--
-- There was also no way for anyone to ever move an application out of
-- 'pending' -- no decision/review endpoint existed anywhere in this
-- codebase. This migration only creates the table; the decide step is
-- added in municipal-integration.ts + backend/routes/municipal.js in the
-- same change.
CREATE TABLE IF NOT EXISTS public.licence_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id TEXT UNIQUE NOT NULL,
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  municipality_id TEXT NOT NULL,
  licence_type TEXT NOT NULL CHECK (licence_type IN ('informal', 'food', 'liquor', 'zoning', 'general')),
  application_data JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  decision_notes TEXT,
  decided_by UUID REFERENCES auth.users(id),
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_licence_applications_business ON public.licence_applications (business_id);
CREATE INDEX IF NOT EXISTS idx_licence_applications_status ON public.licence_applications (status);

ALTER TABLE public.licence_applications ENABLE ROW LEVEL SECURITY;

-- The real access gates are backend/middleware/adminAuth.js's
-- requireAuthenticatedUser (apply/status, ownership-checked in
-- backend/routes/municipal.js) and requireAdminRole (the new decide/list
-- endpoints) -- the backend's Supabase client runs as service_role, which
-- bypasses RLS entirely. These policies are defense-in-depth for the same
-- conditions, in case this table is ever queried directly from a signed-in
-- client instead of through the backend.
DROP POLICY IF EXISTS "licence_applications_owner_select" ON public.licence_applications;
CREATE POLICY "licence_applications_owner_select" ON public.licence_applications
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.businesses
    WHERE businesses.id = licence_applications.business_id AND businesses.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "licence_applications_owner_insert" ON public.licence_applications;
CREATE POLICY "licence_applications_owner_insert" ON public.licence_applications
  FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.businesses
    WHERE businesses.id = licence_applications.business_id AND businesses.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "licence_applications_admin_select" ON public.licence_applications;
CREATE POLICY "licence_applications_admin_select" ON public.licence_applications
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

DROP POLICY IF EXISTS "licence_applications_admin_update" ON public.licence_applications;
CREATE POLICY "licence_applications_admin_update" ON public.licence_applications
  FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

DROP POLICY IF EXISTS "licence_applications_service_role_all" ON public.licence_applications;
CREATE POLICY "licence_applications_service_role_all" ON public.licence_applications
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

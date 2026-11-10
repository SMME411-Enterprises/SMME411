-- supabase/migrations/456_partner_applications.sql
--
-- "National Partner Platform" (15-item enterprise feature audit) found a
-- real referral/commission system (agency_partners, partner_referrals)
-- but no public self-service way to become a partner in the first place --
-- POST /api/partners (onboarding) is admin-only, with no public
-- application form anywhere. This table is the one genuinely public-write
-- surface in that flow: a pending application an admin reviews and either
-- approves (which creates the real agency_partners row via the existing
-- admin onboarding logic) or rejects. Rate-limited at the route level
-- (backend/routes/partners.js), not here.
CREATE TABLE IF NOT EXISTS public.partner_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  partner_type TEXT CHECK (partner_type IN ('sefa', 'nyda', 'seda', 'dti', 'municipality')),
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  created_partner_id TEXT REFERENCES public.agency_partners(id),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_applications_status ON public.partner_applications (status, created_at DESC);

ALTER TABLE public.partner_applications ENABLE ROW LEVEL SECURITY;

-- The real access gate is backend/middleware/adminAuth.js's
-- requireAdminRole (list/approve/reject) -- the backend's Supabase client
-- runs as service_role, which bypasses RLS entirely, same as every other
-- admin-only table in this schema. No anon/authenticated SELECT policy:
-- an applicant has no way to read back other applications, only the
-- admin-gated routes can list them.
DROP POLICY IF EXISTS "partner_applications_admin_select" ON public.partner_applications;
CREATE POLICY "partner_applications_admin_select" ON public.partner_applications
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

DROP POLICY IF EXISTS "partner_applications_service_role_all" ON public.partner_applications;
CREATE POLICY "partner_applications_service_role_all" ON public.partner_applications
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

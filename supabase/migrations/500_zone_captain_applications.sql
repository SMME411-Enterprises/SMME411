-- supabase/migrations/500_zone_captain_applications.sql
-- Real Zone Captain applications. HomePortal.tsx's handleCaptainSubmit used
-- to only call setZoneCaptainStatus('applied') locally and show "Application
-- Sent... Review period takes 24 hours" -- nothing was ever persisted
-- anywhere, no backend call was made, and the application vanished on
-- reload. This is the real store it now writes to and reads its status
-- from.
--
-- One application per business (unique business_id) -- resubmitting while
-- still pending just updates the ward/coverage choice rather than creating
-- a duplicate row; an already-approved application can't be overwritten by
-- a resubmit.

CREATE TABLE IF NOT EXISTS public.zone_captain_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL UNIQUE REFERENCES public.businesses(id) ON DELETE CASCADE,
    ward TEXT NOT NULL,
    coverage_estimate INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_zone_captain_applications_status ON public.zone_captain_applications(status);

ALTER TABLE public.zone_captain_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "zone_captain_applications_owner_read" ON public.zone_captain_applications
    FOR SELECT TO authenticated
    USING (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "zone_captain_applications_owner_insert" ON public.zone_captain_applications
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "zone_captain_applications_service_role_all" ON public.zone_captain_applications
    FOR ALL TO service_role USING (true) WITH CHECK (true);

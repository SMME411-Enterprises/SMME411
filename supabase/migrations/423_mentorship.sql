-- supabase/migrations/423_mentorship.sql
-- Real peer-mentorship network, replacing src/lib/network/mentorship.ts's
-- hardcoded 2-mentor list (returned identically for every business) and
-- requestMentorship()'s always-succeeds fake "you will receive a WhatsApp
-- invitation shortly" response with no real backend call behind it.
--
-- A mentor is a business on the platform that has opted in -- mentors.
-- business_id gives real identity/trust_score/industry via a join to
-- businesses, rather than inventing a name and a trust score.

CREATE TABLE IF NOT EXISTS public.mentors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    bio TEXT,
    specialties TEXT,
    availability TEXT NOT NULL DEFAULT 'By arrangement',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_mentor_business UNIQUE (business_id)
);

CREATE INDEX IF NOT EXISTS idx_mentors_active ON public.mentors(is_active);

CREATE TABLE IF NOT EXISTS public.mentorship_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mentor_id UUID NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
    requester_business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    goal TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'completed')),
    whatsapp_notified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mentorship_requests_mentor ON public.mentorship_requests(mentor_id);
CREATE INDEX IF NOT EXISTS idx_mentorship_requests_requester ON public.mentorship_requests(requester_business_id);

ALTER TABLE public.mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;

-- Mentor directory is public read (same pattern as business_directory) so
-- any business can browse who's available before requesting.
CREATE POLICY "mentors_public_read" ON public.mentors
    FOR SELECT USING (is_active = true);

-- A business can only ever manage its own mentor profile.
CREATE POLICY "mentors_owner_manage" ON public.mentors
    FOR ALL TO authenticated
    USING (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()))
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "mentors_service_role_all" ON public.mentors
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- A mentorship request is visible to its requester and to the mentor being
-- requested (both sides of the connection) -- not the general public.
CREATE POLICY "mentorship_requests_participant_read" ON public.mentorship_requests
    FOR SELECT TO authenticated
    USING (
        requester_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid())
        OR mentor_id IN (SELECT id FROM public.mentors WHERE business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()))
    );

CREATE POLICY "mentorship_requests_requester_insert" ON public.mentorship_requests
    FOR INSERT TO authenticated
    WITH CHECK (requester_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

-- Only the mentor side can update a request's status (accept/decline/complete).
CREATE POLICY "mentorship_requests_mentor_update" ON public.mentorship_requests
    FOR UPDATE TO authenticated
    USING (mentor_id IN (SELECT id FROM public.mentors WHERE business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid())));

CREATE POLICY "mentorship_requests_service_role_all" ON public.mentorship_requests
    FOR ALL TO service_role USING (true) WITH CHECK (true);

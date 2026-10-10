-- supabase/migrations/425_business_referrals.sql
-- Real SMME-to-SMME peer referrals, replacing ReferralTab.tsx's hardcoded
-- stats (given: 12, received: 8, conversionRate: 0.75, rewards: 1200) and
-- src/lib/network/referrals.ts's trackReferral(), which pushed into an
-- in-memory array that getReferralStats() never read -- every visitor saw
-- the same fake numbers no matter how many (zero) referrals they'd
-- actually sent, and the UI claimed "R100 airtime credit pending
-- registration" with no real reward tracking behind it anywhere.
--
-- This is a distinct domain from partner_referrals (409_agency_partners_
-- and_referrals.sql), which is the agency/field-agent commission pipeline
-- (external partners earning payouts for referring businesses, admin-
-- operated). business_referrals is peer-to-peer: any trader on the
-- platform referring a neighbouring business, with no agent involved.
--
-- referred_phone_normalized (digits only) lets conversion detection match
-- a newly-registered business's real profiles.phone against a pending
-- referral without depending on how the phone number was formatted when
-- the referral was created.

CREATE TABLE IF NOT EXISTS public.business_referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    referred_business_name TEXT NOT NULL,
    referred_phone TEXT NOT NULL,
    referred_phone_normalized TEXT NOT NULL,
    referred_business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'converted')),
    reward_amount NUMERIC(10, 2) NOT NULL DEFAULT 100,
    whatsapp_notified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    converted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_business_referrals_referrer ON public.business_referrals(referrer_business_id);
CREATE INDEX IF NOT EXISTS idx_business_referrals_phone ON public.business_referrals(referred_phone_normalized);
CREATE INDEX IF NOT EXISTS idx_business_referrals_status ON public.business_referrals(status);

ALTER TABLE public.business_referrals ENABLE ROW LEVEL SECURITY;

-- Referral records are private to the referrer -- not a public directory
-- like mentors/stokvel_pools, since they contain a third party's name and
-- phone number before that business has ever signed up.
CREATE POLICY "business_referrals_referrer_read" ON public.business_referrals
    FOR SELECT TO authenticated
    USING (referrer_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "business_referrals_referrer_insert" ON public.business_referrals
    FOR INSERT TO authenticated
    WITH CHECK (referrer_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "business_referrals_service_role_all" ON public.business_referrals
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- supabase/migrations/424_stokvel_pools.sql
-- Real cooperative bulk-buying pools, replacing StokvelsTab.tsx's 3
-- hardcoded pools (fake member counts, fake "estimated savings" figures,
-- a fake lead captain name, and a fake "joined" toggle that lived only in
-- component state) and its handleCreatePool(), which fabricated a whole
-- new pool record -- captain name, savings estimate, next order date --
-- with nothing ever persisted anywhere.
--
-- A pool's captain is a real business on the platform (captain_business_id
-- joins to businesses for a real name, same pattern as mentors.business_id
-- in 423_mentorship.sql). Membership and member counts are real rows in
-- stokvel_pool_members, not a number invented at render time. There is no
-- real "estimated monthly savings" signal available anywhere in this
-- schema, so savings_estimate is captured as the captain's own optional,
-- clearly-labeled estimate rather than presented as a calculated figure.

CREATE TABLE IF NOT EXISTS public.stokvel_pools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    captain_business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    region TEXT NOT NULL,
    min_order TEXT,
    next_order_date DATE,
    savings_estimate TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_stokvel_pools_active ON public.stokvel_pools(is_active);
CREATE INDEX IF NOT EXISTS idx_stokvel_pools_captain ON public.stokvel_pools(captain_business_id);

CREATE TABLE IF NOT EXISTS public.stokvel_pool_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pool_id UUID NOT NULL REFERENCES public.stokvel_pools(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_pool_member UNIQUE (pool_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_stokvel_pool_members_pool ON public.stokvel_pool_members(pool_id);
CREATE INDEX IF NOT EXISTS idx_stokvel_pool_members_business ON public.stokvel_pool_members(business_id);

ALTER TABLE public.stokvel_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stokvel_pool_members ENABLE ROW LEVEL SECURITY;

-- Pool directory is public read (same pattern as business_directory and
-- mentors) so any business can browse active pools before joining.
CREATE POLICY "stokvel_pools_public_read" ON public.stokvel_pools
    FOR SELECT USING (is_active = true);

-- Only the captain's own business can manage the pool it created.
CREATE POLICY "stokvel_pools_captain_manage" ON public.stokvel_pools
    FOR ALL TO authenticated
    USING (captain_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()))
    WITH CHECK (captain_business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "stokvel_pools_service_role_all" ON public.stokvel_pools
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Membership rows are public read so a pool's member count is a real
-- count, not an invented number -- the same public-directory posture as
-- the pools themselves.
CREATE POLICY "stokvel_pool_members_public_read" ON public.stokvel_pool_members
    FOR SELECT USING (true);

-- A business can only ever join/leave on its own behalf.
CREATE POLICY "stokvel_pool_members_self_insert" ON public.stokvel_pool_members
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "stokvel_pool_members_self_delete" ON public.stokvel_pool_members
    FOR DELETE TO authenticated
    USING (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "stokvel_pool_members_service_role_all" ON public.stokvel_pool_members
    FOR ALL TO service_role USING (true) WITH CHECK (true);

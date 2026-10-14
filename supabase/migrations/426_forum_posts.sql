-- supabase/migrations/426_forum_posts.sql
-- Real peer discussion forum, replacing ForumTab.tsx's 3 hardcoded posts
-- (fake authors, businesses, townships, trust scores, upvote/comment
-- counts, and a fake "voice note" player that never played real audio)
-- and its handleCreatePost(), which hardcoded the poster as "Thokozani
-- Nkwanyana" / "Gugulethu Spaza Traders" for every single caller and never
-- persisted anywhere -- every visitor saw the same 3 posts regardless of
-- who had actually posted what.
--
-- A post's author is a real business on the platform (business_id joins
-- to businesses for a real name/industry/trust score, same pattern as
-- mentors.business_id). Upvotes and comments are real rows, not invented
-- numbers -- forum_post_votes lets a count be computed honestly and also
-- lets a business toggle their own vote. The fake voice-note attachment
-- had no real audio pipeline behind it anywhere in this codebase, so it
-- is dropped rather than carried forward as another fake button.

CREATE TABLE IF NOT EXISTS public.forum_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    category VARCHAR(20) NOT NULL CHECK (category IN ('Trade Deals', 'Compliance', 'Funding Tips', 'Ward Captains', 'General')),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_forum_posts_category ON public.forum_posts(category);
CREATE INDEX IF NOT EXISTS idx_forum_posts_business ON public.forum_posts(business_id);
CREATE INDEX IF NOT EXISTS idx_forum_posts_created ON public.forum_posts(created_at DESC);

CREATE TABLE IF NOT EXISTS public.forum_post_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_forum_post_vote UNIQUE (post_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_forum_post_votes_post ON public.forum_post_votes(post_id);

CREATE TABLE IF NOT EXISTS public.forum_post_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.forum_posts(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_forum_post_comments_post ON public.forum_post_comments(post_id);

ALTER TABLE public.forum_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_post_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_post_comments ENABLE ROW LEVEL SECURITY;

-- The forum is a public town hall -- same public-read posture as
-- mentors/stokvel_pools -- but only the poster's own business can create
-- or manage its own posts.
CREATE POLICY "forum_posts_public_read" ON public.forum_posts
    FOR SELECT USING (true);

CREATE POLICY "forum_posts_author_insert" ON public.forum_posts
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "forum_posts_service_role_all" ON public.forum_posts
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Votes are public read (so a real upvote count can be computed, same
-- pattern as stokvel_pool_members) but a business can only ever cast or
-- remove its own vote.
CREATE POLICY "forum_post_votes_public_read" ON public.forum_post_votes
    FOR SELECT USING (true);

CREATE POLICY "forum_post_votes_self_insert" ON public.forum_post_votes
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "forum_post_votes_self_delete" ON public.forum_post_votes
    FOR DELETE TO authenticated
    USING (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "forum_post_votes_service_role_all" ON public.forum_post_votes
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "forum_post_comments_public_read" ON public.forum_post_comments
    FOR SELECT USING (true);

CREATE POLICY "forum_post_comments_author_insert" ON public.forum_post_comments
    FOR INSERT TO authenticated
    WITH CHECK (business_id IN (SELECT id FROM public.businesses WHERE user_id = auth.uid()));

CREATE POLICY "forum_post_comments_service_role_all" ON public.forum_post_comments
    FOR ALL TO service_role USING (true) WITH CHECK (true);

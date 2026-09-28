-- supabase/migrations/418_success_stories.sql
--
-- src/components/stories/PublicSuccessStories.tsx (a live public page,
-- reachable via AboutPage.tsx) hardcoded 3 fake success stories naming
-- real companies (Nedbank, Tiger Brands) with fabricated named founders,
-- fake audio testimonial transcripts, and fake platform-wide impact
-- metrics. Its own "Share Your Success Journey" submission form only ever
-- wrote to localStorage -- per-browser, never actually visible to any
-- other visitor -- while telling the submitter "your success journey is
-- now live on the SMME411 platform!". Separately, src/lib/stories/
-- SuccessStoryEngine.ts wrote to a `success_stories` table that no
-- migration had ever created.
--
-- Real fix: a real table, so a submitted story is actually visible to
-- other visitors (not just the submitter's own browser), same posture as
-- business_directory (028_business_directory.sql) -- public read of
-- published rows, an authenticated business owner manages only their own.
CREATE TABLE IF NOT EXISTS success_stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id),
  story_type TEXT NOT NULL DEFAULT 'milestone' CHECK (story_type IN ('funding', 'verification', 'milestone', 'certification')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  founder_name TEXT,
  before_score INTEGER,
  after_score INTEGER,
  employee_count INTEGER,
  funding_amount TEXT,
  challenges TEXT,
  assistance_received TEXT,
  status_text TEXT DEFAULT 'Active',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_success_stories_published ON success_stories (is_published, created_at DESC);

ALTER TABLE success_stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published success stories" ON success_stories;
CREATE POLICY "Public can view published success stories"
  ON success_stories
  FOR SELECT
  TO public
  USING (is_published = TRUE);

DROP POLICY IF EXISTS "Business owners can manage their own success stories" ON success_stories;
CREATE POLICY "Business owners can manage their own success stories"
  ON success_stories
  FOR ALL
  TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "success_stories_service_role_all" ON success_stories;
CREATE POLICY "success_stories_service_role_all" ON success_stories
  FOR ALL TO service_role USING (true) WITH CHECK (true);

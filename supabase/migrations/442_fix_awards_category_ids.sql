-- supabase/migrations/442_fix_awards_category_ids.sql
--
-- 300_awards_system.sql's award_categories/award_nominations/award_winners
-- all use UUID category_id/id columns, but the app's only source of truth
-- for categories (src/lib/awards/categories.ts's AWARD_CATEGORIES) uses
-- plain string ids ('business-of-the-year', etc.) with no seeded
-- award_categories rows connecting the two at all. Every insert from
-- src/lib/awards/{selection-process,prize-delivery,nomination-system}.ts
-- passed that string straight into a UUID column, which Postgres rejects
-- outright -- those inserts have never actually succeeded against a real
-- project, which is exactly why those files fell back to permanently
-- fabricated in-memory seed data (fixed in a separate pass).
--
-- Also: this same client-side code runs under the anon/authenticated
-- Supabase key (src/lib/db/supabase.ts -> src/lib/supabase/client.ts),
-- not a backend service-role route -- but only award_categories ever got
-- a service_role policy here; award_nominations/award_winners/
-- prize_deliveries/award_sponsors/award_years had RLS enabled with ZERO
-- policies, meaning even a correctly-typed insert would have been
-- flat-denied. Real winner-selection and prize delivery are now real,
-- admin-gated backend routes (backend/routes/awards.js) using the
-- service-role client, matching the architecture already used for every
-- other feature that writes trust/money-adjacent records (Kazang, loan
-- disbursements, certificate issuance, etc.) -- not something any visitor
-- to the Community > Awards tab should be able to trigger directly.
-- Self/third-party nominations remain a real user-facing action, scoped
-- to the caller's own business.

ALTER TABLE award_categories ADD COLUMN IF NOT EXISTS slug TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_award_categories_slug ON award_categories(slug);

-- Seed real rows for every category in AWARD_CATEGORIES, giving each a
-- real UUID the app can look up by its stable slug. Criteria/prize
-- values copied verbatim from src/lib/awards/categories.ts so the DB and
-- the TS source of truth agree; `DO NOTHING` so this is safe to re-run
-- and never clobbers a row an admin may have since customized.
INSERT INTO award_categories (slug, name, description, icon, color, criteria, frequency, prize, is_active)
VALUES
  ('business-of-the-year', 'Business of the Year', 'The most outstanding business on SMME411 across all township regions', '🏆', 'gold',
    '{"trustScore":900,"growth":50,"revenue":100000,"engagement":"active","impact":"significant"}'::jsonb, 'annual',
    '{"value":25000,"description":"R25,000 cash + PR package + Year of free premium membership"}'::jsonb, true),
  ('young-entrepreneur', 'Young Entrepreneur of the Year', 'Outstanding township entrepreneur under 35 years old', '🌟', 'blue',
    '{"age":35,"trustScore":800,"growth":40,"revenue":50000,"innovation":"high"}'::jsonb, 'annual',
    '{"value":15000,"description":"R15,000 cash + Mentorship program + Free membership"}'::jsonb, true),
  ('women-owned', 'Women-Owned Business of the Year', 'Outstanding women-owned township enterprise driving economic empowerment', '👩‍💼', 'purple',
    '{"womenOwned":true,"trustScore":800,"growth":40,"revenue":50000,"impact":"high"}'::jsonb, 'annual',
    '{"value":15000,"description":"R15,000 cash + Business coaching + Free membership"}'::jsonb, true),
  ('township-innovation', 'Township Innovation Award', 'Most innovative technology, digital payment, or logistics solution in local trade', '💡', 'orange',
    '{"location":"township","innovation":"high","trustScore":750,"growth":30,"impact":"high"}'::jsonb, 'annual',
    '{"value":10000,"description":"R10,000 cash + Innovation support + Free membership"}'::jsonb, true),
  ('growth-champion', 'Growth Champion of the Year', 'Fastest growing township business measured by verified ledger expansion', '📈', 'green',
    '{"growth":100,"trustScore":750,"revenue":30000,"employees":5}'::jsonb, 'annual',
    '{"value":10000,"description":"R10,000 cash + Growth coaching + Free membership"}'::jsonb, true),
  ('community-impact', 'Community Impact Award', 'Business making the biggest local employment and social upliftment impact', '🤝', 'teal',
    '{"impact":"significant","trustScore":750,"employees":5,"engagement":"active"}'::jsonb, 'annual',
    '{"value":10000,"description":"R10,000 cash + Community project support + Free membership"}'::jsonb, true),
  ('quarterly-growth', 'Quarterly Growth Leader', 'Best quarter-on-quarter growth performance', '🚀', 'emerald',
    '{"growth":30,"trustScore":700,"revenue":20000}'::jsonb, 'quarterly',
    '{"value":5000,"description":"R5,000 cash + Free membership for 3 months"}'::jsonb, true),
  ('quarterly-innovation', 'Quarterly Innovation Award', 'Most innovative operational improvement this quarter', '🔬', 'indigo',
    '{"innovation":"high","trustScore":700,"engagement":"active"}'::jsonb, 'quarterly',
    '{"value":5000,"description":"R5,000 cash + Innovation spotlight"}'::jsonb, true),
  ('monthly-featured', 'Business of the Month', 'Featured business of the month on SMME411 national portal', '⭐', 'gold',
    '{"trustScore":750,"engagement":"active","story":"inspiring"}'::jsonb, 'monthly',
    '{"value":2500,"description":"R2,500 cash + Featured profile + Social media promotion"}'::jsonb, true),
  ('monthly-stories', 'Growth Story of the Month', 'Most inspiring township resilience and growth story', '📖', 'amber',
    '{"story":"inspiring","growth":20,"trustScore":700}'::jsonb, 'monthly',
    '{"value":2500,"description":"R2,500 cash + Featured story + Media coverage"}'::jsonb, true)
ON CONFLICT (slug) DO NOTHING;

-- award_winners/prize_deliveries/award_sponsors/award_years had RLS
-- enabled with zero policies at all (only award_categories had a
-- service_role policy) -- harmless by accident so far since nothing
-- client-side could successfully write to a UUID column with a string
-- anyway, but real now that backend/routes/awards.js uses the real
-- service-role client.
DROP POLICY IF EXISTS "award_winners_service_role_all" ON award_winners;
CREATE POLICY "award_winners_service_role_all" ON award_winners
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "prize_deliveries_public_select" ON prize_deliveries;
CREATE POLICY "prize_deliveries_public_select" ON prize_deliveries
  FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "prize_deliveries_service_role_all" ON prize_deliveries;
CREATE POLICY "prize_deliveries_service_role_all" ON prize_deliveries
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "award_sponsors_public_select" ON award_sponsors;
CREATE POLICY "award_sponsors_public_select" ON award_sponsors
  FOR SELECT TO public USING (is_active = true);
DROP POLICY IF EXISTS "award_sponsors_service_role_all" ON award_sponsors;
CREATE POLICY "award_sponsors_service_role_all" ON award_sponsors
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "award_years_service_role_all" ON award_years;
CREATE POLICY "award_years_service_role_all" ON award_years
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- award_nominations: previously had RLS enabled with zero policies (total
-- lockout). Nominations are a real user-facing action (AwardsTab.tsx's
-- "Submit Nomination"), scoped to the caller's own business for self-
-- nominations; third-party nominations are recorded with the real
-- nominator_id (auth.uid()) rather than a client-supplied one. Shown
-- publicly in the UI alongside winners, so readable by anyone.
DROP POLICY IF EXISTS "award_nominations_public_select" ON award_nominations;
CREATE POLICY "award_nominations_public_select" ON award_nominations
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "award_nominations_owner_insert" ON award_nominations;
CREATE POLICY "award_nominations_owner_insert" ON award_nominations
  FOR INSERT TO authenticated
  WITH CHECK (
    -- Self-nomination: the business being nominated is the caller's own.
    business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid())
    -- Third-party nomination: the caller is recorded as the real nominator.
    OR nominator_id = auth.uid()
  );

DROP POLICY IF EXISTS "award_nominations_service_role_all" ON award_nominations;
CREATE POLICY "award_nominations_service_role_all" ON award_nominations
  FOR ALL TO service_role USING (true) WITH CHECK (true);

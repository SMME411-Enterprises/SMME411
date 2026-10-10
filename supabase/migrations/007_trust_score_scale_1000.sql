-- 007: Move Trust Scores from the legacy 0-100 scale to 0-1000
-- Tiers: Bronze 0-599, Silver 600-749, Gold 750-849, Platinum 850-949, Diamond 950-1000.
-- Matches src/lib/score/trustScale.ts. Safe to re-run: only values <= 100 are converted.

BEGIN;

-- businesses.trust_score (referenced by public_verification; may not exist in every environment)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'businesses' AND column_name = 'trust_score'
  ) THEN
    UPDATE businesses SET trust_score = trust_score * 10 WHERE trust_score <= 100;
    ALTER TABLE businesses DROP CONSTRAINT IF EXISTS businesses_trust_score_check;
    ALTER TABLE businesses ADD CONSTRAINT businesses_trust_score_check CHECK (trust_score BETWEEN 0 AND 1000);
    ALTER TABLE businesses ALTER COLUMN trust_score SET DEFAULT 450;
  END IF;
END $$;

-- merchants (supabase-schema.sql): score, check constraint and tier names
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'merchants' AND column_name = 'trust_score'
  ) THEN
    ALTER TABLE merchants DROP CONSTRAINT IF EXISTS merchants_trust_score_check;
    ALTER TABLE merchants DROP CONSTRAINT IF EXISTS merchants_tier_check;

    UPDATE merchants SET trust_score = trust_score * 10 WHERE trust_score <= 100;
    UPDATE merchants SET tier = CASE
      WHEN trust_score >= 950 THEN 'Diamond'
      WHEN trust_score >= 850 THEN 'Platinum'
      WHEN trust_score >= 750 THEN 'Gold'
      WHEN trust_score >= 600 THEN 'Silver'
      ELSE 'Bronze'
    END;

    ALTER TABLE merchants ADD CONSTRAINT merchants_trust_score_check CHECK (trust_score BETWEEN 0 AND 1000);
    ALTER TABLE merchants ADD CONSTRAINT merchants_tier_check CHECK (tier IN ('Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'));
    ALTER TABLE merchants ALTER COLUMN trust_score SET DEFAULT 450;
    ALTER TABLE merchants ALTER COLUMN tier SET DEFAULT 'Bronze';
  END IF;
END $$;

-- Trust Score history
UPDATE trust_score_timeline SET score = score * 10 WHERE score <= 100;
ALTER TABLE trust_score_timeline DROP CONSTRAINT IF EXISTS trust_score_timeline_score_check;
ALTER TABLE trust_score_timeline ADD CONSTRAINT trust_score_timeline_score_check CHECK (score BETWEEN 0 AND 1000);

COMMIT;

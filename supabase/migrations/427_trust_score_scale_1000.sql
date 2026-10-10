-- 427: Move Trust Scores from the legacy 0-100 scale to 0-1000
-- Tiers: Bronze 0-599, Silver 600-749, Gold 750-849, Platinum 850-949, Diamond 950-1000.
-- Matches src/lib/score/trustScale.ts and src/lib/trust/TrustScoreEngine.ts.
-- Runs after 404_protect_trust_score.sql, which added both score columns with a
-- 0-100 CHECK and a trigger that reverts trust-score writes not made as
-- service_role. Migrations don't run as service_role, so the trigger is
-- disabled for the conversion only. Only values <= 100 (the legacy scale) are converted.

BEGIN;

DO $$
DECLARE
  c RECORD;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'businesses'
      AND column_name IN ('trust_score', 'trustScore')
  ) THEN
    -- Drop every CHECK on businesses that limits either score column
    FOR c IN
      SELECT conname FROM pg_constraint
      WHERE conrelid = 'public.businesses'::regclass AND contype = 'c'
        AND (pg_get_constraintdef(oid) ILIKE '%trust_score%' OR pg_get_constraintdef(oid) LIKE '%"trustScore"%')
    LOOP
      EXECUTE format('ALTER TABLE public.businesses DROP CONSTRAINT %I', c.conname);
    END LOOP;

    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_protect_trust_score' AND tgrelid = 'public.businesses'::regclass) THEN
      ALTER TABLE public.businesses DISABLE TRIGGER trg_protect_trust_score;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'businesses' AND column_name = 'trust_score') THEN
      UPDATE public.businesses SET trust_score = trust_score * 10 WHERE trust_score <= 100;
      ALTER TABLE public.businesses ADD CONSTRAINT businesses_trust_score_check CHECK (trust_score BETWEEN 0 AND 1000);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'businesses' AND column_name = 'trustScore') THEN
      UPDATE public.businesses SET "trustScore" = "trustScore" * 10 WHERE "trustScore" <= 100;
      ALTER TABLE public.businesses ADD CONSTRAINT "businesses_trustScore_check" CHECK ("trustScore" BETWEEN 0 AND 1000);
    END IF;

    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_protect_trust_score' AND tgrelid = 'public.businesses'::regclass) THEN
      ALTER TABLE public.businesses ENABLE TRIGGER trg_protect_trust_score;
    END IF;
  END IF;
END $$;

-- Trust Score history
DO $$
BEGIN
  IF to_regclass('public.trust_score_timeline') IS NOT NULL THEN
    UPDATE public.trust_score_timeline SET score = score * 10 WHERE score <= 100;
    ALTER TABLE public.trust_score_timeline DROP CONSTRAINT IF EXISTS trust_score_timeline_score_check;
    ALTER TABLE public.trust_score_timeline ADD CONSTRAINT trust_score_timeline_score_check CHECK (score BETWEEN 0 AND 1000);
  END IF;
END $$;

COMMIT;

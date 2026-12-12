-- supabase/migrations/404_protect_trust_score.sql
--
-- No prior migration ever adds a trust_score (or trustScore) column to
-- businesses -- grep across supabase/migrations/*.sql for
-- "ALTER TABLE businesses ADD COLUMN" confirms it. Yet dozens of backend
-- routes (banking.js, business.js, trust/scoring.js, and the
-- calculate_trust_score_v2/refresh_all_trust_scores() functions in
-- 014_trust_score_algorithm.sql itself) read/write businesses.trust_score
-- as if it already existed, almost always as a *pair* --
-- `{ trust_score: x, trustScore: x }` in the same update call. Per
-- PostgREST's behavior (already hit once this session, see
-- 402_fix_business_ownership.sql), an UPDATE payload containing ANY
-- unknown column is rejected for the whole request -- so if trustScore
-- was never a real column, every one of those dual-write calls has always
-- failed outright, meaning trust score changes may never have actually
-- persisted via Supabase anywhere in this app. Adding both, idempotently,
-- since removing the dozens of call sites that assume they exist is a
-- much larger and riskier change than finally creating the columns they
-- were always written for.
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS trust_score INTEGER DEFAULT 0 CHECK (trust_score >= 0 AND trust_score <= 100),
  ADD COLUMN IF NOT EXISTS "trustScore" INTEGER DEFAULT 0 CHECK ("trustScore" >= 0 AND "trustScore" <= 100),
  ADD COLUMN IF NOT EXISTS trust_level TEXT,
  ADD COLUMN IF NOT EXISTS trust_score_updated_at TIMESTAMPTZ;
--
-- businesses_owner_update (402_fix_business_ownership.sql) lets a business
-- owner UPDATE any column on their own row -- RLS in Postgres only scopes
-- WHICH ROWS a policy applies to, not which columns, so nothing stops a
-- caller from opening devtools and running
-- `supabase.from('businesses').update({ trust_score: 1000 }).eq('id', myId)`
-- directly against the client-side Supabase SDK. This was already being
-- exploited unintentionally by the app's OWN frontend code (several
-- src/lib/*/*.ts files write `trustScore`/`trust_score` directly as a
-- "client-side cache" after a real backend call, completely bypassing
-- whatever the backend actually decided -- see
-- src/lib/banking/BankVerificationService.ts). Since trust_score is the
-- central number funding decisions are based on throughout this app, it
-- needs to be unforgeable from the client regardless of which route or
-- component might attempt it, not patched one call site at a time.
--
-- This trigger silently reverts any attempted change to trust_score/
-- trustScore unless the write comes from the service-role Postgres
-- connection (which backend/shared.js uses, and which already bypasses
-- RLS entirely) -- so legitimate server-side score updates keep working,
-- and any other column in the same UPDATE still goes through normally.
CREATE OR REPLACE FUNCTION protect_trust_score_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('role', true) IS DISTINCT FROM 'service_role' THEN
    NEW.trust_score := OLD.trust_score;
    NEW."trustScore" := OLD."trustScore";
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_trust_score ON businesses;
CREATE TRIGGER trg_protect_trust_score
  BEFORE UPDATE ON businesses
  FOR EACH ROW
  EXECUTE FUNCTION protect_trust_score_columns();

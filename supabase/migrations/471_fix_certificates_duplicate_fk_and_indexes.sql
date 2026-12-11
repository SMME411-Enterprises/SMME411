-- supabase/migrations/471_fix_certificates_duplicate_fk_and_indexes.sql
--
-- CRITICAL: `certificates.business_id` carries two live, CONFLICTING
-- foreign keys simultaneously -- confirmed via information_schema/
-- pg_constraint: `certificates_business_id_fkey` (auto-named, from
-- 019_certificate_security.sql, ON DELETE NO ACTION) and
-- `fk_certificates_business` (deliberately named, from
-- 303_certificates_foreign_keys.sql, ON DELETE CASCADE). Deleting a
-- business with existing certificates has non-deterministic behavior
-- depending on which identically-scoped RI trigger fires first --
-- Postgres gives no ordering guarantee between them. Fixing by dropping
-- the older, auto-named NO ACTION one and keeping the deliberately-named
-- CASCADE one, which matches every other certificate-adjacent table's
-- cascade-on-business-delete behavior.
--
-- Same double-FK pattern exists on `certificates.certification_id`
-- (certificates_certification_id_fkey vs fk_certificates_certification)
-- and `certifications.business_id` (certifications_business_id_fkey vs
-- fk_certifications_business) -- both pairs happen to agree on delete
-- behavior (SET NULL / CASCADE respectively), so they're redundant
-- rather than contradictory, but still worth cleaning up (each pair also
-- produces a literal duplicate index, flagged separately by Supabase's
-- own performance advisor as `duplicate_index`).

ALTER TABLE public.certificates DROP CONSTRAINT IF EXISTS certificates_business_id_fkey;
ALTER TABLE public.certificates DROP CONSTRAINT IF EXISTS certificates_certification_id_fkey;
ALTER TABLE public.certifications DROP CONSTRAINT IF EXISTS certifications_business_id_fkey;

-- Duplicate indexes (advisor: duplicate_index) -- keep one of each pair.
DROP INDEX IF EXISTS public.idx_certificates_fk_business;
DROP INDEX IF EXISTS public.idx_certifications_fk_business;
-- This one backs a UNIQUE constraint (not a plain index), so the
-- constraint itself must be dropped rather than the index directly.
ALTER TABLE public.kazang_wallets DROP CONSTRAINT IF EXISTS kazang_wallets_business_id_key;

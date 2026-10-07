-- supabase/migrations/301_optimize_certificates_certifications_integrity.sql
-- Migration: Relationship Integrity Optimization for Certificates, Certifications & Businesses

-- 1. Add missing foreign key connecting certificates to certifications
ALTER TABLE public.certificates 
ADD COLUMN IF NOT EXISTS certification_id UUID REFERENCES public.certifications(id) ON DELETE SET NULL;

-- 2. Add validation check constraint to prevent invalid issue/expiry date logic
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_certificates_dates'
  ) THEN
    ALTER TABLE public.certificates 
    ADD CONSTRAINT chk_certificates_dates CHECK (expiry_date >= issue_date);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_certifications_dates'
  ) THEN
    ALTER TABLE public.certifications 
    ADD CONSTRAINT chk_certifications_dates CHECK (expiry_date >= issue_date);
  END IF;
END $$;

-- 3. Fix foreign key cascade on certificate_verification_logs to prevent FK constraint violations
ALTER TABLE public.certificate_verification_logs
DROP CONSTRAINT IF EXISTS certificate_verification_logs_certificate_id_fkey,
ADD CONSTRAINT certificate_verification_logs_certificate_id_fkey 
  FOREIGN KEY (certificate_id) REFERENCES public.certificates(id) ON DELETE CASCADE;

-- 4. Create high-performance composite indexes for verification queries
CREATE INDEX IF NOT EXISTS idx_certificates_biz_status_expiry 
  ON public.certificates(business_id, status, expiry_date);

CREATE INDEX IF NOT EXISTS idx_certifications_biz_status_expiry 
  ON public.certifications(business_id, status, expiry_date);

CREATE INDEX IF NOT EXISTS idx_certificates_certification_link 
  ON public.certificates(certification_id);

-- 5. Create or replace comprehensive public verification view for verification portal
-- (verification_hash, not verification_uuid as originally written here --
-- that column only ever existed in 024_certificate_security.sql's dead
-- duplicate certificates definition, never the real one from
-- 019_certificate_security.sql; see 024's own fix note. b.trust_score is
-- dropped too -- businesses.trust_score doesn't exist until
-- 404_protect_trust_score.sql, over a hundred files later.)
CREATE OR REPLACE VIEW public.v_unified_verification AS
SELECT
  b.id AS business_id,
  b.business_name,
  b.registration_number,
  c.id AS certificate_id,
  c.certificate_number,
  c.verification_hash,
  c.level,
  c.issue_date,
  c.expiry_date,
  c.status AS certificate_status,
  c.security_hash,
  cert.id AS certification_id,
  cert.status AS certification_status
FROM public.businesses b
JOIN public.certificates c ON c.business_id = b.id
LEFT JOIN public.certifications cert ON c.certification_id = cert.id
WHERE c.status = 'active' AND c.expiry_date >= CURRENT_DATE;

-- 6. Trigger to automatically revoke or expire dependent certificates when parent certification updates
CREATE OR REPLACE FUNCTION sync_certificate_status_from_certification()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('expired', 'revoked') THEN
    UPDATE public.certificates
    SET status = NEW.status,
        revoked_at = CASE WHEN NEW.status = 'revoked' THEN NOW() ELSE revoked_at END,
        revocation_reason = CASE WHEN NEW.status = 'revoked' THEN 'Cascaded from parent certification update' ELSE revocation_reason END
    WHERE certification_id = NEW.id AND status = 'active';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_certificate_status ON public.certifications;

CREATE TRIGGER trg_sync_certificate_status
AFTER UPDATE ON public.certifications
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION sync_certificate_status_from_certification();

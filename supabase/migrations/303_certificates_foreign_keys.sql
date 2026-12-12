-- supabase/migrations/303_certificates_foreign_keys.sql
-- Migration: Foreign Key Constraints & Referential Integrity for Certificates & Certifications

DO $$ 
BEGIN
  -- 1. Ensure FK from certificates(business_id) -> businesses(id)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_certificates_business'
  ) THEN
    ALTER TABLE public.certificates
    ADD CONSTRAINT fk_certificates_business
      FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;
  END IF;

  -- 2. Ensure FK from certifications(business_id) -> businesses(id)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_certifications_business'
  ) THEN
    ALTER TABLE public.certifications
    ADD CONSTRAINT fk_certifications_business
      FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;
  END IF;

  -- 3. Ensure FK from certificates(certification_id) -> certifications(id)
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_certificates_certification'
  ) THEN
    ALTER TABLE public.certificates
    ADD CONSTRAINT fk_certificates_certification
      FOREIGN KEY (certification_id) REFERENCES public.certifications(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 4. Clean up orphaned certificate records without a valid business link
DELETE FROM public.certificates 
WHERE business_id NOT IN (SELECT id FROM public.businesses);

DELETE FROM public.certifications 
WHERE business_id NOT IN (SELECT id FROM public.businesses);

-- 5. Additional foreign key index for verification performance
CREATE INDEX IF NOT EXISTS idx_certificates_fk_business ON public.certificates(business_id);
CREATE INDEX IF NOT EXISTS idx_certifications_fk_business ON public.certifications(business_id);

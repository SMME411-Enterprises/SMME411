-- supabase/migrations/026_certificates_enhanced.sql
-- Enhanced Certificate Schema

-- Add columns to public.certificates for advanced features
ALTER TABLE public.certificates 
ADD COLUMN IF NOT EXISTS security_hash VARCHAR(128),
ADD COLUMN IF NOT EXISTS custom_branding JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS pdf_options JSONB DEFAULT '{}'::jsonb;

-- Create an index for faster security hash lookups
CREATE INDEX IF NOT EXISTS idx_certificates_security_hash ON public.certificates(security_hash);

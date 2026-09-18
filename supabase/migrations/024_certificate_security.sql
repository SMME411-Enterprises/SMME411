-- supabase/migrations/024_certificate_security.sql

-- Enhanced certificate table with UUID + QR
CREATE TABLE IF NOT EXISTS public.certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    certificate_number VARCHAR(50) UNIQUE NOT NULL,
    verification_uuid UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
    level VARCHAR(20) NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
    qr_code TEXT,
    revoked_at TIMESTAMP,
    revocation_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create sequence for certificate numbers
CREATE SEQUENCE IF NOT EXISTS certificate_sequence START 1;

-- Generate certificate number function
CREATE OR REPLACE FUNCTION generate_certificate_number()
RETURNS TEXT AS $$
DECLARE
  year TEXT;
  sequence TEXT;
BEGIN
  year := to_char(CURRENT_DATE, 'YYYY');
  sequence := lpad(nextval('certificate_sequence')::text, 6, '0');
  RETURN 'SMME411-CERT-' || year || '-' || sequence;
END;
$$ LANGUAGE plpgsql;

-- Function to generate verification UUID
CREATE OR REPLACE FUNCTION generate_verification_uuid()
RETURNS UUID AS $$
BEGIN
  RETURN gen_random_uuid();
END;
$$ LANGUAGE plpgsql;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_certificates_business ON certificates(business_id);
CREATE INDEX IF NOT EXISTS idx_certificates_uuid ON certificates(verification_uuid);
CREATE INDEX IF NOT EXISTS idx_certificates_number ON certificates(certificate_number);

-- supabase/migrations/019_certificate_security.sql

CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  certificate_number TEXT UNIQUE NOT NULL,
  level TEXT CHECK (level IN ('member', 'verified', 'trusted', 'elite')),
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expiry_date DATE NOT NULL,
  verification_hash TEXT UNIQUE NOT NULL,
  qr_code TEXT,
  status TEXT DEFAULT 'active',
  revoked_at TIMESTAMP,
  revocation_reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certificate_verification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id UUID REFERENCES certificates(id),
  ip_address TEXT,
  user_agent TEXT,
  verified_at TIMESTAMP DEFAULT NOW()
);

-- Sequence for certificates if it doesn't exist
CREATE SEQUENCE IF NOT EXISTS certificate_sequence;

-- Function to generate certificate number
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

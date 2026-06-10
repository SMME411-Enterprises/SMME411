-- supabase/migrations/006_certifications.sql

-- Certifications table
CREATE TABLE certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('member', 'verified', 'trusted', 'elite')),
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expiry_date DATE NOT NULL,
  verification_hash TEXT UNIQUE NOT NULL,
  qr_code_url TEXT,
  pdf_url TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Badges table
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  badge_type TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  embed_code TEXT,
  issued_at TIMESTAMP DEFAULT NOW()
);

-- Certification requirements tracking
CREATE TABLE certification_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  requirement TEXT NOT NULL,
  met BOOLEAN DEFAULT FALSE,
  met_at TIMESTAMP,
  expires_at TIMESTAMP
);

-- Indexes
CREATE INDEX idx_certifications_business ON certifications(business_id);
CREATE INDEX idx_certifications_hash ON certifications(verification_hash);
CREATE INDEX idx_certifications_expiry ON certifications(expiry_date);
CREATE INDEX idx_badges_business ON badges(business_id);

-- Verification view
CREATE VIEW public_verification AS
SELECT 
  b.business_name,
  b.trust_score,
  c.level,
  c.issue_date,
  c.expiry_date,
  c.verification_hash
FROM certifications c
JOIN businesses b ON c.business_id = b.id
WHERE c.status = 'active' AND c.expiry_date > CURRENT_DATE;

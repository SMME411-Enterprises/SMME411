-- supabase/migrations/015_beneficial_ownership.sql

-- Beneficial owners table
CREATE TABLE IF NOT EXISTS beneficial_owners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Natural person details
  full_name TEXT NOT NULL,
  id_number TEXT NOT NULL,
  passport_number TEXT,
  nationality TEXT,
  date_of_birth DATE,
  residential_address TEXT,
  
  -- Ownership details
  ownership_percentage DECIMAL(5,2) NOT NULL CHECK (ownership_percentage >= 5),
  ownership_type TEXT CHECK (ownership_type IN ('direct', 'indirect', 'beneficial')),
  
  -- Identification documents
  id_document_url TEXT,
  passport_url TEXT,
  proof_of_address_url TEXT,
  
  -- Declaration metadata
  declared_date DATE,
  declared_by UUID REFERENCES users(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'declared', 'filed', 'rejected')),
  
  -- CIPC filing
  cipc_reference TEXT,
  filed_date DATE,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Securities/Members register
CREATE TABLE IF NOT EXISTS securities_register (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Shareholder/member details
  shareholder_name TEXT NOT NULL,
  shareholder_type TEXT CHECK (shareholder_type IN ('individual', 'company', 'trust')),
  id_number TEXT,
  registration_number TEXT,
  
  -- Securities held
  share_class TEXT,
  share_count INTEGER,
  percentage_held DECIMAL(5,2),
  certificate_number TEXT,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Beneficial ownership declarations
CREATE TABLE IF NOT EXISTS beneficial_declarations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  
  -- Declaration details
  declaration_date DATE NOT NULL,
  declaration_year TEXT NOT NULL, -- e.g., "2024"
  
  -- Declarants
  declared_by UUID REFERENCES users(id),
  director_approval JSONB, -- {director_id, approved_at, signature}
  
  -- Supporting documents
  register_url TEXT,
  mandate_url TEXT,
  
  -- Status tracking
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'filed', 'rejected')),
  cipc_reference TEXT,
  filed_date DATE,
  rejection_reason TEXT,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_beneficial_owners_business ON beneficial_owners(business_id);
CREATE INDEX IF NOT EXISTS idx_securities_register_business ON securities_register(business_id);
CREATE INDEX IF NOT EXISTS idx_beneficial_declarations_business ON beneficial_declarations(business_id);

-- RLS policies
ALTER TABLE beneficial_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE securities_register ENABLE ROW LEVEL SECURITY;
ALTER TABLE beneficial_declarations ENABLE ROW LEVEL SECURITY;

-- Dynamic safety drop of policies if exist
DROP POLICY IF EXISTS beneficial_owners_business ON beneficial_owners;
DROP POLICY IF EXISTS securities_register_business ON securities_register;

CREATE POLICY beneficial_owners_business ON beneficial_owners
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY securities_register_business ON securities_register
  FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

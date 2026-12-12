-- supabase/migrations/107_business_identity.sql

-- Central business identity
CREATE TABLE IF NOT EXISTS business_identities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- SMME411 ID (SB-00094852)
    smme411_id TEXT UNIQUE NOT NULL,
    
    -- External IDs
    cipc_number TEXT,
    vat_number TEXT,
    sars_tax_number TEXT,
    uif_number TEXT,
    bee_certificate_number TEXT,
    
    -- Banking
    bank_account_number TEXT,
    bank_name TEXT,
    bank_branch_code TEXT,
    
    -- Verification status
    identity_verified BOOLEAN DEFAULT FALSE,
    identity_verified_at TIMESTAMP WITH TIME ZONE,
    identity_verified_by UUID REFERENCES auth.users(id),
    
    -- All linked data
    linked_data JSONB DEFAULT '{}'::jsonb,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(business_id)
);

-- Function to generate SMME411 ID
CREATE OR REPLACE FUNCTION generate_smme411_id()
RETURNS TRIGGER AS $$
DECLARE
    year TEXT;
    sequence TEXT;
BEGIN
    year := TO_CHAR(NOW(), 'YY');
    sequence := LPAD((SELECT COUNT(*) + 1 FROM business_identities)::TEXT, 6, '0');
    NEW.smme411_id := 'SB-' || year || '-' || sequence;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER generate_smme411_id_trigger
    BEFORE INSERT ON business_identities
    FOR EACH ROW
    EXECUTE FUNCTION generate_smme411_id();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_business_identities_smme411 ON business_identities(smme411_id);
CREATE INDEX IF NOT EXISTS idx_business_identities_cipc ON business_identities(cipc_number);
CREATE INDEX IF NOT EXISTS idx_business_identities_vat ON business_identities(vat_number);

-- RLS
ALTER TABLE business_identities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business can view own identity"
    ON business_identities
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

CREATE POLICY "Service role can manage identities"
    ON business_identities
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

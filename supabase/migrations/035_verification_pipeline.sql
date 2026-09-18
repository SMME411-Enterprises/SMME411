-- supabase/migrations/035_verification_pipeline.sql

-- Verification requests
CREATE TABLE IF NOT EXISTS verification_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    verification_type TEXT NOT NULL CHECK (verification_type IN ('cipc', 'sars', 'identity', 'bank', 'address')),
    
    -- Document uploads
    document_urls TEXT[] DEFAULT '{}',
    document_hashes TEXT[] DEFAULT '{}',
    
    -- Extracted data
    extracted_data JSONB DEFAULT '{}'::jsonb,
    extracted_confidence INTEGER DEFAULT 0,
    
    -- Verification status
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'review', 'verified', 'rejected', 'expired')),
    verification_method TEXT CHECK (verification_method IN ('ai_upload', 'ai_extract', 'cross_validate', 'human_review', 'full')),
    
    -- AI analysis results
    ai_analysis JSONB DEFAULT '{}'::jsonb,
    fraud_indicators JSONB DEFAULT '[]'::jsonb,
    fraud_score INTEGER DEFAULT 0,
    
    -- Human review (if needed)
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    review_notes TEXT,
    
    -- Verification result
    verified_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '365 days',
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verification logs
CREATE TABLE IF NOT EXISTS verification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES verification_requests(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    status_before TEXT,
    status_after TEXT,
    message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verified documents registry
CREATE TABLE IF NOT EXISTS verified_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    verification_request_id UUID REFERENCES verification_requests(id),
    
    document_type TEXT NOT NULL,
    document_number TEXT,
    document_url TEXT,
    document_hash TEXT,
    
    verification_status TEXT DEFAULT 'active' CHECK (verification_status IN ('active', 'expired', 'revoked')),
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    
    security_seal TEXT,
    qr_code TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verification templates
CREATE TABLE IF NOT EXISTS verification_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('cipc', 'sars', 'identity', 'bank', 'address')),
    description TEXT,
    required_documents JSONB DEFAULT '[]'::jsonb,
    validation_rules JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert templates
INSERT INTO verification_templates (name, type, description, required_documents) VALUES
('CIPC Verification', 'cipc', 'Verify business registration with CIPC', 
 '["CIPC Registration Certificate", "Proof of address", "Director ID copies"]'),
('SARS Verification', 'sars', 'Verify tax compliance with SARS',
 '["SARS IT34/ITR14", "Tax Clearance Certificate", "VAT registration (if applicable)"]'),
('Identity Verification', 'identity', 'Verify individual identity',
 '["ID Document/Passport", "Selfie with ID", "Proof of address"]'),
('Bank Verification', 'bank', 'Verify bank account ownership',
 '["Bank confirmation letter", "Latest statement", "Account holder ID"]');

-- RLS
ALTER TABLE verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE verified_documents ENABLE ROW LEVEL SECURITY;

-- Check if policies exist before creating them to avoid duplication errors
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'verification_requests' AND policyname = 'Business can view own verification requests'
    ) THEN
        CREATE POLICY "Business can view own verification requests"
            ON verification_requests
            FOR SELECT
            TO authenticated
            USING (business_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'verification_requests' AND policyname = 'Business can create verification requests'
    ) THEN
        CREATE POLICY "Business can create verification requests"
            ON verification_requests
            FOR INSERT
            TO authenticated
            WITH CHECK (business_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'verification_requests' AND policyname = 'Service role can manage all'
    ) THEN
        CREATE POLICY "Service role can manage all"
            ON verification_requests
            FOR ALL
            TO service_role
            USING (true)
            WITH CHECK (true);
    END IF;
END
$$;

-- Bank statement verification records
CREATE TABLE IF NOT EXISTS bank_statement_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    verification_request_id UUID REFERENCES verification_requests(id),
    
    -- Statement data
    bank_name TEXT,
    account_number_last4 TEXT,
    account_holder_name TEXT,
    statement_period TEXT,
    monthly_turnovers DECIMAL(10,2)[] DEFAULT '{}',
    avg_monthly_turnover DECIMAL(10,2),
    transaction_count INTEGER,
    account_type TEXT CHECK (account_type IN ('cheque', 'savings', 'business', 'unknown')),
    
    -- AI analysis
    ai_confidence DECIMAL(3,2),
    ai_analysis JSONB DEFAULT '{}'::jsonb,
    fraud_indicators JSONB DEFAULT '[]'::jsonb,
    fraud_score INTEGER DEFAULT 0,
    
    -- Matching results
    name_match BOOLEAN DEFAULT FALSE,
    name_match_score DECIMAL(3,2),
    
    -- Verification status
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'ai_review', 'verified', 'rejected', 'expired')),
    verified_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '90 days',
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bank_statement_business ON bank_statement_verifications(business_id);
CREATE INDEX IF NOT EXISTS idx_bank_statement_status ON bank_statement_verifications(status);
CREATE INDEX IF NOT EXISTS idx_bank_statement_bank ON bank_statement_verifications(bank_name);

-- RLS
ALTER TABLE bank_statement_verifications ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'bank_statement_verifications' AND policyname = 'Business can view own bank statements'
    ) THEN
        CREATE POLICY "Business can view own bank statements"
            ON bank_statement_verifications
            FOR SELECT
            TO authenticated
            USING (business_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'bank_statement_verifications' AND policyname = 'Business can create bank statements'
    ) THEN
        CREATE POLICY "Business can create bank statements"
            ON bank_statement_verifications
            FOR INSERT
            TO authenticated
            WITH CHECK (business_id = auth.uid());
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'bank_statement_verifications' AND policyname = 'Service role can manage all'
    ) THEN
        CREATE POLICY "Service role can manage all"
            ON bank_statement_verifications
            FOR ALL
            TO service_role
            USING (true)
            WITH CHECK (true);
    END IF;
END
$$;

-- Function to extract last 4 digits
CREATE OR REPLACE FUNCTION extract_last4(account_number TEXT)
RETURNS TEXT AS $$
BEGIN
    RETURN RIGHT(REGEXP_REPLACE(account_number, '[^0-9]', '', 'g'), 4);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

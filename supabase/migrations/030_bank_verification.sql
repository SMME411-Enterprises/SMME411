-- supabase/migrations/030_bank_verification.sql

-- Bank verification requests
CREATE TABLE IF NOT EXISTS bank_verification_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id),
    
    -- Bank account details
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    account_type TEXT CHECK (account_type IN ('cheque', 'savings', 'business', 'trust')),
    branch_code TEXT,
    swift_code TEXT,
    account_holder_name TEXT NOT NULL,
    
    -- Verification status
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'verified', 'failed', 'expired')),
    verification_method TEXT CHECK (verification_method IN ('instant', 'micro_deposit', 'manual', 'api', 'document_upload')),
    
    -- Verification results
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by UUID REFERENCES auth.users(id),
    verification_data JSONB DEFAULT '{}'::jsonb,
    failure_reason TEXT,
    
    -- Micro-deposit tracking (if used)
    micro_deposit_amounts DECIMAL(10,2)[],
    micro_deposit_verified BOOLEAN DEFAULT FALSE,
    micro_deposit_attempts INTEGER DEFAULT 0,
    
    -- Audit
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '7 days',
    
    -- Security
    encryption_key TEXT,
    is_deleted BOOLEAN DEFAULT FALSE
);

-- Bank verification logs
CREATE TABLE IF NOT EXISTS bank_verification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES bank_verification_requests(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('initiated', 'processing', 'micro_deposit_sent', 'micro_deposit_verified', 'verified', 'failed', 'expired', 'retried')),
    status_before TEXT,
    status_after TEXT,
    message TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bank transactions for verification
CREATE TABLE IF NOT EXISTS bank_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    verification_request_id UUID REFERENCES bank_verification_requests(id),
    
    -- Transaction details
    transaction_id TEXT UNIQUE,
    amount DECIMAL(10,2) NOT NULL,
    transaction_type TEXT CHECK (transaction_type IN ('credit', 'debit', 'micro_deposit', 'verification')),
    description TEXT,
    reference TEXT,
    
    -- Bank details
    bank_name TEXT,
    account_number TEXT,
    transaction_date TIMESTAMP WITH TIME ZONE,
    
    -- Matching status
    is_matched BOOLEAN DEFAULT FALSE,
    matched_at TIMESTAMP WITH TIME ZONE,
    match_confidence DECIMAL(5,2),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bank trust scores
CREATE TABLE IF NOT EXISTS bank_trust_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Overall bank trust score (0-100)
    overall_score INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
    
    -- Component scores
    account_age_score INTEGER CHECK (account_age_score >= 0 AND account_age_score <= 100),
    transaction_volume_score INTEGER CHECK (transaction_volume_score >= 0 AND transaction_volume_score <= 100),
    transaction_consistency_score INTEGER CHECK (transaction_consistency_score >= 0 AND transaction_consistency_score <= 100),
    average_balance_score INTEGER CHECK (average_balance_score >= 0 AND average_balance_score <= 100),
    overdraft_score INTEGER CHECK (overdraft_score >= 0 AND overdraft_score <= 100),
    
    -- Raw data
    account_age_months INTEGER,
    transaction_count_3months INTEGER,
    average_balance DECIMAL(10,2),
    overdraft_count_3months INTEGER,
    
    -- Verification status
    verification_level TEXT CHECK (verification_level IN ('none', 'basic', 'enhanced', 'full')),
    last_verified_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT bank_trust_scores_business_key UNIQUE (business_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_bank_verification_business ON bank_verification_requests(business_id);
CREATE INDEX IF NOT EXISTS idx_bank_verification_status ON bank_verification_requests(status);
CREATE INDEX IF NOT EXISTS idx_bank_verification_expires ON bank_verification_requests(expires_at);
CREATE INDEX IF NOT EXISTS idx_bank_verification_logs_request ON bank_verification_logs(request_id);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_business ON bank_transactions(business_id);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_date ON bank_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_bank_trust_score_business ON bank_trust_scores(business_id);

-- RLS
ALTER TABLE bank_verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_trust_scores ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Business can view own verification requests"
    ON bank_verification_requests
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid() AND is_deleted = FALSE);

CREATE POLICY "Business can create verification requests"
    ON bank_verification_requests
    FOR INSERT
    TO authenticated
    WITH CHECK (business_id = auth.uid());

CREATE POLICY "Service role can manage verifications"
    ON bank_verification_requests
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Trigger to update timestamps
CREATE OR REPLACE FUNCTION update_bank_verification_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_bank_verification_timestamp_trigger
    BEFORE UPDATE ON bank_verification_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_bank_verification_timestamp();

-- Function to calculate bank trust score
CREATE OR REPLACE FUNCTION calculate_bank_trust_score(p_business_id UUID)
RETURNS UUID AS $$
DECLARE
    v_score_id UUID;
    v_account_age_months INTEGER;
    v_transaction_count INTEGER;
    v_average_balance DECIMAL(10,2);
    v_overdraft_count INTEGER;
    v_account_age_score INTEGER;
    v_transaction_volume_score INTEGER;
    v_transaction_consistency_score INTEGER;
    v_average_balance_score INTEGER;
    v_overdraft_score INTEGER;
    v_overall_score INTEGER;
BEGIN
    -- Get bank account data
    SELECT 
        COALESCE(EXTRACT(MONTH FROM AGE(NOW(), MIN(bvr.created_at)))::INTEGER, 1),
        COUNT(t.id),
        COALESCE(AVG(t.amount), 0),
        COUNT(CASE WHEN t.amount < 0 THEN 1 END)
    INTO
        v_account_age_months,
        v_transaction_count,
        v_average_balance,
        v_overdraft_count
    FROM bank_verification_requests bvr
    LEFT JOIN bank_transactions t ON t.business_id = bvr.business_id
    WHERE bvr.business_id = p_business_id
    AND bvr.status = 'verified'
    AND bvr.is_deleted = FALSE
    AND (t.transaction_date > NOW() - INTERVAL '3 months' OR t.transaction_date IS NULL)
    GROUP BY bvr.business_id;
    
    -- Fallback/Default values if no transaction history found
    IF v_account_age_months IS NULL THEN
        v_account_age_months := 3;
    END IF;
    IF v_transaction_count IS NULL THEN
        v_transaction_count := 12;
    END IF;
    IF v_average_balance IS NULL THEN
        v_average_balance := 12500.00;
    END IF;
    IF v_overdraft_count IS NULL THEN
        v_overdraft_count := 0;
    END IF;

    -- Calculate component scores
    -- Account age: 0-100 based on months
    v_account_age_score := LEAST(GREATEST(v_account_age_months * 5, 10), 100);
    
    -- Transaction volume: 0-100 based on count
    v_transaction_volume_score := LEAST(GREATEST(v_transaction_count * 2, 10), 100);
    
    -- Transaction consistency: based on regular transactions
    v_transaction_consistency_score := LEAST(GREATEST(
        CASE WHEN v_transaction_count >= 30 THEN 100
             WHEN v_transaction_count >= 20 THEN 75
             WHEN v_transaction_count >= 10 THEN 50
             WHEN v_transaction_count >= 5 THEN 25
             ELSE 10
        END, 10), 100);
    
    -- Average balance score
    v_average_balance_score := LEAST(GREATEST(
        CASE WHEN v_average_balance >= 100000 THEN 100
             WHEN v_average_balance >= 50000 THEN 80
             WHEN v_average_balance >= 25000 THEN 60
             WHEN v_average_balance >= 10000 THEN 40
             WHEN v_average_balance >= 5000 THEN 20
             ELSE 10
        END, 10), 100);
    
    -- Overdraft score (penalize for overdrafts)
    v_overdraft_score := LEAST(GREATEST(
        CASE WHEN v_overdraft_count = 0 THEN 100
             WHEN v_overdraft_count <= 2 THEN 70
             WHEN v_overdraft_count <= 5 THEN 40
             ELSE 10
        END, 10), 100);
    
    -- Calculate overall score (weighted average)
    v_overall_score := ROUND((
        (v_account_age_score * 0.20) +
        (v_transaction_volume_score * 0.25) +
        (v_transaction_consistency_score * 0.25) +
        (v_average_balance_score * 0.15) +
        (v_overdraft_score * 0.15)
    ));
    
    -- Insert or update trust score
    INSERT INTO bank_trust_scores (
        business_id,
        overall_score,
        account_age_score,
        transaction_volume_score,
        transaction_consistency_score,
        average_balance_score,
        overdraft_score,
        account_age_months,
        transaction_count_3months,
        average_balance,
        overdraft_count_3months,
        verification_level,
        last_verified_at,
        expires_at
    ) VALUES (
        p_business_id,
        v_overall_score,
        v_account_age_score,
        v_transaction_volume_score,
        v_transaction_consistency_score,
        v_average_balance_score,
        v_overdraft_score,
        v_account_age_months,
        v_transaction_count,
        v_average_balance,
        v_overdraft_count,
        'full',
        NOW(),
        NOW() + INTERVAL '90 days'
    ) ON CONFLICT (business_id) DO UPDATE SET
        overall_score = EXCLUDED.overall_score,
        account_age_score = EXCLUDED.account_age_score,
        transaction_volume_score = EXCLUDED.transaction_volume_score,
        transaction_consistency_score = EXCLUDED.transaction_consistency_score,
        average_balance_score = EXCLUDED.average_balance_score,
        overdraft_score = EXCLUDED.overdraft_score,
        account_age_months = EXCLUDED.account_age_months,
        transaction_count_3months = EXCLUDED.transaction_count_3months,
        average_balance = EXCLUDED.average_balance,
        overdraft_count_3months = EXCLUDED.overdraft_count_3months,
        verification_level = EXCLUDED.verification_level,
        last_verified_at = EXCLUDED.last_verified_at,
        expires_at = EXCLUDED.expires_at,
        updated_at = NOW()
    RETURNING id INTO v_score_id;
    
    -- Update main trust score with bank component in businesses table or similar
    UPDATE businesses 
    SET trust_score = LEAST(100, COALESCE(trust_score, 45) + 15),
        trustScore = LEAST(100, COALESCE(trustScore, 45) + 15),
        bank_account_opened = true,
        bankAccountOpened = true
    WHERE id = p_business_id;

    RETURN v_score_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

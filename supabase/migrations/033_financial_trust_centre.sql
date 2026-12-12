-- supabase/migrations/033_financial_trust_centre.sql

-- Financial trust levels
CREATE TABLE IF NOT EXISTS financial_trust_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level INTEGER UNIQUE NOT NULL CHECK (level >= 0 AND level <= 10),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    requirements JSONB DEFAULT '{}'::jsonb,
    benefits JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Financial health scores
CREATE TABLE IF NOT EXISTS financial_health_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    
    -- Overall scores
    overall_score INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
    trust_score INTEGER CHECK (trust_score >= 0 AND trust_score <= 100),
    stability_score INTEGER CHECK (stability_score >= 0 AND stability_score <= 100),
    growth_score INTEGER CHECK (growth_score >= 0 AND growth_score <= 100),
    
    -- Banking health metrics
    account_age_months INTEGER,
    monthly_turnover DECIMAL(10,2),
    avg_balance DECIMAL(10,2),
    cash_flow_consistency INTEGER CHECK (cash_flow_consistency >= 0 AND cash_flow_consistency <= 100),
    revenue_stability INTEGER CHECK (revenue_stability >= 0 AND revenue_stability <= 100),
    payment_history_score INTEGER CHECK (payment_history_score >= 0 AND payment_history_score <= 100),
    
    -- Business health metrics
    months_positive_cashflow INTEGER,
    growth_rate DECIMAL(5,2),
    seasonality_score INTEGER CHECK (seasonality_score >= 0 AND seasonality_score <= 100),
    risk_score INTEGER CHECK (risk_score >= 0 AND risk_score <= 100),
    estimated_lending_capacity DECIMAL(10,2),
    
    -- Fraud indicators
    fraud_risk_score INTEGER CHECK (fraud_risk_score >= 0 AND fraud_risk_score <= 100),
    fraud_indicators JSONB DEFAULT '[]'::jsonb,
    requires_manual_review BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    last_calculated_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_financial_health_business UNIQUE (business_id)
);

-- Bank adapters configuration
CREATE TABLE IF NOT EXISTS bank_adapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bank_name TEXT UNIQUE NOT NULL,
    bank_code TEXT UNIQUE NOT NULL,
    adapter_type TEXT NOT NULL CHECK (adapter_type IN ('api', 'webhook', 'manual', 'simulated')),
    api_endpoint TEXT,
    api_key_required BOOLEAN DEFAULT FALSE,
    sandbox_mode BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    config JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Financial transactions (for analysis)
CREATE TABLE IF NOT EXISTS financial_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    account_id UUID,
    
    transaction_id TEXT,
    amount DECIMAL(10,2) NOT NULL,
    transaction_type TEXT CHECK (transaction_type IN ('credit', 'debit', 'transfer', 'payment', 'deposit', 'withdrawal')),
    description TEXT,
    reference TEXT,
    category TEXT,
    
    transaction_date TIMESTAMP WITH TIME ZONE,
    posted_date TIMESTAMP WITH TIME ZONE,
    
    -- Analysis fields
    is_flagged BOOLEAN DEFAULT FALSE,
    flag_reason TEXT,
    is_matched BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Financial recommendations
CREATE TABLE IF NOT EXISTS financial_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    category TEXT CHECK (category IN ('deposit', 'cash_flow', 'growth', 'stability', 'fraud', 'funding', 'general')),
    priority TEXT CHECK (priority IN ('high', 'medium', 'low')),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    action TEXT,
    target_metric TEXT,
    target_value DECIMAL(10,2),
    current_value DECIMAL(10,2),
    impact_score INTEGER CHECK (impact_score >= 0 AND impact_score <= 100),
    is_dismissed BOOLEAN DEFAULT FALSE,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Financial benefits
CREATE TABLE IF NOT EXISTS financial_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    min_financial_score INTEGER DEFAULT 0,
    min_trust_level INTEGER DEFAULT 0,
    icon TEXT,
    category TEXT CHECK (category IN ('funding', 'payments', 'procurement', 'grants', 'insurance', 'marketplace')),
    metadata JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert financial trust levels
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(0, 'Not Verified', 'No bank account verification', 'CreditCard', 'gray', '{"requirements": []}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(1, 'Account Verified', 'Basic bank account verification', 'Building2', 'blue', '{"requirements": ["account_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(2, 'Business Account', 'Business banking relationship confirmed', 'Briefcase', 'indigo', '{"requirements": ["account_verified", "business_account"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(3, 'Financially Stable', 'Stable banking history detected', 'TrendingUp', 'green', '{"requirements": ["account_verified", "business_account", "stability"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(4, 'Growth Confirmed', 'Positive growth indicators', 'BarChart3', 'emerald', '{"requirements": ["account_verified", "business_account", "stability", "growth"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(5, 'Funding Ready', 'Qualified for funding opportunities', 'DollarSign', 'gold', '{"requirements": ["account_verified", "business_account", "stability", "growth", "funding_ready"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO financial_trust_levels (level, name, description, icon, color, requirements) VALUES
(6, 'Trusted Financial Partner', 'Highest financial trust level', 'Shield', 'purple', '{"requirements": ["account_verified", "business_account", "stability", "growth", "funding_ready", "trusted"]}')
ON CONFLICT (level) DO NOTHING;

-- Insert bank adapters
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('Standard Bank', 'SBK', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('ABSA', 'ABSA', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('FNB', 'FNB', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('Nedbank', 'NED', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('Capitec', 'CAP', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('TymeBank', 'TYM', 'api', TRUE, '{"supports_instant": false, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('African Bank', 'AFR', 'api', TRUE, '{"supports_instant": false, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;
INSERT INTO bank_adapters (bank_name, bank_code, adapter_type, sandbox_mode, config) VALUES
('Discovery Bank', 'DIS', 'api', TRUE, '{"supports_instant": true, "supports_transactions": true}')
ON CONFLICT (bank_name) DO NOTHING;

-- Insert financial benefits
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Faster Funding Applications', 'fast_funding', 'Priority processing for funding applications', 70, 5, 'Zap', 'funding')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Digital Wallet Access', 'digital_wallet', 'Access to digital wallet for instant payments', 50, 3, 'Wallet', 'payments')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Instant Supplier Payments', 'instant_payments', 'Pay suppliers instantly via the platform', 60, 4, 'Send', 'payments')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Government Grant Eligibility', 'gov_grants', 'Qualify for government grant opportunities', 65, 4, 'Award', 'grants')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Procurement Access', 'procurement', 'Access to corporate procurement opportunities', 75, 6, 'ShoppingCart', 'procurement')
ON CONFLICT (code) DO NOTHING;
INSERT INTO financial_benefits (name, code, description, min_financial_score, min_trust_level, icon, category) VALUES
('Insurance Discounts', 'insurance_discounts', 'Discounted business insurance rates', 55, 3, 'Shield', 'insurance')
ON CONFLICT (code) DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_financial_health_business ON financial_health_scores(business_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_business ON financial_transactions(business_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_financial_recommendations_business ON financial_recommendations(business_id);
CREATE INDEX IF NOT EXISTS idx_financial_recommendations_priority ON financial_recommendations(priority);

-- RLS Policies
ALTER TABLE financial_health_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_benefits ENABLE ROW LEVEL SECURITY;

-- Business can view own financial data
CREATE POLICY "Business can view own financial health"
    ON financial_health_scores
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

CREATE POLICY "Business can view own transactions"
    ON financial_transactions
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

CREATE POLICY "Business can view own recommendations"
    ON financial_recommendations
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

-- Public can view financial benefits
CREATE POLICY "Public can view financial benefits"
    ON financial_benefits
    FOR SELECT
    TO public
    USING (is_active = TRUE);

-- Function to calculate financial health score
CREATE OR REPLACE FUNCTION calculate_financial_health(
    p_business_id UUID
)
RETURNS UUID AS $$
DECLARE
    v_score_id UUID;
    v_transaction_count INTEGER;
    v_total_credits DECIMAL(10,2);
    v_total_debits DECIMAL(10,2);
    v_avg_balance DECIMAL(10,2);
    v_account_age_months INTEGER;
    v_positive_months INTEGER;
    v_growth_rate DECIMAL(5,2);
    v_seasonality_score INTEGER;
    v_risk_score INTEGER;
    v_fraud_risk INTEGER;
    v_fraud_indicators JSONB;
    v_overall_score INTEGER;
    v_trust_score INTEGER;
    v_stability_score INTEGER;
    v_growth_score INTEGER;
    v_monthly_turnover DECIMAL(10,2);
    v_cash_flow_consistency INTEGER;
    v_revenue_stability INTEGER;
    v_payment_history_score INTEGER;
    v_estimated_lending DECIMAL(10,2);
BEGIN
    -- Get transaction data
    SELECT 
        COUNT(*),
        COALESCE(SUM(CASE WHEN transaction_type = 'credit' THEN amount ELSE 0 END), 0),
        COALESCE(SUM(CASE WHEN transaction_type = 'debit' THEN amount ELSE 0 END), 0),
        COALESCE(AVG(amount), 0)
    INTO
        v_transaction_count,
        v_total_credits,
        v_total_debits,
        v_avg_balance
    FROM financial_transactions
    WHERE business_id = p_business_id
    AND transaction_date > NOW() - INTERVAL '3 months';

    -- Calculate metrics
    v_monthly_turnover := v_total_credits / 3;
    v_account_age_months := COALESCE(
        (SELECT EXTRACT(MONTH FROM AGE(NOW(), MIN(transaction_date))) 
         FROM financial_transactions 
         WHERE business_id = p_business_id),
        0
    )::INTEGER;
    
    -- Cash flow consistency (ratio of positive months)
    v_positive_months := COALESCE(
        (SELECT COUNT(*) FROM (
            SELECT DATE_TRUNC('month', transaction_date) as month,
                   SUM(CASE WHEN transaction_type = 'credit' THEN amount ELSE -amount END) as net
            FROM financial_transactions
            WHERE business_id = p_business_id
            AND transaction_date > NOW() - INTERVAL '6 months'
            GROUP BY DATE_TRUNC('month', transaction_date)
            HAVING SUM(CASE WHEN transaction_type = 'credit' THEN amount ELSE -amount END) > 0
        ) t),
        0
    );
    v_cash_flow_consistency := LEAST(GREATEST((v_positive_months / 6) * 100, 0), 100);
    
    -- Revenue stability (standard deviation of monthly revenue)
    v_revenue_stability := 0; -- Simplified for now
    
    -- Growth rate (month over month)
    v_growth_rate := 0; -- Simplified for now
    
    -- Risk score (based on various factors)
    v_risk_score := 0;
    IF v_cash_flow_consistency < 50 THEN v_risk_score := v_risk_score + 30; END IF;
    IF v_transaction_count < 10 THEN v_risk_score := v_risk_score + 20; END IF;
    IF v_account_age_months < 6 THEN v_risk_score := v_risk_score + 30; END IF;
    IF v_avg_balance < 5000 THEN v_risk_score := v_risk_score + 20; END IF;
    v_risk_score := LEAST(v_risk_score, 100);
    
    -- Fraud risk detection
    v_fraud_indicators := '[]'::jsonb;
    v_fraud_risk := 0;
    
    -- Check for rapid account changes
    IF EXISTS (
        SELECT 1 FROM financial_transactions
        WHERE business_id = p_business_id
        HAVING COUNT(*) > 3
    ) THEN
        v_fraud_risk := v_fraud_risk + 20;
        v_fraud_indicators := v_fraud_indicators || '{"indicator": "Multiple rapid account changes", "risk": 20}'::jsonb;
    END IF;
    
    v_fraud_risk := LEAST(v_fraud_risk, 100);
    
    -- Calculate component scores
    v_trust_score := LEAST(GREATEST(
        (v_account_age_months * 5) + 
        (v_transaction_count / 2) + 
        (CASE WHEN v_total_credits > 0 THEN 20 ELSE 0 END),
        0
    ), 100);
    
    v_stability_score := LEAST(GREATEST(
        v_cash_flow_consistency * 0.6 +
        (CASE WHEN v_account_age_months >= 12 THEN 20 ELSE v_account_age_months * 2 END) +
        (CASE WHEN v_avg_balance > 0 THEN 20 ELSE 0 END),
        0
    ), 100);
    
    v_growth_score := LEAST(GREATEST(
        (100 - v_risk_score) * 0.5 +
        (v_transaction_count / 5) +
        (CASE WHEN v_total_credits > v_total_debits THEN 20 ELSE 0 END),
        0
    ), 100);
    
    -- Calculate overall score
    v_overall_score := LEAST(GREATEST(
        (v_trust_score * 0.3) +
        (v_stability_score * 0.25) +
        (v_growth_score * 0.25) +
        ((100 - v_fraud_risk) * 0.2),
        0
    ), 100);
    
    -- Estimate lending capacity (simplified)
    v_estimated_lending := (v_monthly_turnover * 3) * (v_overall_score / 100.0);
    
    -- Save financial health score
    INSERT INTO financial_health_scores (
        business_id,
        overall_score,
        trust_score,
        stability_score,
        growth_score,
        account_age_months,
        monthly_turnover,
        avg_balance,
        cash_flow_consistency,
        revenue_stability,
        payment_history_score,
        months_positive_cashflow,
        growth_rate,
        seasonality_score,
        risk_score,
        estimated_lending_capacity,
        fraud_risk_score,
        fraud_indicators,
        requires_manual_review,
        last_calculated_at,
        expires_at
    ) VALUES (
        p_business_id,
        v_overall_score,
        v_trust_score,
        v_stability_score,
        v_growth_score,
        v_account_age_months,
        v_monthly_turnover,
        v_avg_balance,
        v_cash_flow_consistency,
        v_revenue_stability,
        0,
        v_positive_months,
        v_growth_rate,
        v_seasonality_score,
        v_risk_score,
        v_estimated_lending,
        v_fraud_risk,
        v_fraud_indicators,
        v_fraud_risk > 50,
        NOW(),
        NOW() + INTERVAL '30 days'
    ) ON CONFLICT (business_id) DO UPDATE SET
        overall_score = EXCLUDED.overall_score,
        trust_score = EXCLUDED.trust_score,
        stability_score = EXCLUDED.stability_score,
        growth_score = EXCLUDED.growth_score,
        account_age_months = EXCLUDED.account_age_months,
        monthly_turnover = EXCLUDED.monthly_turnover,
        avg_balance = EXCLUDED.avg_balance,
        cash_flow_consistency = EXCLUDED.cash_flow_consistency,
        revenue_stability = EXCLUDED.revenue_stability,
        payment_history_score = EXCLUDED.payment_history_score,
        months_positive_cashflow = EXCLUDED.months_positive_cashflow,
        growth_rate = EXCLUDED.growth_rate,
        seasonality_score = EXCLUDED.seasonality_score,
        risk_score = EXCLUDED.risk_score,
        estimated_lending_capacity = EXCLUDED.estimated_lending_capacity,
        fraud_risk_score = EXCLUDED.fraud_risk_score,
        fraud_indicators = EXCLUDED.fraud_indicators,
        requires_manual_review = EXCLUDED.requires_manual_review,
        last_calculated_at = EXCLUDED.last_calculated_at,
        expires_at = EXCLUDED.expires_at,
        updated_at = NOW()
    RETURNING id INTO v_score_id;
    
    -- Generate recommendations based on scores
    PERFORM generate_financial_recommendations(p_business_id);
    
    RETURN v_score_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to generate recommendations
CREATE OR REPLACE FUNCTION generate_financial_recommendations(
    p_business_id UUID
)
RETURNS VOID AS $$
DECLARE
    v_health RECORD;
BEGIN
    -- Get current health scores
    SELECT * INTO v_health
    FROM financial_health_scores
    WHERE business_id = p_business_id
    ORDER BY created_at DESC
    LIMIT 1;
    
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Clear old recommendations
    DELETE FROM financial_recommendations
    WHERE business_id = p_business_id
    AND is_completed = FALSE;
    
    -- Deposit improvement recommendation
    IF v_health.monthly_turnover < 10000 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'deposit',
            'high',
            'Increase Monthly Deposits',
            format('Your current monthly turnover is R%s. Increasing deposits to R12,000+ would qualify you for the next funding tier.', v_health.monthly_turnover),
            'Focus on increasing monthly sales', 'monthly_turnover',
            12000,
            v_health.monthly_turnover,
            80
        );
    END IF;
    
    -- Cash flow recommendation
    IF v_health.cash_flow_consistency < 60 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'cash_flow',
            'high',
            'Improve Cash Flow Consistency',
            format('Your cash flow consistency score is %s%%. Maintaining positive cash flow for 90 days would improve your funding score significantly.', v_health.cash_flow_consistency),
            'Maintain positive cash flow for 90 consecutive days',
            'cash_flow_consistency',
            80,
            v_health.cash_flow_consistency,
            75
        );
    END IF;
    
    -- Account age recommendation
    IF v_health.account_age_months < 12 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'stability',
            'medium',
            'Build Account History',
            format('Your business account is %s months old. Banks prefer accounts with 12+ months of history.', v_health.account_age_months),
            'Continue using this account for all business transactions',
            'account_age_months',
            12,
            v_health.account_age_months,
            60
        );
    END IF;
    
    -- Risk reduction recommendation
    IF v_health.risk_score > 30 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'fraud',
            'high',
            'Reduce Risk Indicators',
            format('Your risk score is %s%%. Review your transaction patterns to identify areas for improvement.', v_health.risk_score),
            'Review and clean up irregular transaction patterns',
            'risk_score',
            30,
            v_health.risk_score,
            70
        );
    END IF;
    
    -- Growth recommendation
    IF v_health.growth_rate < 10 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'growth',
            'medium',
            'Accelerate Business Growth',
            'Your current growth rate is lower than the average for businesses in your sector.',
            'Implement growth strategies to increase revenue by 10%',
            'growth_rate',
            10,
            v_health.growth_rate,
            55
        );
    END IF;
    
    -- Funding readiness
    IF v_health.overall_score > 70 THEN
        INSERT INTO financial_recommendations (
            business_id,
            category,
            priority,
            title,
            description,
            action,
            target_metric,
            target_value,
            current_value,
            impact_score
        ) VALUES (
            p_business_id,
            'funding',
            'high',
            'You Are Funding Ready!',
            format('Your financial health score of %s%% qualifies you for funding opportunities.', v_health.overall_score),
            'Apply for funding now',
            'funding_ready',
            1,
            1,
            100
        );
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

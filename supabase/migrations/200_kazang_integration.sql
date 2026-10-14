-- Complete migration for Kazang integration
-- supabase/migrations/200_kazang_integration.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Kazang merchants
CREATE TABLE IF NOT EXISTS kazang_merchants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    merchant_code TEXT NOT NULL,
    api_key_hash TEXT NOT NULL,
    terminal_id TEXT,
    terminal_type TEXT CHECK (terminal_type IN ('vas', 'card', 'both')),
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_kazang_merchants_business ON kazang_merchants(business_id);
CREATE INDEX idx_kazang_merchants_code ON kazang_merchants(merchant_code);

-- Kazang transactions
CREATE TABLE IF NOT EXISTS kazang_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    transaction_type TEXT CHECK (transaction_type IN ('airtime', 'electricity', 'dstv', 'bill_payment', 'card_payment', 'cash_withdrawal', 'supplier_payment')),
    amount DECIMAL(12,2) NOT NULL,
    fee DECIMAL(12,2) DEFAULT 0,
    commission DECIMAL(12,2) DEFAULT 0,
    kazang_ref TEXT,
    local_id TEXT,
    client_reference TEXT,
    customer_cell TEXT,
    customer_network TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded')),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_kazang_transactions_business ON kazang_transactions(business_id);
CREATE INDEX idx_kazang_transactions_status ON kazang_transactions(status);
CREATE INDEX idx_kazang_transactions_kazang_ref ON kazang_transactions(kazang_ref);
CREATE INDEX idx_kazang_transactions_created ON kazang_transactions(created_at);

-- Kazang wallet balances
CREATE TABLE IF NOT EXISTS kazang_wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE UNIQUE,
    balance DECIMAL(12,2) DEFAULT 0,
    pending_balance DECIMAL(12,2) DEFAULT 0,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_kazang_wallets_business ON kazang_wallets(business_id);

-- Kazang daily summaries
CREATE TABLE IF NOT EXISTS kazang_daily_summary (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    total_transactions INTEGER DEFAULT 0,
    total_amount DECIMAL(12,2) DEFAULT 0,
    total_commission DECIMAL(12,2) DEFAULT 0,
    by_type JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_kazang_daily_summary_business_date ON kazang_daily_summary(business_id, date);

-- RLS Policies
ALTER TABLE kazang_merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE kazang_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE kazang_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE kazang_daily_summary ENABLE ROW LEVEL SECURITY;

-- Business can view own data
CREATE POLICY "Business can view own merchants" ON kazang_merchants
    FOR SELECT TO authenticated USING (business_id = auth.uid());
    
CREATE POLICY "Business can view own transactions" ON kazang_transactions
    FOR SELECT TO authenticated USING (business_id = auth.uid());
    
CREATE POLICY "Business can view own wallet" ON kazang_wallets
    FOR SELECT TO authenticated USING (business_id = auth.uid());
    
CREATE POLICY "Business can view own summary" ON kazang_daily_summary
    FOR SELECT TO authenticated USING (business_id = auth.uid());

-- Service role can manage all
CREATE POLICY "Service role can manage kazang data" ON kazang_merchants
    FOR ALL TO service_role USING (true) WITH CHECK (true);
    
CREATE POLICY "Service role can manage transactions" ON kazang_transactions
    FOR ALL TO service_role USING (true) WITH CHECK (true);
    
CREATE POLICY "Service role can manage wallets" ON kazang_wallets
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Function to calculate daily summary
CREATE OR REPLACE FUNCTION calculate_kazang_daily_summary(p_business_id UUID, p_date DATE)
RETURNS UUID AS $$
DECLARE
    v_summary_id UUID;
    v_stats RECORD;
BEGIN
    -- Get transaction stats
    SELECT 
        COUNT(*) as total_txns,
        SUM(amount) as total_amount,
        SUM(commission) as total_commission,
        jsonb_object_agg(transaction_type, COUNT(*)) as by_type
    INTO v_stats
    FROM kazang_transactions
    WHERE business_id = p_business_id
    AND DATE(created_at) = p_date
    AND status = 'completed';
    
    -- Insert or update summary
    INSERT INTO kazang_daily_summary (
        business_id,
        date,
        total_transactions,
        total_amount,
        total_commission,
        by_type
    ) VALUES (
        p_business_id,
        p_date,
        COALESCE(v_stats.total_txns, 0),
        COALESCE(v_stats.total_amount, 0),
        COALESCE(v_stats.total_commission, 0),
        COALESCE(v_stats.by_type, '{}'::jsonb)
    ) ON CONFLICT (business_id, date) DO UPDATE SET
        total_transactions = EXCLUDED.total_transactions,
        total_amount = EXCLUDED.total_amount,
        total_commission = EXCLUDED.total_commission,
        by_type = EXCLUDED.by_type
    RETURNING id INTO v_summary_id;
    
    RETURN v_summary_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- supabase/migrations/106_intelligence_db.sql

-- Business intelligence warehouse
CREATE TABLE IF NOT EXISTS intelligence_warehouse (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id),
    
    -- Growth metrics
    growth_rate DECIMAL(10,2),
    revenue_trajectory TEXT,
    employee_trajectory TEXT,
    survival_probability DECIMAL(5,2),
    
    -- Industry benchmarks
    industry_percentile INTEGER,
    revenue_percentile INTEGER,
    growth_percentile INTEGER,
    compliance_percentile INTEGER,
    
    -- Predictive insights
    predicted_risk TEXT,
    funding_likelihood DECIMAL(5,2),
    churn_probability DECIMAL(5,2),
    
    -- Aggregate data (anonymized)
    aggregate_growth DECIMAL(10,2),
    aggregate_survival DECIMAL(5,2),
    aggregate_employment DECIMAL(10,2),
    
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

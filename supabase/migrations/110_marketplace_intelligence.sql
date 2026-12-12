-- supabase/migrations/110_marketplace_intelligence.sql

-- Product intelligence
CREATE TABLE IF NOT EXISTS product_intelligence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    product_id UUID NOT NULL,
    product_name TEXT NOT NULL,
    
    -- Sales patterns
    avg_daily_sales DECIMAL(10,2),
    avg_weekly_sales DECIMAL(10,2),
    avg_monthly_sales DECIMAL(10,2),
    
    -- Seasonal patterns
    seasonal_pattern JSONB DEFAULT '{}'::jsonb,
    day_pattern JSONB DEFAULT '{}'::jsonb,
    
    -- Predictions
    predicted_demand JSONB DEFAULT '{}'::jsonb,
    recommended_stock_level INTEGER,
    reorder_point INTEGER,
    
    -- Last updated
    last_calculated_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(business_id, product_id)
);

-- Predictive recommendations
CREATE TABLE IF NOT EXISTS predictive_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    recommendation_type TEXT CHECK (recommendation_type IN (
        'stock', 'pricing', 'funding', 'supplier', 'training'
    )),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    action TEXT,
    predicted_impact DECIMAL(10,2),
    confidence DECIMAL(5,2),
    metadata JSONB DEFAULT '{}'::jsonb,
    is_actioned BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

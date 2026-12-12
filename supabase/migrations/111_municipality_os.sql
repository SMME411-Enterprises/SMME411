-- supabase/migrations/111_municipality_os.sql

-- Municipality dashboard data
CREATE TABLE IF NOT EXISTS municipality_dashboards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipality_id UUID NOT NULL REFERENCES tenants(id),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Business metrics
    total_businesses INTEGER,
    active_businesses INTEGER,
    new_registrations INTEGER,
    
    -- Employment metrics
    total_jobs INTEGER,
    new_jobs INTEGER,
    
    -- Demographics
    women_owned INTEGER,
    youth_owned INTEGER,
    
    -- Compliance metrics
    tax_compliant INTEGER,
    cipc_compliant INTEGER,
    bank_verified INTEGER,
    
    -- Funding metrics
    total_funding DECIMAL(15,2),
    avg_funding DECIMAL(10,2),
    
    -- Growth metrics
    avg_trust_score INTEGER,
    avg_growth_rate DECIMAL(5,2),
    
    -- Heatmap data
    location_heatmap JSONB DEFAULT '{}'::jsonb,
    
    -- Impact score
    impact_score INTEGER,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(municipality_id, period_start, period_end)
);

-- Function to generate municipality dashboard
CREATE OR REPLACE FUNCTION generate_municipality_dashboard(
    p_municipality_id UUID,
    p_period_start DATE,
    p_period_end DATE
)
RETURNS UUID AS $$
DECLARE
    v_dashboard_id UUID;
    v_businesses RECORD;
BEGIN
    -- Get business stats for municipality
    SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN created_at >= p_period_start THEN 1 END) as new_registrations,
        SUM(employees) as total_jobs,
        COUNT(CASE WHEN women_owned = true THEN 1 END) as women_owned,
        COUNT(CASE WHEN youth_owned = true THEN 1 END) as youth_owned,
        AVG(trust_score) as avg_trust_score,
        AVG(growth_rate) as avg_growth_rate,
        SUM(funding_received) as total_funding
    INTO v_businesses
    FROM businesses b
    LEFT JOIN business_trust_scores ts ON b.id = ts.business_id
    WHERE b.tenant_id = p_municipality_id
    AND b.created_at <= p_period_end;

    -- Insert dashboard
    INSERT INTO municipality_dashboards (
        municipality_id,
        period_start,
        period_end,
        total_businesses,
        active_businesses,
        new_registrations,
        total_jobs,
        women_owned,
        youth_owned,
        avg_trust_score,
        avg_growth_rate,
        total_funding,
        location_heatmap,
        impact_score,
        created_at
    ) VALUES (
        p_municipality_id,
        p_period_start,
        p_period_end,
        v_businesses.total,
        v_businesses.active,
        v_businesses.new_registrations,
        v_businesses.total_jobs,
        v_businesses.women_owned,
        v_businesses.youth_owned,
        v_businesses.avg_trust_score,
        v_businesses.avg_growth_rate,
        v_businesses.total_funding,
        (SELECT jsonb_agg(
            jsonb_build_object(
                'lat', lat,
                'lng', lng,
                'count', count
            )
        ) FROM location_aggregates WHERE municipality_id = p_municipality_id),
        COALESCE(v_businesses.avg_trust_score / 10, 0),
        NOW()
    ) RETURNING id INTO v_dashboard_id;

    RETURN v_dashboard_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

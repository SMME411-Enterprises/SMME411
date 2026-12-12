-- Migration: 034_business_intelligence_engine.sql
-- Description: Add business intelligence engine schemas and initial event types

-- Event types master table
CREATE TABLE IF NOT EXISTS event_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'business', 'financial', 'certification', 'funding', 
        'training', 'growth', 'compliance', 'marketplace', 
        'network', 'achievement'
    )),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    weight DECIMAL(5,2) DEFAULT 1.0,
    is_active BOOLEAN DEFAULT TRUE,
    metadata_schema JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Main events table - EVERY action becomes an event
CREATE TABLE IF NOT EXISTS business_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id),
    event_type_id UUID REFERENCES event_types(id),
    
    -- Event data
    event_name TEXT NOT NULL,
    event_category TEXT NOT NULL,
    event_data JSONB DEFAULT '{}'::jsonb,
    
    -- Context
    source TEXT CHECK (source IN ('web', 'whatsapp', 'api', 'mobile', 'system', 'integration')),
    ip_address TEXT,
    user_agent TEXT,
    session_id UUID,
    
    -- Importance
    importance_score INTEGER CHECK (importance_score >= 0 AND importance_score <= 100),
    is_noteworthy BOOLEAN DEFAULT FALSE,
    
    -- Timing
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Processing
    is_processed BOOLEAN DEFAULT FALSE,
    processed_by TEXT,
    
    -- Metadata
    version INTEGER DEFAULT 1,
    metadata JSONB DEFAULT '{}'::jsonb,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Event aggregates (daily/monthly rollups)
CREATE TABLE IF NOT EXISTS event_aggregates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    aggregate_type TEXT CHECK (aggregate_type IN ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    
    -- Counts
    total_events INTEGER DEFAULT 0,
    unique_event_types INTEGER DEFAULT 0,
    
    -- Scores
    engagement_score INTEGER CHECK (engagement_score >= 0 AND engagement_score <= 100),
    growth_score INTEGER CHECK (growth_score >= 0 AND engagement_score <= 100),
    health_score INTEGER CHECK (health_score >= 0 AND engagement_score <= 100),
    momentum_score INTEGER CHECK (momentum_score >= 0 AND engagement_score <= 100),
    
    -- Summaries
    event_summary JSONB DEFAULT '{}'::jsonb,
    category_breakdown JSONB DEFAULT '{}'::jsonb,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(business_id, aggregate_type, period_start)
);

-- Business milestones
CREATE TABLE IF NOT EXISTS business_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    milestone_type TEXT NOT NULL CHECK (milestone_type IN (
        'first_event', 'first_sale', 'first_certificate', 'first_funding',
        'first_employee', 'first_supplier', 'first_training', 'first_badge',
        'growth_milestone', 'revenue_milestone', 'engagement_milestone'
    )),
    milestone_data JSONB DEFAULT '{}'::jsonb,
    achieved_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Business insights (generated from events)
CREATE TABLE IF NOT EXISTS business_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    insight_type TEXT CHECK (insight_type IN (
        'growth', 'risk', 'opportunity', 'recommendation', 'trend', 
        'achievement', 'warning', 'milestone'
    )),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    impact_score INTEGER CHECK (impact_score >= 0 AND impact_score <= 100),
    category TEXT,
    data JSONB DEFAULT '{}'::jsonb,
    is_dismissed BOOLEAN DEFAULT FALSE,
    is_acted_upon BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_business_events_business ON business_events(business_id);
CREATE INDEX IF NOT EXISTS idx_business_events_type ON business_events(event_type_id);
CREATE INDEX IF NOT EXISTS idx_business_events_category ON business_events(event_category);
CREATE INDEX IF NOT EXISTS idx_business_events_occurred ON business_events(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_business_events_business_type ON business_events(business_id, event_type_id);
CREATE INDEX IF NOT EXISTS idx_event_aggregates_business ON event_aggregates(business_id);
CREATE INDEX IF NOT EXISTS idx_event_aggregates_period ON event_aggregates(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_business_insights_business ON business_insights(business_id);
CREATE INDEX IF NOT EXISTS idx_business_milestones_business ON business_milestones(business_id);

-- Insert event types
INSERT INTO event_types (code, category, name, description, icon, weight) VALUES
-- Business Events
('business_registered', 'business', 'Business Registered', 'New business registration', 'Building', 10.0),
('business_verified', 'business', 'Business Verified', 'Business verification completed', 'CheckCircle', 15.0),
('business_profile_updated', 'business', 'Profile Updated', 'Business profile updated', 'User', 2.0),

-- Financial Events
('invoice_created', 'financial', 'Invoice Created', 'New invoice created', 'FileText', 5.0),
('invoice_paid', 'financial', 'Invoice Paid', 'Invoice payment received', 'DollarSign', 8.0),
('revenue_increased', 'financial', 'Revenue Increased', 'Revenue growth detected', 'TrendingUp', 10.0),
('expense_recorded', 'financial', 'Expense Recorded', 'Business expense recorded', 'CreditCard', 3.0),
('bank_account_connected', 'financial', 'Bank Account Connected', 'Bank account linked', 'Building2', 12.0),

-- Certification Events
('certificate_earned', 'certification', 'Certificate Earned', 'New certificate earned', 'Award', 15.0),
('certificate_renewed', 'certification', 'Certificate Renewed', 'Certificate renewed', 'RefreshCw', 8.0),
('badge_earned', 'certification', 'Badge Earned', 'New trust badge earned', 'Star', 10.0),

-- Funding Events
('funding_applied', 'funding', 'Funding Applied', 'Funding application submitted', 'TrendingUp', 12.0),
('funding_approved', 'funding', 'Funding Approved', 'Funding application approved', 'CheckCircle', 20.0),
('funding_received', 'funding', 'Funding Received', 'Funding disbursed', 'DollarSign', 25.0),

-- Training Events
('training_started', 'training', 'Training Started', 'Training course started', 'BookOpen', 3.0),
('training_completed', 'training', 'Training Completed', 'Training course completed', 'CheckCircle', 8.0),

-- Growth Events
('employee_hired', 'growth', 'Employee Hired', 'New employee hired', 'Users', 8.0),
('supplier_added', 'growth', 'Supplier Added', 'New supplier added', 'Truck', 5.0),
('stock_purchased', 'growth', 'Stock Purchased', 'Stock purchase recorded', 'ShoppingCart', 5.0),
('referral_made', 'growth', 'Referral Made', 'Business referral made', 'Share2', 4.0),
('marketplace_listing', 'growth', 'Marketplace Listing', 'Product listed on marketplace', 'Package', 6.0),
('marketplace_sale', 'growth', 'Marketplace Sale', 'Sale through marketplace', 'ShoppingBag', 10.0),

-- Compliance Events
('compliance_verified', 'compliance', 'Compliance Verified', 'Compliance verification passed', 'Shield', 12.0),
('document_uploaded', 'compliance', 'Document Uploaded', 'Document uploaded', 'File', 2.0),

-- Network Events
('connection_made', 'network', 'Connection Made', 'New business connection', 'Users', 4.0),
('testimonial_given', 'network', 'Testimonial Given', 'Testimonial provided', 'MessageSquare', 5.0)
ON CONFLICT (code) DO NOTHING;

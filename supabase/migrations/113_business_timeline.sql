-- supabase/migrations/113_business_timeline.sql

-- Business timeline events
CREATE TABLE IF NOT EXISTS business_timeline_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    event_name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    importance INTEGER DEFAULT 5,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Timeline templates
CREATE TABLE IF NOT EXISTS timeline_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT UNIQUE NOT NULL,
    event_name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    importance INTEGER DEFAULT 5,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default timeline templates
INSERT INTO timeline_templates (event_type, event_name, description, icon, importance) VALUES
('business_started', 'Business Started', 'Your business journey began', '🚀', 10),
('first_employee', 'First Employee Hired', 'You hired your first team member', '👤', 8),
('cipc_registered', 'CIPC Registered', 'Your business is officially registered', '📋', 9),
('sars_compliant', 'SARS Compliant', 'You are tax compliant', '📊', 9),
('bank_verified', 'Bank Verified', 'Your bank account is verified', '🏦', 8),
('trust_score_500', 'Trust Score 500+', 'You reached Bronze level', '🥉', 7),
('funding_received', 'Funding Received', 'You secured funding', '💰', 10),
('business_passport', 'Business Passport', 'Your business passport is issued', '📕', 9),
('investor_ready', 'Investor Ready', 'Your business is investment ready', '📈', 10),
('first_supplier', 'First Supplier Added', 'Your supply chain started', '📦', 7),
('first_customer', 'First Customer', 'You made your first sale', '🤝', 10),
('certificate_gold', 'Gold Certificate', 'You achieved Gold status', '🥇', 9),
('training_completed', 'Training Completed', 'You completed training', '🎓', 7),
('milestone_revenue', 'Revenue Milestone', 'You reached a revenue milestone', '💹', 8)
ON CONFLICT (event_type) DO UPDATE SET 
    event_name = EXCLUDED.event_name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    importance = EXCLUDED.importance;

-- supabase/migrations/105_complete_platform.sql

-- 1. Workflow Engine
CREATE TABLE IF NOT EXISTS workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    steps JSONB NOT NULL,
    triggers JSONB NOT NULL,
    conditions JSONB NOT NULL,
    actions JSONB NOT NULL,
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_step_status (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    instance_id TEXT,
    step_id TEXT NOT NULL,
    step_index INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'skipped')),
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Rules Engine

CREATE TABLE IF NOT EXISTS rule_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id TEXT,
    business_id UUID REFERENCES businesses(id),
    triggered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    conditions_met JSONB,
    actions_executed JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Partner API Platform
CREATE TABLE IF NOT EXISTS partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('bank', 'municipality', 'funder', 'insurer', 'supplier', 'developer', 'enterprise')),
    api_key TEXT UNIQUE NOT NULL,
    webhook_url TEXT,
    permissions JSONB DEFAULT '[]'::jsonb,
    rate_limit INTEGER DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    last_used TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS api_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID REFERENCES partners(id),
    endpoint TEXT NOT NULL,
    method TEXT NOT NULL,
    data JSONB DEFAULT '{}'::jsonb,
    response JSONB,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE
);

-- 4. Automation Engine
CREATE TABLE IF NOT EXISTS automations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    type TEXT CHECK (type IN ('certificate', 'badge', 'report', 'reminder', 'renewal', 'compliance', 'funding')),
    trigger JSONB NOT NULL,
    action JSONB NOT NULL,
    schedule JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    last_run TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS automation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    automation_id UUID REFERENCES automations(id),
    business_id UUID REFERENCES businesses(id),
    status TEXT CHECK (status IN ('success', 'failed', 'pending', 'skipped')),
    result JSONB,
    error TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. AI Copilot
CREATE TABLE IF NOT EXISTS copilot_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id),
    query TEXT NOT NULL,
    response TEXT,
    intent TEXT,
    confidence DECIMAL(3,2),
    actions_taken JSONB,
    feedback TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. National Intelligence Platform
CREATE TABLE IF NOT EXISTS intelligence_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type TEXT CHECK (report_type IN ('daily', 'weekly', 'monthly', 'quarterly', 'annual')),
    report_data JSONB NOT NULL,
    insights JSONB DEFAULT '{}'::jsonb,
    predictions JSONB DEFAULT '{}'::jsonb,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_partners_api_key ON partners(api_key);
CREATE INDEX IF NOT EXISTS idx_api_requests_partner ON api_requests(partner_id);
CREATE INDEX IF NOT EXISTS idx_automations_active ON automations(is_active);
CREATE INDEX IF NOT EXISTS idx_copilot_interactions_business ON copilot_interactions(business_id);

-- RLS Policies
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE copilot_interactions ENABLE ROW LEVEL SECURITY;

-- Service role can manage all
CREATE POLICY "Service role can manage workflows" ON workflows FOR ALL TO service_role USING (true);
CREATE POLICY "Service role can manage partners" ON partners FOR ALL TO service_role USING (true);
CREATE POLICY "Service role can manage automations" ON automations FOR ALL TO service_role USING (true);

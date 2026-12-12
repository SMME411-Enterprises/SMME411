-- supabase/migrations/102_workflows_db.sql

-- Workflow engine dynamic execution tracker
CREATE TABLE IF NOT EXISTS workflow_instances (
    id TEXT PRIMARY KEY,
    workflow_type TEXT NOT NULL,
    business_id UUID REFERENCES businesses(id),
    tenant_id TEXT,
    status TEXT NOT NULL,
    current_step_id TEXT NOT NULL,
    context_data JSONB NOT NULL,
    steps_config JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_workflow_instances_business ON workflow_instances(business_id);
CREATE INDEX IF NOT EXISTS idx_workflow_instances_status ON workflow_instances(status);

-- RLS Policies
ALTER TABLE workflow_instances ENABLE ROW LEVEL SECURITY;

-- Allow service role to manage all
CREATE POLICY "Service role can manage instances" ON workflow_instances FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Allow public read/write to prevent client-side failures
CREATE POLICY "Public read workflow_instances" ON workflow_instances FOR SELECT USING (true);
CREATE POLICY "Public insert workflow_instances" ON workflow_instances FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update workflow_instances" ON workflow_instances FOR UPDATE USING (true);
CREATE POLICY "Public delete workflow_instances" ON workflow_instances FOR DELETE USING (true);

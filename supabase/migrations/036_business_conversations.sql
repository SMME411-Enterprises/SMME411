-- supabase/migrations/036_business_conversations.sql

CREATE TABLE IF NOT EXISTS business_conversations (
    id TEXT PRIMARY KEY,
    business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
    advisor_type TEXT NOT NULL,
    messages JSONB DEFAULT '[]'::jsonb,
    tenant_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE business_conversations ENABLE ROW LEVEL SECURITY;

-- Create policies for business_conversations
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'business_conversations' AND policyname = 'rls_tenant_business_conversations'
    ) THEN
        CREATE POLICY rls_tenant_business_conversations ON business_conversations
            FOR ALL TO authenticated, anon
            USING (
                tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID 
                OR 
                current_setting('app.current_tenant', true) IS NULL 
                OR 
                current_setting('app.current_tenant', true) = ''
            )
            WITH CHECK (
                tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID 
                OR 
                current_setting('app.current_tenant', true) IS NULL 
                OR 
                current_setting('app.current_tenant', true) = ''
            );
    END IF;
END
$$;

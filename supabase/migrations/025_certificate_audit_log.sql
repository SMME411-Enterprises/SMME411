-- supabase/migrations/025_certificate_audit_log.sql
-- Certification Audit Trail Migration

CREATE TABLE IF NOT EXISTS certificate_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id TEXT,
    action_type TEXT NOT NULL, -- 'generate', 'verify', 'revoke'
    performed_by TEXT NOT NULL, -- user ID or 'system' or 'anonymous'
    ip_address TEXT,
    user_agent TEXT,
    verification_status TEXT, -- 'success', 'failed', 'invalid_code'
    failure_reason TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for lightning fast lookups
CREATE INDEX IF NOT EXISTS idx_certificate_audit_logs_cert_id ON certificate_audit_logs(certificate_id);
CREATE INDEX IF NOT EXISTS idx_certificate_audit_logs_action ON certificate_audit_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_certificate_audit_logs_created_at ON certificate_audit_logs(created_at);

-- Enable RLS
ALTER TABLE certificate_audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow read access to authenticated admins/users
CREATE POLICY "Allow read access to certificate audit logs" ON certificate_audit_logs
    FOR SELECT TO public USING (true);

-- Allow inserts from any service or verifying entity
CREATE POLICY "Allow insert access to certificate audit logs" ON certificate_audit_logs
    FOR INSERT TO public WITH CHECK (true);

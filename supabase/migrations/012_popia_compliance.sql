-- supabase/migrations/012_popia_compliance.sql

-- South Africa POPIA (Protection of Personal Information Act) Compliance Tables
CREATE TABLE IF NOT EXISTS public.popia_consent (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
    consent_type VARCHAR(100) NOT NULL, -- e.g. 'marketing', 'ledger_sharing', 'biometrics'
    consent_given BOOLEAN DEFAULT TRUE,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.popia_audit_trail (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID,
    actor_id UUID,
    action VARCHAR(100) NOT NULL, -- e.g. 'consent_revoked', 'record_exported', 'data_redacted'
    impacted_tables TEXT[],
    created_at TIMESTAMP DEFAULT NOW()
);

-- Enable Row Level Security (RLS) on POPIA Tables
ALTER TABLE public.popia_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.popia_audit_trail ENABLE ROW LEVEL SECURITY;

-- Add Tenant Isolation Columns to POPIA tables if multi-tenant context requires it
ALTER TABLE public.popia_consent ADD COLUMN IF NOT EXISTS tenant_id UUID;
ALTER TABLE public.popia_audit_trail ADD COLUMN IF NOT EXISTS tenant_id UUID;

-- Policies
DROP POLICY IF EXISTS rls_tenant_popia_consent ON public.popia_consent;
CREATE POLICY rls_tenant_popia_consent ON public.popia_consent
    FOR ALL TO authenticated, anon
    USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_popia_audit_trail ON public.popia_audit_trail;
CREATE POLICY rls_tenant_popia_audit_trail ON public.popia_audit_trail
    FOR ALL TO authenticated, anon
    USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

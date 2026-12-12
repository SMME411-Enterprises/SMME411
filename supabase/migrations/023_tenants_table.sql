-- supabase/migrations/023_tenants_table.sql

CREATE TABLE IF NOT EXISTS public.tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    region VARCHAR(100) NOT NULL,
    tier VARCHAR(20) NOT NULL DEFAULT 'INFORMAL' CHECK (tier IN ('INFORMAL', 'GROWING_SMME', 'ENTERPRISE')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    deleted_at TIMESTAMPTZ
);

ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view tenants they belong to" ON public.tenants;
CREATE POLICY "Users can view tenants they belong to"
ON public.tenants
FOR SELECT
USING (
    id = ((auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid)
    OR auth.role() = 'service_role'
);

DROP POLICY IF EXISTS "System can manage tenants" ON public.tenants;
CREATE POLICY "System can manage tenants"
ON public.tenants
FOR ALL
USING (auth.role() = 'service_role');

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tenants_status ON public.tenants(status);
CREATE INDEX IF NOT EXISTS idx_tenants_region ON public.tenants(region);

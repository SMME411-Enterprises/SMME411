-- supabase/migrations/017_multi_tenant.sql
-- Enforce Multi-Tenant SaaS Architecture on Township Trader OS (SMME411)

-- 1. Create tenants workspace directory
CREATE TABLE IF NOT EXISTS public.tenants (
    id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
    name text NOT NULL,
    subdomain text UNIQUE,
    plan_tier text DEFAULT 'growth' CHECK (plan_tier IN ('starter', 'growth', 'enterprise')),
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed a default tenant workspace
INSERT INTO public.tenants (id, name, subdomain, plan_tier)
VALUES ('default-tenant-uuid', 'SMME411 Consolidated Workspace', 'app', 'enterprise')
ON CONFLICT (subdomain) DO NOTHING;

-- 2. Add tenant isolation references to core tables
ALTER TABLE public.merchants 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) DEFAULT 'default-tenant-uuid';

-- 3. Setup index on tenant keys for scaling query resolution
CREATE INDEX IF NOT EXISTS idx_merchants_tenant ON public.merchants(tenant_id);

-- 4. Secure row level tenancy access functions or policies
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;

-- Dynamic Tenant filtering policies (simulated via headers/parameters or standard claims)
DROP POLICY IF EXISTS "Enforce tenant-level merchant isolation" ON public.merchants;
CREATE POLICY "Enforce tenant-level merchant isolation"
    ON public.merchants
    FOR ALL
    USING (
        tenant_id = COALESCE(
            NULLIF(current_setting('request.jwt.claims', true)::json->>'tenant_id', '')::uuid,
            'default-tenant-uuid'::uuid
        )
    )
    WITH CHECK (
        tenant_id = COALESCE(
            NULLIF(current_setting('request.jwt.claims', true)::json->>'tenant_id', '')::uuid,
            'default-tenant-uuid'::uuid
        )
    );

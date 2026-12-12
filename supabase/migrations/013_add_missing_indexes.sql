-- supabase/migrations/013_add_missing_indexes.sql

-- Performance and Query Optimization Indexes
CREATE INDEX IF NOT EXISTS idx_popia_consent_business ON public.popia_consent(business_id);
CREATE INDEX IF NOT EXISTS idx_popia_consent_tenant ON public.popia_consent(tenant_id);
CREATE INDEX IF NOT EXISTS idx_popia_audit_trail_business ON public.popia_audit_trail(business_id);
CREATE INDEX IF NOT EXISTS idx_popia_audit_trail_tenant ON public.popia_audit_trail(tenant_id);

-- idx_merchants_tenant, idx_bulk_buying_pools_tenant, and
-- idx_investment_signatures_tenant are dropped: merchants, bulk_buying_pools,
-- and investment_signatures are never created by any migration anywhere in
-- this schema (and nothing in the live app queries them either), so
-- `CREATE INDEX ... ON <table>` on any of them fails outright regardless of
-- IF NOT EXISTS (that clause guards the index name, not the table's
-- existence). idx_whatsapp_sessions_tenant is dropped too: whatsapp_sessions
-- isn't created until 018_whatsapp_sessions.sql (after this file), and that
-- table has no tenant_id column to index even once it exists.
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales(created_at);

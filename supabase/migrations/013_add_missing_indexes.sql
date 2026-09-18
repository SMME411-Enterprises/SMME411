-- supabase/migrations/013_add_missing_indexes.sql

-- Performance and Query Optimization Indexes
CREATE INDEX IF NOT EXISTS idx_popia_consent_business ON public.popia_consent(business_id);
CREATE INDEX IF NOT EXISTS idx_popia_consent_tenant ON public.popia_consent(tenant_id);
CREATE INDEX IF NOT EXISTS idx_popia_audit_trail_business ON public.popia_audit_trail(business_id);
CREATE INDEX IF NOT EXISTS idx_popia_audit_trail_tenant ON public.popia_audit_trail(tenant_id);

CREATE INDEX IF NOT EXISTS idx_merchants_tenant ON public.merchants(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales(created_at);
CREATE INDEX IF NOT EXISTS idx_bulk_buying_pools_tenant ON public.bulk_buying_pools(tenant_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_sessions_tenant ON public.whatsapp_sessions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_investment_signatures_tenant ON public.investment_signatures(tenant_id);

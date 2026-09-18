-- supabase/migrations/010_enforce_rls.sql

-- Enable RLS on core tables
ALTER TABLE IF EXISTS public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.funding_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.compliance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.bulk_buying_pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.investment_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.whatsapp_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.certification_requirements ENABLE ROW LEVEL SECURITY;

-- Ensure tenant isolation policies exist
DROP POLICY IF EXISTS rls_tenant_businesses ON public.businesses;
CREATE POLICY rls_tenant_businesses ON public.businesses
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_users ON public.users;
CREATE POLICY rls_tenant_users ON public.users
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_sales ON public.sales;
CREATE POLICY rls_tenant_sales ON public.sales
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_inventory ON public.inventory;
CREATE POLICY rls_tenant_inventory ON public.inventory
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_funding_applications ON public.funding_applications;
CREATE POLICY rls_tenant_funding_applications ON public.funding_applications
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_compliance_records ON public.compliance_records;
CREATE POLICY rls_tenant_compliance_records ON public.compliance_records
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_notifications ON public.notifications;
CREATE POLICY rls_tenant_notifications ON public.notifications
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

DROP POLICY IF EXISTS rls_tenant_audit_logs ON public.audit_logs;
CREATE POLICY rls_tenant_audit_logs ON public.audit_logs
  FOR ALL TO authenticated, anon
  USING (tenant_id = NULLIF(current_setting('app.current_tenant', true), '')::UUID);

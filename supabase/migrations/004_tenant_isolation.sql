-- supabase/migrations/004_tenant_isolation.sql

-- Add tenant_id to ALL tables
ALTER TABLE businesses ADD COLUMN tenant_id UUID DEFAULT gen_random_uuid();
ALTER TABLE users ADD COLUMN tenant_id UUID;
ALTER TABLE sales ADD COLUMN tenant_id UUID;
ALTER TABLE inventory ADD COLUMN tenant_id UUID;
ALTER TABLE funding_applications ADD COLUMN tenant_id UUID;
ALTER TABLE compliance_records ADD COLUMN tenant_id UUID;
ALTER TABLE notifications ADD COLUMN tenant_id UUID;
ALTER TABLE audit_logs ADD COLUMN tenant_id UUID;

-- Create index for performance
CREATE INDEX idx_businesses_tenant ON businesses(tenant_id);
CREATE INDEX idx_sales_tenant ON sales(tenant_id);
CREATE INDEX idx_inventory_tenant ON inventory(tenant_id);

-- Enable Row Level Security on ALL tables
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for each table
CREATE POLICY tenant_isolation_businesses ON businesses
  USING (tenant_id = current_setting('app.current_tenant')::UUID);

CREATE POLICY tenant_isolation_sales ON sales
  USING (tenant_id = current_setting('app.current_tenant')::UUID);

CREATE POLICY tenant_isolation_inventory ON inventory
  USING (tenant_id = current_setting('app.current_tenant')::UUID);

-- Set tenant context at login
CREATE OR REPLACE FUNCTION set_tenant_context(tenant_id UUID)
RETURNS VOID AS $$
BEGIN
  PERFORM set_config('app.current_tenant', tenant_id::TEXT, false);
END;
$$ LANGUAGE plpgsql;

-- supabase/migrations/004_tenant_isolation.sql
--
-- sales, compliance_records, notifications, and audit_logs were referenced
-- here (and by 010_enforce_rls.sql right after) without ever being created
-- by any migration -- on a genuinely fresh database this failed outright
-- at the first ALTER TABLE below with "relation does not exist" (the same
-- class of bug 406_ledger_entries.sql already fixed once for a different
-- table). Creating minimal real versions so this migration -- and every
-- migration after it -- can actually apply; `inventory` and
-- `funding_applications` had the same problem but no live code ever
-- reads/writes them yet (funding_applications gets its real, comprehensive
-- schema later in 408_funding_real_tables_and_disbursement.sql), so those
-- two are dropped from this file instead of stubbed out.
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compliance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  compliance_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  type TEXT,
  message TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  action TEXT,
  actor TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add tenant_id to ALL tables
ALTER TABLE businesses ADD COLUMN tenant_id UUID DEFAULT gen_random_uuid();
ALTER TABLE users ADD COLUMN tenant_id UUID;
ALTER TABLE sales ADD COLUMN tenant_id UUID;
ALTER TABLE compliance_records ADD COLUMN tenant_id UUID;
ALTER TABLE notifications ADD COLUMN tenant_id UUID;
ALTER TABLE audit_logs ADD COLUMN tenant_id UUID;

-- Create index for performance
CREATE INDEX idx_businesses_tenant ON businesses(tenant_id);
CREATE INDEX idx_sales_tenant ON sales(tenant_id);

-- Enable Row Level Security on ALL tables
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for each table
CREATE POLICY tenant_isolation_businesses ON businesses
  USING (tenant_id = current_setting('app.current_tenant')::UUID);

CREATE POLICY tenant_isolation_sales ON sales
  USING (tenant_id = current_setting('app.current_tenant')::UUID);

-- Set tenant context at login
CREATE OR REPLACE FUNCTION set_tenant_context(tenant_id UUID)
RETURNS VOID AS $$
BEGIN
  PERFORM set_config('app.current_tenant', tenant_id::TEXT, false);
END;
$$ LANGUAGE plpgsql;

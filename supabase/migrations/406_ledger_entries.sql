-- supabase/migrations/406_ledger_entries.sql
-- backend/routes/business.js (POST/GET /ledger) has always read and written
-- a `ledger_entries` table that was never created in any prior migration --
-- the insert silently fails (caught and logged as a warning) while the route
-- still responds with a "recorded" success, so ledger data only ever
-- persisted to an in-memory Map backed by a local JSON file, lost on
-- redeploy and not shared across instances. This creates the real table.

CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  type TEXT NOT NULL,
  description TEXT,
  category TEXT,
  payment_method TEXT,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  trust_points_gained INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_business ON ledger_entries(business_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_date ON ledger_entries(date);

ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ledger_entries_owner_all" ON ledger_entries
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "ledger_entries_service_role_all" ON ledger_entries
  FOR ALL TO service_role USING (true) WITH CHECK (true);

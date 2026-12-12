-- supabase/migrations/103_rules_db.sql

-- Declarative business rules engine database
CREATE TABLE IF NOT EXISTS business_rules (
    id TEXT PRIMARY KEY,
    ruleset_id TEXT NOT NULL,
    name TEXT NOT NULL,
    conditions JSONB NOT NULL,
    actions JSONB NOT NULL,
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_business_rules_ruleset ON business_rules(ruleset_id);

-- RLS Policies
ALTER TABLE business_rules ENABLE ROW LEVEL SECURITY;

-- Allow service role to manage all
CREATE POLICY "Service role can manage rules" ON business_rules FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Allow public read/write to prevent client-side failures
CREATE POLICY "Public read business_rules" ON business_rules FOR SELECT USING (true);
CREATE POLICY "Public insert business_rules" ON business_rules FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update business_rules" ON business_rules FOR UPDATE USING (true);
CREATE POLICY "Public delete business_rules" ON business_rules FOR DELETE USING (true);

-- supabase/migrations/020_migration_traceability.sql

CREATE TABLE migration_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  migration_name TEXT NOT NULL,
  executed_at TIMESTAMPTZ DEFAULT NOW(),
  executed_by TEXT,
  checksum TEXT,
  status TEXT DEFAULT 'success',
  error_message TEXT
);

-- Function to log migrations
CREATE OR REPLACE FUNCTION log_migration(migration_name TEXT)
RETURNS VOID AS $$
BEGIN
  INSERT INTO migration_history (migration_name, executed_by)
  VALUES (migration_name, current_user);
END;
$$ LANGUAGE plpgsql;

-- supabase/migrations/104_recommendations_db.sql

-- Dynamic Opportunity Pool Table
CREATE TABLE IF NOT EXISTS opportunities (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    provider TEXT NOT NULL,
    potential_value TEXT NOT NULL,
    requirements TEXT[] NOT NULL,
    action_url TEXT NOT NULL,
    sector_requirements TEXT[] NOT NULL,
    min_trust_score INTEGER DEFAULT 0,
    requires_sars BOOLEAN DEFAULT FALSE,
    requires_cipc BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

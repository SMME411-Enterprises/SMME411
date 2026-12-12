-- supabase/migrations/304_gemini_file_search.sql

-- Track indexed files
CREATE TABLE IF NOT EXISTS gemini_indexed_files (
    id TEXT PRIMARY KEY,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    content TEXT,
    business_id UUID REFERENCES businesses(id),
    metadata JSONB DEFAULT '{}'::jsonb,
    token_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Track searches
CREATE TABLE IF NOT EXISTS gemini_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id),
    query TEXT NOT NULL,
    file_types TEXT[],
    result_count INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Track QA interactions
CREATE TABLE IF NOT EXISTS gemini_qa (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID REFERENCES businesses(id),
    question TEXT NOT NULL,
    answer TEXT,
    sources JSONB DEFAULT '[]'::jsonb,
    confidence DECIMAL(3,2),
    helpful BOOLEAN,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_gemini_files_type ON gemini_indexed_files(file_type);
CREATE INDEX IF NOT EXISTS idx_gemini_files_business ON gemini_indexed_files(business_id);
CREATE INDEX IF NOT EXISTS idx_gemini_searches_business ON gemini_searches(business_id);
CREATE INDEX IF NOT EXISTS idx_gemini_qa_business ON gemini_qa(business_id);

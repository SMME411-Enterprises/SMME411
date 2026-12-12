-- supabase/migrations/300_awards_system.sql

-- Award categories
CREATE TABLE IF NOT EXISTS award_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    criteria JSONB DEFAULT '{}'::jsonb,
    frequency TEXT CHECK (frequency IN ('monthly', 'quarterly', 'annual')),
    prize JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Award nominations
CREATE TABLE IF NOT EXISTS award_nominations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    category_id UUID NOT NULL,
    nomination_type TEXT CHECK (nomination_type IN ('auto', 'self', 'third_party')),
    reason TEXT,
    nominator_id UUID,
    nomination_data JSONB DEFAULT '{}'::jsonb,
    score DECIMAL(5,2),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'shortlisted', 'winner', 'runner_up', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID
);

-- Award winners
CREATE TABLE IF NOT EXISTS award_winners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL,
    category_id UUID NOT NULL,
    position TEXT CHECK (position IN ('winner', 'runner_up')),
    score DECIMAL(5,2),
    prize JSONB DEFAULT '{}'::jsonb,
    awarded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    announced_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Prize deliveries
CREATE TABLE IF NOT EXISTS prize_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    winner_id UUID NOT NULL,
    type TEXT CHECK (type IN ('cash', 'membership', 'coaching', 'marketing', 'pr', 'other')),
    amount DECIMAL(10,2),
    description TEXT,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'processing', 'delivered', 'completed')),
    scheduled_date TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Award sponsors
CREATE TABLE IF NOT EXISTS award_sponsors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    logo_url TEXT,
    website_url TEXT,
    contribution_amount DECIMAL(10,2),
    contribution_type TEXT CHECK (contribution_type IN ('cash', 'service', 'product', 'in_kind')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Award year tracking
CREATE TABLE IF NOT EXISTS award_years (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    year INTEGER NOT NULL,
    status TEXT DEFAULT 'planning' CHECK (status IN ('planning', 'nomination', 'judging', 'announcing', 'completed')),
    nomination_start DATE NOT NULL,
    nomination_end DATE NOT NULL,
    judging_start DATE,
    judging_end DATE,
    announcement_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_award_nominations_business ON award_nominations(business_id);
CREATE INDEX IF NOT EXISTS idx_award_nominations_category ON award_nominations(category_id);
CREATE INDEX IF NOT EXISTS idx_award_nominations_status ON award_nominations(status);
CREATE INDEX IF NOT EXISTS idx_award_winners_business ON award_winners(business_id);
CREATE INDEX IF NOT EXISTS idx_award_winners_category ON award_winners(category_id);

-- RLS
ALTER TABLE award_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_nominations ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_winners ENABLE ROW LEVEL SECURITY;
ALTER TABLE prize_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE award_years ENABLE ROW LEVEL SECURITY;

-- Public can view categories and winners
CREATE POLICY "Public can view categories" ON award_categories
    FOR SELECT TO public USING (is_active = TRUE);

CREATE POLICY "Public can view winners" ON award_winners
    FOR SELECT TO public USING (true);

-- Service role can manage all
CREATE POLICY "Service role can manage awards" ON award_categories
    FOR ALL TO service_role USING (true) WITH CHECK (true);

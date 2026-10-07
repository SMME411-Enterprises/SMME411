-- supabase/migrations/028_business_directory.sql

-- Business directory listings
CREATE TABLE IF NOT EXISTS business_directory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    tenant_id UUID REFERENCES tenants(id),
    
    -- Public listing details
    listing_title TEXT NOT NULL,
    listing_description TEXT,
    tagline TEXT,
    cover_image_url TEXT,
    logo_url TEXT,
    
    -- Contact information (public)
    public_email TEXT,
    public_phone TEXT,
    website_url TEXT,
    social_links JSONB DEFAULT '{}'::jsonb,
    
    -- Business details
    industry TEXT,
    sub_industry TEXT,
    business_type TEXT,
    year_established INTEGER,
    employee_count INTEGER,
    
    -- Location
    address TEXT,
    city TEXT,
    province TEXT,
    postal_code TEXT,
    coordinates JSONB, -- {lat: number, lng: number}
    
    -- Trust indicators
    trust_score INTEGER,
    trust_level TEXT,
    verification_status TEXT DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')),
    
    -- Listing settings
    is_published BOOLEAN DEFAULT FALSE,
    is_featured BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    visibility TEXT DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC', 'REGISTERED_ONLY', 'PRIVATE')),
    
    -- Analytics
    view_count INTEGER DEFAULT 0,
    search_impressions INTEGER DEFAULT 0,
    click_through_count INTEGER DEFAULT 0,
    lead_count INTEGER DEFAULT 0,
    
    -- Metadata
    categories TEXT[] DEFAULT '{}',
    tags TEXT[] DEFAULT '{}',
    services TEXT[] DEFAULT '{}',
    operating_hours JSONB DEFAULT '{}'::jsonb,
    
    -- Audit
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    published_at TIMESTAMP WITH TIME ZONE,
    
    -- Unique constraint
    UNIQUE(business_id)
);

-- Directory categories
CREATE TABLE IF NOT EXISTS directory_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    icon TEXT,
    parent_id UUID REFERENCES directory_categories(id),
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Directory search logs
CREATE TABLE IF NOT EXISTS directory_search_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    query TEXT,
    filters JSONB DEFAULT '{}'::jsonb,
    result_count INTEGER,
    search_ip TEXT,
    search_user_agent TEXT,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories
INSERT INTO directory_categories (name, slug, description, icon, display_order) VALUES
('Retail', 'retail', 'Retail stores, shops, and consumer goods', '🛍️', 1),
('Food & Beverage', 'food-beverage', 'Restaurants, cafes, food production', '🍽️', 2),
('Technology', 'technology', 'Tech companies, software, IT services', '💻', 3),
('Manufacturing', 'manufacturing', 'Manufacturing and production', '🏭', 4),
('Agriculture', 'agriculture', 'Farming, agribusiness, food production', '🌾', 5),
('Construction', 'construction', 'Building, construction, materials', '🏗️', 6),
('Transport', 'transport', 'Logistics, delivery, transport services', '🚚', 7),
('Healthcare', 'healthcare', 'Medical, wellness, healthcare services', '🏥', 8),
('Education', 'education', 'Schools, training, education services', '📚', 9),
('Financial Services', 'financial-services', 'Banking, insurance, financial services', '💰', 10),
('Professional Services', 'professional-services', 'Legal, consulting, business services', '⚖️', 11),
('Tourism', 'tourism', 'Travel, accommodation, tourism services', '✈️', 12),
('Creative', 'creative', 'Design, media, creative services', '🎨', 13),
('Fashion', 'fashion', 'Clothing, accessories, fashion', '👗', 14),
('Automotive', 'automotive', 'Vehicles, repairs, automotive services', '🚗', 15);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_directory_business_id ON business_directory(business_id);
CREATE INDEX IF NOT EXISTS idx_directory_tenant_id ON business_directory(tenant_id);
CREATE INDEX IF NOT EXISTS idx_directory_trust_score ON business_directory(trust_score DESC);
CREATE INDEX IF NOT EXISTS idx_directory_is_published ON business_directory(is_published);
CREATE INDEX IF NOT EXISTS idx_directory_is_featured ON business_directory(is_featured);
CREATE INDEX IF NOT EXISTS idx_directory_city ON business_directory(city);
CREATE INDEX IF NOT EXISTS idx_directory_province ON business_directory(province);
CREATE INDEX IF NOT EXISTS idx_directory_categories ON business_directory USING GIN(categories);
CREATE INDEX IF NOT EXISTS idx_directory_tags ON business_directory USING GIN(tags);

-- RLS Policies
ALTER TABLE business_directory ENABLE ROW LEVEL SECURITY;
ALTER TABLE directory_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published listings"
    ON business_directory
    FOR SELECT
    TO public
    USING (is_published = TRUE AND visibility = 'PUBLIC');

CREATE POLICY "Authenticated can view registered listings"
    ON business_directory
    FOR SELECT
    TO authenticated
    USING (is_published = TRUE AND visibility IN ('PUBLIC', 'REGISTERED_ONLY'));

CREATE POLICY "Business owners can manage their listing"
    ON business_directory
    FOR ALL
    TO authenticated
    USING (business_id = auth.uid())
    WITH CHECK (business_id = auth.uid());

-- `::` binds tighter than `->>`, so the unparenthesized
-- `auth.jwt()->>'tenant_id'::uuid` actually parsed as
-- `auth.jwt() ->> ('tenant_id'::uuid)` -- casting the literal string
-- "tenant_id" itself to uuid, which always fails outright (invalid UUID
-- syntax) rather than casting the extracted JWT claim.
CREATE POLICY "Tenant admins can manage tenant listings"
    ON business_directory
    FOR ALL
    TO authenticated
    USING (tenant_id = (auth.jwt()->>'tenant_id')::uuid)
    WITH CHECK (tenant_id = (auth.jwt()->>'tenant_id')::uuid);

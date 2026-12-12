-- supabase/migrations/112_supplier_network.sql

-- Supplier network
CREATE TABLE IF NOT EXISTS supplier_network (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES businesses(id),
    product_category TEXT NOT NULL,
    product_name TEXT NOT NULL,
    unit_price DECIMAL(10,2),
    min_order_quantity INTEGER,
    delivery_time_days INTEGER,
    delivery_radius_km INTEGER,
    rating DECIMAL(3,2),
    reliability_score INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Supplier bids
CREATE TABLE IF NOT EXISTS supplier_bids (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_network_id UUID NOT NULL REFERENCES supplier_network(id),
    business_id UUID NOT NULL REFERENCES businesses(id),
    requested_quantity INTEGER NOT NULL,
    offered_price DECIMAL(10,2) NOT NULL,
    delivery_date TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Supplier promotions
CREATE TABLE IF NOT EXISTS supplier_promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    supplier_id UUID NOT NULL REFERENCES businesses(id),
    title TEXT NOT NULL,
    description TEXT,
    discount_percentage DECIMAL(5,2),
    target_business_count INTEGER,
    target_location TEXT,
    min_order_quantity INTEGER,
    starts_at TIMESTAMP WITH TIME ZONE,
    ends_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

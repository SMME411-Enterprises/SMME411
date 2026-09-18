-- supabase/migrations/114_national_verification.sql

-- Verification dimensions
CREATE TABLE IF NOT EXISTS verification_dimensions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    category TEXT CHECK (category IN (
        'identity', 'business', 'financial', 'location', 'reputation',
        'compliance', 'operational', 'social', 'professional'
    )),
    weight INTEGER DEFAULT 10,
    max_score INTEGER DEFAULT 100,
    verification_method TEXT CHECK (verification_method IN (
        'document', 'api', 'manual', 'peer', 'system'
    )),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Verification instances
CREATE TABLE IF NOT EXISTS verification_instances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    dimension_id UUID NOT NULL REFERENCES verification_dimensions(id),
    verification_data JSONB DEFAULT '{}'::jsonb,
    score INTEGER CHECK (score >= 0 AND score <= 100),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected', 'expired')),
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by UUID REFERENCES auth.users(id),
    expires_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(business_id, dimension_id)
);

-- Insert verification dimensions
INSERT INTO verification_dimensions (name, code, description, category, weight, verification_method) VALUES
('Identity Verification', 'identity', 'Government ID or passport verified', 'identity', 15, 'document'),
('Phone Verification', 'phone', 'Phone number verified via OTP', 'identity', 5, 'api'),
('Email Verification', 'email', 'Email address verified', 'identity', 5, 'api'),
('CIPC Verification', 'cipc', 'CIPC registration verified', 'business', 15, 'api'),
('SARS Compliance', 'sars', 'SARS tax compliance verified', 'compliance', 15, 'api'),
('Bank Verification', 'bank', 'Bank account verified', 'financial', 15, 'document'),
('Address Verification', 'address', 'Business address verified', 'location', 10, 'document'),
('Store Photos', 'store_photos', 'Physical store photos verified', 'operational', 10, 'manual'),
('Trading History', 'trading_history', 'Trading history verified', 'operational', 10, 'system'),
('Social Presence', 'social_presence', 'Social media presence verified', 'social', 5, 'manual'),
('Invoice Verification', 'invoices', 'Business invoice verification', 'operational', 10, 'document'),
('Customer Verification', 'customers', 'Customer base verified', 'reputation', 10, 'peer'),
('Supplier Verification', 'suppliers', 'Supplier relationships verified', 'reputation', 10, 'peer'),
('Training Verification', 'training', 'Business training completed', 'professional', 5, 'system'),
('Insurance Verification', 'insurance', 'Business insurance verified', 'financial', 10, 'document')
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    weight = EXCLUDED.weight,
    verification_method = EXCLUDED.verification_method;

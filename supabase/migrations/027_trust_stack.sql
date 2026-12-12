-- supabase/migrations/027_trust_stack.sql
-- Trust Stack Implementation

-- 1. Trust Stack Categories
CREATE TABLE IF NOT EXISTS public.trust_stack_categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    display_order INT DEFAULT 0
);

-- 2. Trust Stack Elements
CREATE TABLE IF NOT EXISTS public.trust_stack_elements (
    id VARCHAR(50) PRIMARY KEY,
    category_id VARCHAR(50) NOT NULL REFERENCES public.trust_stack_categories(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    points_weight INT NOT NULL DEFAULT 5,
    verification_type VARCHAR(50) NOT NULL CHECK (verification_type IN ('automated', 'manual', 'third_party')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Business Trust Stack (Linked verifications)
CREATE TABLE IF NOT EXISTS public.business_trust_stack (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    element_id VARCHAR(50) NOT NULL REFERENCES public.trust_stack_elements(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('verified', 'pending', 'expired', 'failed')),
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by VARCHAR(100), -- user ID or system service
    verification_proof JSONB DEFAULT '{}'::jsonb,
    expiration_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_business_element UNIQUE (business_id, element_id)
);

-- Indexes for speedy execution
CREATE INDEX IF NOT EXISTS idx_bts_business ON public.business_trust_stack(business_id);
CREATE INDEX IF NOT EXISTS idx_bts_element ON public.business_trust_stack(element_id);
CREATE INDEX IF NOT EXISTS idx_bts_status ON public.business_trust_stack(status);

-- Enable RLS
ALTER TABLE public.trust_stack_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_stack_elements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_trust_stack ENABLE ROW LEVEL SECURITY;

-- Simple public policies for browser accessibility
CREATE POLICY "Allow public read access to trust categories" ON public.trust_stack_categories FOR SELECT USING (true);
CREATE POLICY "Allow public read access to trust elements" ON public.trust_stack_elements FOR SELECT USING (true);
CREATE POLICY "Allow public read access to business trust stack" ON public.business_trust_stack FOR SELECT USING (true);
CREATE POLICY "Allow write access to business trust stack" ON public.business_trust_stack FOR ALL TO public USING (true) WITH CHECK (true);

-- Seed default categories and elements
INSERT INTO public.trust_stack_categories (id, name, description, icon, display_order) VALUES
('identity', 'Identity & Registration', 'Verification of business existence and legal entities in South Africa.', 'ShieldCheck', 1),
('financial', 'Financial Integrity', 'Verifiable commercial bank accounts, transaction histories, and funding health.', 'Banknote', 2),
('compliance', 'Governance & Compliance', 'POPIA, B-BBEE, tax clearances, and municipal trading permits compliance.', 'Award', 3),
('location', 'Geographic Verification', 'Physical store presence, regional coordinate validation, and local township mapping.', 'MapPin', 4)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, icon = EXCLUDED.icon;

INSERT INTO public.trust_stack_elements (id, category_id, name, description, points_weight, verification_type) VALUES
('cipc_verification', 'identity', 'CIPC Registered Company', 'Company is registered under South Africa CIPC records and active.', 15, 'automated'),
('bank_verification', 'financial', 'Secure Bank-Verified Account', 'Validated active transactional bank account with micro-deposit verification.', 15, 'automated'),
('tax_clearance', 'compliance', 'SARS Tax Clearance', 'Active taxpayer tax clearance PIN verified through SARS eFiling portal.', 20, 'third_party'),
('bee_certificate', 'compliance', 'B-BBEE Affidavit/Certificate', 'Affidavit or B-BBEE verification certificate validated and on file.', 10, 'manual'),
('popia_consent', 'compliance', 'POPIA Information Officer Registered', 'Formally signed and recorded POPIA compliance consent with details on file.', 10, 'automated'),
('location_gps', 'location', 'Zone Captain Geo-Validated', 'Site physically mapped and validated on coordinates by a local Zone Captain.', 30, 'manual')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, points_weight = EXCLUDED.points_weight, verification_type = EXCLUDED.verification_type;

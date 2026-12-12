-- supabase/migrations/032_trust_centre.sql
--
-- business_verifications is read/written live by src/lib/trust/
-- trust-centre-service.ts, trust-stack-service.ts,
-- src/lib/banking/bank-operating-layer.ts,
-- src/lib/ai/copilot/copilot-engine.ts, and
-- src/lib/intelligence/national-data-platform.ts, but no migration
-- anywhere has ever created it (the same class of bug
-- 406_ledger_entries.sql fixed once already for a different table) --
-- this function and the trigger below also need it to exist. Column names
-- and the paired `<field>_at` timestamps match exactly what
-- trust-stack-service.ts's updateVerificationStatus() already upserts.
CREATE TABLE IF NOT EXISTS business_verifications (
    business_id UUID PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
    id_verified BOOLEAN DEFAULT FALSE,
    id_verified_at TIMESTAMP WITH TIME ZONE,
    cipc_verified BOOLEAN DEFAULT FALSE,
    cipc_verified_at TIMESTAMP WITH TIME ZONE,
    tax_verified BOOLEAN DEFAULT FALSE,
    tax_verified_at TIMESTAMP WITH TIME ZONE,
    bank_verified BOOLEAN DEFAULT FALSE,
    bank_verified_at TIMESTAMP WITH TIME ZONE,
    address_verified BOOLEAN DEFAULT FALSE,
    address_verified_at TIMESTAMP WITH TIME ZONE,
    phone_verified BOOLEAN DEFAULT FALSE,
    phone_verified_at TIMESTAMP WITH TIME ZONE,
    email_verified BOOLEAN DEFAULT FALSE,
    email_verified_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE business_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "business_verifications_owner_all" ON business_verifications
  FOR ALL TO authenticated
  USING (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()))
  WITH CHECK (business_id IN (SELECT id FROM businesses WHERE user_id = auth.uid()));

CREATE POLICY "business_verifications_service_role_all" ON business_verifications
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Trust levels definition
CREATE TABLE IF NOT EXISTS trust_levels_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level INTEGER UNIQUE NOT NULL CHECK (level >= 0 AND level <= 10),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    requirements JSONB DEFAULT '{}'::jsonb,
    benefits JSONB DEFAULT '[]'::jsonb,
    badge_image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Business trust progress
CREATE TABLE IF NOT EXISTS business_trust_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    current_level INTEGER DEFAULT 0,
    next_level INTEGER DEFAULT 1,
    progress_percentage INTEGER DEFAULT 0,
    completed_steps JSONB DEFAULT '[]'::jsonb,
    pending_steps JSONB DEFAULT '[]'::jsonb,
    verification_timeline JSONB DEFAULT '[]'::jsonb,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_progress_business UNIQUE (business_id)
);

-- Verification timeline events
CREATE TABLE IF NOT EXISTS verification_timeline (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'business_created',
        'identity_verified',
        'business_verified',
        'bank_verified',
        'sars_verified',
        'address_verified',
        'phone_verified',
        'email_verified',
        'ownership_verified',
        'passport_issued',
        'funding_ready',
        'badge_issued',
        'certification_gold',
        'certification_diamond',
        'certification_platinum',
        'renewal_due',
        'level_up'
    )),
    level INTEGER,
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    event_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trust benefits
CREATE TABLE IF NOT EXISTS trust_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    min_trust_level INTEGER DEFAULT 0,
    icon TEXT,
    category TEXT CHECK (category IN ('feature', 'discount', 'access', 'badge', 'certificate')),
    metadata JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert trust levels
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(0, 'Registered User', 'Initial registration complete', 'User', 'gray', '{"requirements": ["register"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(1, 'Identity Verified', 'Identity verification complete', 'UserCheck', 'blue', '{"requirements": ["identity_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(2, 'Business Verified', 'Business registration verified', 'Building', 'indigo', '{"requirements": ["identity_verified", "cipc_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(3, 'Bank Verified', 'Bank account verified', 'CreditCard', 'green', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(4, 'SARS Verified', 'SARS compliance verified', 'FileCheck', 'teal', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified", "sars_verified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(5, 'Funding Ready', 'Ready for funding opportunities', 'TrendingUp', 'emerald', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(6, 'SMME411 Certified', 'Full certification complete', 'Award', 'gold', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready", "certified"]}')
ON CONFLICT (level) DO NOTHING;
INSERT INTO trust_levels_config (level, name, description, icon, color, requirements) VALUES
(7, 'Trusted Enterprise', 'Highest trust level achieved', 'Shield', 'purple', '{"requirements": ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready", "certified", "trusted"]}')
ON CONFLICT (level) DO NOTHING;

-- Insert trust benefits
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Public Profile', 'public_profile', 'Create a public business profile in the directory', 0, 'Globe', 'feature')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Trust Badge', 'trust_badge', 'Display a trust badge on your profile', 1, 'BadgeCheck', 'badge')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Business Passport', 'business_passport', 'Get your digital business passport', 2, 'Wallet', 'certificate')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Funding Access', 'funding_access', 'Access funding opportunities', 5, 'TrendingUp', 'access')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Premium Badge', 'premium_badge', 'Premium verified badge', 6, 'Shield', 'badge')
ON CONFLICT (code) DO NOTHING;
INSERT INTO trust_benefits (name, code, description, min_trust_level, icon, category) VALUES
('Investor Network', 'investor_network', 'Access to investor network', 7, 'Users', 'access')
ON CONFLICT (code) DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_trust_progress_business ON business_trust_progress(business_id);
CREATE INDEX IF NOT EXISTS idx_trust_timeline_business ON verification_timeline(business_id);
CREATE INDEX IF NOT EXISTS idx_trust_timeline_event ON verification_timeline(event_type);
CREATE INDEX IF NOT EXISTS idx_trust_timeline_date ON verification_timeline(event_date);

-- RLS Policies
ALTER TABLE trust_levels_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_trust_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_benefits ENABLE ROW LEVEL SECURITY;

-- Public can view trust levels
CREATE POLICY "Public can view trust levels"
    ON trust_levels_config
    FOR SELECT
    TO public
    USING (is_active = TRUE);

-- Business can view own progress
CREATE POLICY "Business can view own progress"
    ON business_trust_progress
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

-- Business can view own timeline
CREATE POLICY "Business can view own timeline"
    ON verification_timeline
    FOR SELECT
    TO authenticated
    USING (business_id = auth.uid());

-- Public can view trust benefits
CREATE POLICY "Public can view trust benefits"
    ON trust_benefits
    FOR SELECT
    TO public
    USING (is_active = TRUE);

-- Function to calculate trust progress
CREATE OR REPLACE FUNCTION calculate_trust_progress(
    p_business_id UUID
)
RETURNS UUID AS $$
DECLARE
    v_progress_id UUID;
    v_current_level INTEGER;
    v_next_level INTEGER;
    v_progress_percentage INTEGER;
    v_completed_steps JSONB;
    v_pending_steps JSONB;
    v_verification_timeline JSONB;
    v_verification_status RECORD;
BEGIN
    -- Get verification status
    SELECT 
        COALESCE(id_verified, false) as identity_verified,
        COALESCE(cipc_verified, false) as business_verified,
        COALESCE(bank_verified, false) as bank_verified,
        COALESCE(tax_verified, false) as sars_verified,
        COALESCE(address_verified, false) as address_verified,
        COALESCE(phone_verified, false) as phone_verified,
        COALESCE(email_verified, false) as email_verified
    INTO v_verification_status
    FROM business_verifications
    WHERE business_id = p_business_id;

    -- Determine current level
    v_current_level := 0;
    
    IF v_verification_status.email_verified THEN
        v_current_level := 1;
    END IF;
    
    IF v_verification_status.identity_verified THEN
        v_current_level := 1;
    END IF;
    
    IF v_verification_status.business_verified THEN
        v_current_level := 2;
    END IF;
    
    IF v_verification_status.bank_verified THEN
        v_current_level := 3;
    END IF;
    
    IF v_verification_status.sars_verified THEN
        v_current_level := 4;
    END IF;
    
    -- Check funding readiness
    IF v_current_level >= 4 AND EXISTS (
        SELECT 1 FROM business_trust_scores 
        WHERE business_id = p_business_id 
        AND overall_score >= 600
    ) THEN
        v_current_level := 5;
    END IF;
    
    -- Check certification
    IF v_current_level >= 5 AND EXISTS (
        SELECT 1 FROM certificates 
        WHERE business_id = p_business_id 
        AND status = 'ACTIVE'
        AND level IN ('GOLD', 'PLATINUM', 'DIAMOND')
    ) THEN
        v_current_level := 6;
    END IF;
    
    -- Calculate next level
    v_next_level := LEAST(v_current_level + 1, 7);
    
    -- Calculate progress percentage based on next level requirements
    v_progress_percentage := 0;
    
    CASE v_current_level
        WHEN 0 THEN v_progress_percentage := 0;
        WHEN 1 THEN v_progress_percentage := 20;
        WHEN 2 THEN v_progress_percentage := 40;
        WHEN 3 THEN v_progress_percentage := 60;
        WHEN 4 THEN v_progress_percentage := 80;
        WHEN 5 THEN v_progress_percentage := 90;
        WHEN 6 THEN v_progress_percentage := 95;
        WHEN 7 THEN v_progress_percentage := 100;
    END CASE;
    
    -- Build completed steps
    v_completed_steps := '[]'::jsonb;
    IF v_verification_status.identity_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "identity", "label": "Identity Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.business_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "business", "label": "Business Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.bank_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "bank", "label": "Bank Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.sars_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "sars", "label": "SARS Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.address_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "address", "label": "Address Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.phone_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "phone", "label": "Phone Verified", "completed": true}'::jsonb;
    END IF;
    IF v_verification_status.email_verified THEN
        v_completed_steps := v_completed_steps || '{"step": "email", "label": "Email Verified", "completed": true}'::jsonb;
    END IF;
    
    -- Build pending steps
    v_pending_steps := '[]'::jsonb;
    IF NOT v_verification_status.identity_verified THEN
        v_pending_steps := v_pending_steps || '{"step": "identity", "label": "Identity Verification", "action": "Verify Now"}'::jsonb;
    END IF;
    IF NOT v_verification_status.business_verified THEN
        v_pending_steps := v_pending_steps || '{"step": "business", "label": "Business Verification", "action": "Verify Now"}'::jsonb;
    END IF;
    IF NOT v_verification_status.bank_verified THEN
        v_pending_steps := v_pending_steps || '{"step": "bank", "label": "Bank Verification", "action": "Verify Now"}'::jsonb;
    END IF;
    IF NOT v_verification_status.sars_verified THEN
        v_pending_steps := v_pending_steps || '{"step": "sars", "label": "SARS Verification", "action": "Verify Now"}'::jsonb;
    END IF;
    
    -- Upsert trust progress
    INSERT INTO business_trust_progress (
        business_id,
        current_level,
        next_level,
        progress_percentage,
        completed_steps,
        pending_steps,
        last_updated
    ) VALUES (
        p_business_id,
        v_current_level,
        v_next_level,
        v_progress_percentage,
        v_completed_steps,
        v_pending_steps,
        NOW()
    ) ON CONFLICT (business_id) DO UPDATE SET
        current_level = EXCLUDED.current_level,
        next_level = EXCLUDED.next_level,
        progress_percentage = EXCLUDED.progress_percentage,
        completed_steps = EXCLUDED.completed_steps,
        pending_steps = EXCLUDED.pending_steps,
        last_updated = EXCLUDED.last_updated
    RETURNING id INTO v_progress_id;
    
    RETURN v_progress_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update trust progress on verification changes
CREATE OR REPLACE FUNCTION trigger_update_trust_progress()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM calculate_trust_progress(NEW.business_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_trust_progress_on_verification
    AFTER INSERT OR UPDATE ON business_verifications
    FOR EACH ROW
    EXECUTE FUNCTION trigger_update_trust_progress();

CREATE TRIGGER update_trust_progress_on_certificate
    AFTER INSERT OR UPDATE ON certificates
    FOR EACH ROW
    EXECUTE FUNCTION trigger_update_trust_progress();

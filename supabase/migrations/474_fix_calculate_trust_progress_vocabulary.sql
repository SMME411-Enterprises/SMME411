-- supabase/migrations/474_fix_calculate_trust_progress_vocabulary.sql
--
-- calculate_trust_progress()'s "level 6" branch (032_trust_centre.sql)
-- checks `certificates.status = 'ACTIVE' AND level IN ('GOLD',
-- 'PLATINUM', 'DIAMOND')` -- vocabulary that appears nowhere else in any
-- of the 123+ migrations or in CertificateEngine.ts. The real, live
-- schema only ever uses lowercase status ('active'/'expired'/'revoked')
-- and level ('member'/'verified'/'trusted'/'elite'). This condition can
-- never be true for any real row, so "level 6" progress has been
-- permanently unreachable for every business, regardless of actual
-- certificate status -- and this isn't dead code nobody calls: it's a
-- trigger (trigger_update_trust_progress) that fires on every real
-- INSERT/UPDATE to business_verifications and certificates, so it's a
-- continuously-running no-op, not an inert bug.
--
-- Fixed to the real vocabulary: status = 'active' AND level IN
-- ('trusted', 'elite') -- the top two real certification tiers.

CREATE OR REPLACE FUNCTION public.calculate_trust_progress(p_business_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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

    v_current_level := 0;
    IF v_verification_status.email_verified THEN v_current_level := 1; END IF;
    IF v_verification_status.identity_verified THEN v_current_level := 1; END IF;
    IF v_verification_status.business_verified THEN v_current_level := 2; END IF;
    IF v_verification_status.bank_verified THEN v_current_level := 3; END IF;
    IF v_verification_status.sars_verified THEN v_current_level := 4; END IF;

    IF v_current_level >= 4 AND EXISTS (
        SELECT 1 FROM business_trust_scores
        WHERE business_id = p_business_id
        AND overall_score >= 600
    ) THEN
        v_current_level := 5;
    END IF;

    -- Fixed: real schema uses lowercase 'active' status and
    -- 'trusted'/'elite' as the top two certification levels, not
    -- 'ACTIVE'/'GOLD'/'PLATINUM'/'DIAMOND' (which never occur).
    IF v_current_level >= 5 AND EXISTS (
        SELECT 1 FROM certificates
        WHERE business_id = p_business_id
        AND status = 'active'
        AND level IN ('trusted', 'elite')
    ) THEN
        v_current_level := 6;
    END IF;

    v_next_level := LEAST(v_current_level + 1, 7);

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

    INSERT INTO business_trust_progress (
        business_id, current_level, next_level, progress_percentage,
        completed_steps, pending_steps, last_updated
    ) VALUES (
        p_business_id, v_current_level, v_next_level, v_progress_percentage,
        v_completed_steps, v_pending_steps, NOW()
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
$function$

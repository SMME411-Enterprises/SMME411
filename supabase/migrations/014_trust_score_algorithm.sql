-- supabase/migrations/014_trust_score_algorithm.sql

CREATE OR REPLACE FUNCTION calculate_trust_score_v2(p_business_id UUID)
RETURNS TABLE (
  score INTEGER,
  breakdown JSONB
) AS $$
DECLARE
  v_score INTEGER := 20; -- Base score (min 20, max 100)
  v_is_registered BOOLEAN;
  v_has_cipc BOOLEAN;
  v_has_tax_pin BOOLEAN;
  v_has_bbbee BOOLEAN;
  v_ledger_count INTEGER;
  v_revenue_growth DECIMAL;
  v_bank_linked BOOLEAN;
  v_bank_verified_via_stitch BOOLEAN;
  v_academy_completions INTEGER;
BEGIN
  -- Compliance layer (max +30)
  SELECT COALESCE(registration_number IS NOT NULL, FALSE) INTO v_is_registered
  FROM businesses WHERE id = p_business_id;
  
  SELECT EXISTS(SELECT 1 FROM compliance_records WHERE business_id = p_business_id AND compliance_type = 'cipc' AND status = 'verified')
  INTO v_has_cipc;
  
  SELECT EXISTS(SELECT 1 FROM compliance_records WHERE business_id = p_business_id AND compliance_type = 'tax' AND status = 'verified')
  INTO v_has_tax_pin;
  
  SELECT EXISTS(SELECT 1 FROM compliance_records WHERE business_id = p_business_id AND compliance_type = 'bbbee' AND status = 'verified')
  INTO v_has_bbbee;
  
  IF v_is_registered THEN v_score := v_score + 10; END IF;
  IF v_has_cipc THEN v_score := v_score + 8; END IF;
  IF v_has_tax_pin THEN v_score := v_score + 7; END IF;
  IF v_has_bbbee THEN v_score := v_score + 5; END IF;
  
  -- Financial activity (max +25)
  SELECT COUNT(*) INTO v_ledger_count
  FROM sales 
  WHERE business_id = p_business_id 
  AND created_at > NOW() - INTERVAL '30 days';
  
  IF v_ledger_count >= 30 THEN v_score := v_score + 15;
  ELSIF v_ledger_count >= 10 THEN v_score := v_score + 8;
  ELSIF v_ledger_count >= 1 THEN v_score := v_score + 3;
  END IF;
  
  -- Revenue growth (max +10)
  WITH monthly_revenue AS (
    SELECT 
      DATE_TRUNC('month', created_at) as month,
      SUM(amount) as revenue
    FROM sales
    WHERE business_id = p_business_id
    AND created_at > NOW() - INTERVAL '90 days'
    GROUP BY DATE_TRUNC('month', created_at)
    ORDER BY month DESC
    LIMIT 2
  )
  SELECT 
    CASE 
      WHEN COUNT(*) = 2 THEN 
        (MAX(CASE WHEN month = MAX(month) THEN revenue END) - 
         MIN(CASE WHEN month = MIN(month) THEN revenue END)) / 
        NULLIF(MIN(CASE WHEN month = MIN(month) THEN revenue END), 0)
      ELSE 0
    END INTO v_revenue_growth
  FROM monthly_revenue;
  
  IF v_revenue_growth > 0.1 THEN v_score := v_score + 10; END IF;
  
  -- Bank verification (max +20)
  SELECT EXISTS(SELECT 1 FROM bank_accounts WHERE business_id = p_business_id AND verification_status IN ('processing', 'verified'))
  INTO v_bank_linked;
  
  SELECT EXISTS(SELECT 1 FROM bank_accounts WHERE business_id = p_business_id AND verification_status = 'verified')
  INTO v_bank_verified_via_stitch;
  
  IF v_bank_linked THEN v_score := v_score + 10; END IF;
  IF v_bank_verified_via_stitch THEN v_score := v_score + 10; END IF;
  
  -- Community / learning (max +5)
  SELECT COALESCE(COUNT(*), 0) INTO v_academy_completions
  FROM course_completions WHERE business_id = p_business_id;
  
  v_score := v_score + LEAST(v_academy_completions * 2, 5);
  
  -- Cap at 100
  v_score := LEAST(v_score, 100);
  
  -- Build breakdown JSON
  RETURN QUERY SELECT 
    v_score,
    jsonb_build_object(
      'base', 20,
      'compliance', jsonb_build_object(
        'registered', v_is_registered,
        'cipc', v_has_cipc,
        'tax', v_has_tax_pin,
        'bbbee', v_has_bbbee
      ),
      'financial', jsonb_build_object(
        'ledger_count', v_ledger_count,
        'revenue_growth', v_revenue_growth
      ),
      'bank', jsonb_build_object(
        'linked', v_bank_linked,
        'verified', v_bank_verified_via_stitch
      ),
      'community', jsonb_build_object(
        'academy_completions', v_academy_completions
      )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create snapshots table
CREATE TABLE IF NOT EXISTS trust_score_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  score INTEGER NOT NULL,
  breakdown JSONB,
  calculated_at TIMESTAMP DEFAULT NOW()
);

-- Nightly cron via Edge Function
CREATE OR REPLACE FUNCTION refresh_all_trust_scores()
RETURNS VOID AS $$
DECLARE
  business_record RECORD;
  v_score INTEGER;
  v_breakdown JSONB;
BEGIN
  FOR business_record IN SELECT id FROM businesses WHERE deleted_at IS NULL
  LOOP
    SELECT * INTO v_score, v_breakdown 
    FROM calculate_trust_score_v2(business_record.id);
    
    INSERT INTO trust_score_snapshots (business_id, score, breakdown, calculated_at)
    VALUES (business_record.id, v_score, v_breakdown, NOW());
    
    -- Update businesses table for quick access
    UPDATE businesses 
    SET trust_score = v_score, 
        trust_score_updated_at = NOW()
    WHERE id = business_record.id;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

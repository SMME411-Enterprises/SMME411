-- Add expiry and renewal tracking
ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS renewal_status TEXT DEFAULT 'active' 
CHECK (renewal_status IN ('active', 'pending_renewal', 'expired', 'renewed'));

ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS renewal_reminder_sent BOOLEAN DEFAULT FALSE;

ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS last_renewal_reminder_at TIMESTAMP WITH TIME ZONE;

-- Create renewal records
CREATE TABLE IF NOT EXISTS certificate_renewals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_id UUID NOT NULL REFERENCES certificates(id),
    renewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    previous_expiry DATE NOT NULL,
    new_expiry DATE NOT NULL,
    fee_amount DECIMAL(10,2),
    status TEXT CHECK (status IN ('pending', 'paid', 'completed', 'failed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Function to check expiring certificates
CREATE OR REPLACE FUNCTION check_expiring_certificates()
RETURNS TABLE(
    certificate_id UUID,
    business_id UUID,
    expiry_date DATE,
    days_until_expiry INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id,
        c.business_id,
        c.expiry_date,
        (c.expiry_date - CURRENT_DATE)::INTEGER as days_until_expiry
    FROM certificates c
    WHERE c.status = 'ACTIVE'
    AND c.expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
    AND c.renewal_reminder_sent = FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

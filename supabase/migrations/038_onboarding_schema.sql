-- Migration: 034_onboarding_schema.sql
-- Description: Add structured onboarding columns to businesses table and create onboarding_progress table

-- 1. Alter businesses table to add onboarding_stage and onboarding_answers
ALTER TABLE businesses 
ADD COLUMN IF NOT EXISTS onboarding_stage VARCHAR(50) DEFAULT 'not_started',
ADD COLUMN IF NOT EXISTS onboarding_answers JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMP WITH TIME ZONE;

-- 2. Create onboarding_progress table
CREATE TABLE IF NOT EXISTS onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  step_id VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  completed_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(business_id, step_id)
);

-- 3. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_onboarding_progress_business ON onboarding_progress(business_id);
CREATE INDEX IF NOT EXISTS idx_businesses_onboarding_stage ON businesses(onboarding_stage);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE onboarding_progress ENABLE ROW LEVEL SECURITY;

-- 5. Policies for onboarding_progress
CREATE POLICY "Allow authenticated users access to onboarding progress"
  ON onboarding_progress
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

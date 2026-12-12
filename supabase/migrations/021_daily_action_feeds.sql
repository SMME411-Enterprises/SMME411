-- supabase/migrations/021_daily_action_feeds.sql

CREATE TYPE action_urgency AS ENUM ('HIGH', 'MEDIUM', 'INFO');

CREATE TABLE IF NOT EXISTS public.daily_action_feeds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    agent_source VARCHAR(100) NOT NULL,
    urgency action_urgency NOT NULL DEFAULT 'INFO',
    category VARCHAR(50) NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    action_path VARCHAR(255) NOT NULL DEFAULT '/dashboard',
    cta_text VARCHAR(50) NOT NULL DEFAULT 'Review Insight',
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    resolved_by UUID,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    deleted_at TIMESTAMPTZ
);

ALTER TABLE public.daily_action_feeds
ADD CONSTRAINT fk_action_feed_tenant
FOREIGN KEY (tenant_id) 
REFERENCES public.businesses(id)
ON DELETE CASCADE;

ALTER TABLE public.daily_action_feeds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view actions belonging to their tenant company"
ON public.daily_action_feeds
FOR SELECT
USING (
    tenant_id = ((auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid)
    AND deleted_at IS NULL
);

CREATE POLICY "Authorized systems can append actions into tenant workspace"
ON public.daily_action_feeds
FOR INSERT
WITH CHECK (
    tenant_id = ((auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid)
    OR auth.role() = 'service_role'
);

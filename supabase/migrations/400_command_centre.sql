-- supabase/migrations/400_command_centre.sql

-- Command Centre Projects
CREATE TABLE IF NOT EXISTS cc_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    settings JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Tasks
CREATE TABLE IF NOT EXISTS cc_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
    priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    assignee_id UUID REFERENCES auth.users(id),
    due_date DATE,
    category TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Team Members
CREATE TABLE IF NOT EXISTS cc_team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'team_member', 'client_view')),
    department TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    permissions JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(project_id, user_id)
);

-- Command Centre Activity
CREATE TABLE IF NOT EXISTS cc_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    action TEXT NOT NULL,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Files
CREATE TABLE IF NOT EXISTS cc_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    size INTEGER,
    file_type TEXT,
    uploaded_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Strategy
CREATE TABLE IF NOT EXISTS cc_strategy (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    goals JSONB DEFAULT '[]'::jsonb,
    challenges JSONB DEFAULT '[]'::jsonb,
    opportunities JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Command Centre Predictions
CREATE TABLE IF NOT EXISTS cc_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES cc_projects(id) ON DELETE CASCADE,
    scenario TEXT NOT NULL CHECK (scenario IN ('best', 'most_likely', 'worst')),
    revenue JSONB DEFAULT '{}'::jsonb,
    clients JSONB DEFAULT '{}'::jsonb,
    growth JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE cc_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_strategy ENABLE ROW LEVEL SECURITY;
ALTER TABLE cc_predictions ENABLE ROW LEVEL SECURITY;

-- Project members can view project data
CREATE POLICY "Project members can view" ON cc_projects
    FOR SELECT
    TO authenticated
    USING (id IN (SELECT project_id FROM cc_team_members WHERE user_id = auth.uid()));

-- Project owners can manage everything
CREATE POLICY "Project owners can manage" ON cc_projects
    FOR ALL
    TO authenticated
    USING (id IN (SELECT project_id FROM cc_team_members WHERE user_id = auth.uid() AND role = 'owner'));

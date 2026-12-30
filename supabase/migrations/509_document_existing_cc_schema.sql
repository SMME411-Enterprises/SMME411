-- supabase/migrations/509_document_existing_cc_schema.sql
--
-- Documents, in version control, a `cc_*` ("Command Centre") schema that
-- already existed live on this project (ydvrylzxihzzpudeiohr /
-- SMME411-eu-west-2) with no migration file and zero references anywhere
-- in this repository's application code -- found during a third-round
-- audit of ignored settings/features. It is a small daily-ops tool (team
-- roster, tasks, a checklist, a feed, KPIs, a schedule, strategy notes,
-- cash entries, monthly financials, alerts) scoped by a hardcoded
-- `project` CHECK constraint to exactly two ventures: 'smme411' and
-- 'hipcastle' (a separate, unrelated business of the project owner's --
-- nothing in this repo is "hipcastle"). Access is gated by a real,
-- well-designed role model (cc_private.role_of/is_staff_of/is_manager_of,
-- keyed on auth.uid() against cc_members), not a vulnerability -- just
-- infrastructure this codebase had no record of. Live data at the time of
-- writing: 1 cc_members row (owner), 2 cc_member_projects rows, 12
-- cc_checklist_items rows (an identical 6-item daily-checklist template
-- seeded once on 2026-12-23 for each of the two projects); every other
-- cc_ table is empty, and every cc_ index shows zero scans ever -- this
-- looks set up once and not used day-to-day since.
--
-- Every statement below is written to be a no-op against the live
-- database (which already has all of this) via IF NOT EXISTS / CREATE OR
-- REPLACE / DROP+CREATE, while still being replayable to stand the same
-- schema up on a fresh environment. No behavior, access, or data changes
-- as a result of this migration -- it only brings existing live state
-- under version control.

CREATE SCHEMA IF NOT EXISTS cc_private;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.cc_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner','manager','member','client_view')),
  department text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cc_member_projects (
  user_id uuid NOT NULL REFERENCES public.cc_members(user_id) ON DELETE CASCADE,
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  PRIMARY KEY (user_id, project)
);

CREATE TABLE IF NOT EXISTS public.cc_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 300),
  category text,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in-progress','completed')),
  due_date date,
  assignee_user uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cc_checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  label text NOT NULL CHECK (length(label) BETWEEN 1 AND 200),
  "position" integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cc_checklist_checks (
  item_id uuid NOT NULL REFERENCES public.cc_checklist_items(id) ON DELETE CASCADE,
  check_date date NOT NULL DEFAULT CURRENT_DATE,
  checked_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  checked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (item_id, check_date)
);

CREATE TABLE IF NOT EXISTS public.cc_feed_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  author uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cc_initiatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  name text NOT NULL,
  status text NOT NULL DEFAULT 'Planning' CHECK (status IN ('Planning','In Progress','Active','Done')),
  progress integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  deadline date,
  budget_zar numeric NOT NULL DEFAULT 0 CHECK (budget_zar >= 0),
  spent_zar numeric NOT NULL DEFAULT 0 CHECK (spent_zar >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cc_kpis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  value numeric NOT NULL DEFAULT 0,
  target numeric NOT NULL DEFAULT 100,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cc_schedule_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  starts_at timestamptz NOT NULL,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  is_client boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cc_strategy_notes (
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  section text NOT NULL CHECK (section IN ('goals','challenges','opportunities')),
  body text NOT NULL DEFAULT '',
  updated_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project, section)
);

CREATE TABLE IF NOT EXISTS public.cc_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  level text NOT NULL DEFAULT 'medium' CHECK (level IN ('high','medium','low')),
  message text NOT NULL CHECK (length(message) BETWEEN 1 AND 500),
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.cc_cash_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  direction text NOT NULL CHECK (direction IN ('in','out')),
  amount_zar numeric NOT NULL CHECK (amount_zar > 0),
  description text,
  created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cc_monthly_financials (
  project text NOT NULL CHECK (project IN ('smme411','hipcastle')),
  month date NOT NULL,
  revenue_zar numeric NOT NULL DEFAULT 0 CHECK (revenue_zar >= 0),
  expenses_zar numeric NOT NULL DEFAULT 0 CHECK (expenses_zar >= 0),
  PRIMARY KEY (project, month)
);

-- ---------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS cc_member_projects_project_idx ON public.cc_member_projects (project);
CREATE INDEX IF NOT EXISTS cc_tasks_project_status_idx ON public.cc_tasks (project, status);
CREATE INDEX IF NOT EXISTS cc_tasks_assignee_idx ON public.cc_tasks (assignee_user);
CREATE INDEX IF NOT EXISTS cc_tasks_created_by_idx ON public.cc_tasks (created_by);
CREATE INDEX IF NOT EXISTS cc_checklist_items_project_idx ON public.cc_checklist_items (project, "position");
CREATE INDEX IF NOT EXISTS cc_checklist_checks_checked_by_idx ON public.cc_checklist_checks (checked_by);
CREATE INDEX IF NOT EXISTS cc_feed_posts_project_idx ON public.cc_feed_posts (project, created_at DESC);
CREATE INDEX IF NOT EXISTS cc_feed_posts_author_idx ON public.cc_feed_posts (author);
CREATE INDEX IF NOT EXISTS cc_initiatives_project_idx ON public.cc_initiatives (project);
CREATE INDEX IF NOT EXISTS cc_kpis_project_idx ON public.cc_kpis (project);
CREATE INDEX IF NOT EXISTS cc_schedule_items_project_idx ON public.cc_schedule_items (project, starts_at);
CREATE INDEX IF NOT EXISTS cc_strategy_notes_updated_by_idx ON public.cc_strategy_notes (updated_by);
CREATE INDEX IF NOT EXISTS cc_alerts_project_idx ON public.cc_alerts (project, resolved);
CREATE INDEX IF NOT EXISTS cc_cash_entries_project_idx ON public.cc_cash_entries (project, entry_date DESC);
CREATE INDEX IF NOT EXISTS cc_cash_entries_created_by_idx ON public.cc_cash_entries (created_by);

-- ---------------------------------------------------------------------
-- Role-check helpers (cc_private schema -- not exposed via PostgREST)
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION cc_private.role_of()
 RETURNS text
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$ select m.role from public.cc_members m where m.user_id = (select auth.uid()) and m.active $function$;

CREATE OR REPLACE FUNCTION cc_private.is_staff_of(p text)
 RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$ select exists (
  select 1 from public.cc_members m
  where m.user_id = (select auth.uid()) and m.active and m.role in ('owner','manager','member')
    and (m.role = 'owner' or exists (select 1 from public.cc_member_projects mp where mp.user_id = m.user_id and mp.project = p))
) $function$;

CREATE OR REPLACE FUNCTION cc_private.is_manager_of(p text)
 RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$ select exists (
  select 1 from public.cc_members m
  where m.user_id = (select auth.uid()) and m.active and m.role in ('owner','manager')
    and (m.role = 'owner' or exists (select 1 from public.cc_member_projects mp where mp.user_id = m.user_id and mp.project = p))
) $function$;

-- Admin RPC: add/update a team member (owner-only, checked inside the
-- function body -- the RLS policies below enforce the same rule
-- independently on direct table access).
CREATE OR REPLACE FUNCTION public.cc_add_member(p_email text, p_name text, p_role text, p_projects text[])
 RETURNS uuid
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v_uid uuid;
begin
  if cc_private.role_of() is distinct from 'owner' then
    raise exception 'owner only' using errcode = '42501';
  end if;
  if p_role not in ('owner','manager','member','client_view') then
    raise exception 'invalid role';
  end if;
  select u.id into v_uid from auth.users u where lower(u.email) = lower(p_email) limit 1;
  if v_uid is null then
    raise exception 'no account for that email: they must have an account before they can be added';
  end if;
  insert into public.cc_members(user_id, display_name, role) values (v_uid, p_name, p_role)
    on conflict (user_id) do update set display_name = excluded.display_name, role = excluded.role, active = true;
  delete from public.cc_member_projects where user_id = v_uid;
  insert into public.cc_member_projects(user_id, project)
    select v_uid, x from unnest(coalesce(p_projects, array[]::text[])) as x;
  return v_uid;
end $function$;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------

ALTER TABLE public.cc_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_member_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_checklist_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_feed_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_initiatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_kpis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_schedule_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_strategy_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_cash_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cc_monthly_financials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cc_members_select ON public.cc_members;
CREATE POLICY cc_members_select ON public.cc_members FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select cc_private.role_of()) = ANY (ARRAY['owner','manager']));
DROP POLICY IF EXISTS cc_members_insert ON public.cc_members;
CREATE POLICY cc_members_insert ON public.cc_members FOR INSERT TO authenticated
  WITH CHECK ((select cc_private.role_of()) = 'owner');
DROP POLICY IF EXISTS cc_members_update ON public.cc_members;
CREATE POLICY cc_members_update ON public.cc_members FOR UPDATE TO authenticated
  USING ((select cc_private.role_of()) = 'owner') WITH CHECK ((select cc_private.role_of()) = 'owner');
DROP POLICY IF EXISTS cc_members_delete ON public.cc_members;
CREATE POLICY cc_members_delete ON public.cc_members FOR DELETE TO authenticated
  USING ((select cc_private.role_of()) = 'owner');

DROP POLICY IF EXISTS cc_member_projects_select ON public.cc_member_projects;
CREATE POLICY cc_member_projects_select ON public.cc_member_projects FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select cc_private.role_of()) = ANY (ARRAY['owner','manager']));
DROP POLICY IF EXISTS cc_member_projects_insert ON public.cc_member_projects;
CREATE POLICY cc_member_projects_insert ON public.cc_member_projects FOR INSERT TO authenticated
  WITH CHECK ((select cc_private.role_of()) = 'owner');
DROP POLICY IF EXISTS cc_member_projects_update ON public.cc_member_projects;
CREATE POLICY cc_member_projects_update ON public.cc_member_projects FOR UPDATE TO authenticated
  USING ((select cc_private.role_of()) = 'owner') WITH CHECK ((select cc_private.role_of()) = 'owner');
DROP POLICY IF EXISTS cc_member_projects_delete ON public.cc_member_projects;
CREATE POLICY cc_member_projects_delete ON public.cc_member_projects FOR DELETE TO authenticated
  USING ((select cc_private.role_of()) = 'owner');

DROP POLICY IF EXISTS cc_tasks_select ON public.cc_tasks;
CREATE POLICY cc_tasks_select ON public.cc_tasks FOR SELECT TO authenticated
  USING (cc_private.is_staff_of(project));
DROP POLICY IF EXISTS cc_tasks_insert ON public.cc_tasks;
CREATE POLICY cc_tasks_insert ON public.cc_tasks FOR INSERT TO authenticated
  WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_tasks_update ON public.cc_tasks;
CREATE POLICY cc_tasks_update ON public.cc_tasks FOR UPDATE TO authenticated
  USING (cc_private.is_manager_of(project) OR (assignee_user = (select auth.uid()) AND cc_private.is_staff_of(project)))
  WITH CHECK (cc_private.is_manager_of(project) OR (assignee_user = (select auth.uid()) AND cc_private.is_staff_of(project)));
DROP POLICY IF EXISTS cc_tasks_delete ON public.cc_tasks;
CREATE POLICY cc_tasks_delete ON public.cc_tasks FOR DELETE TO authenticated
  USING (cc_private.is_manager_of(project));

DROP POLICY IF EXISTS cc_checklist_items_select ON public.cc_checklist_items;
CREATE POLICY cc_checklist_items_select ON public.cc_checklist_items FOR SELECT TO authenticated
  USING (cc_private.is_staff_of(project));
DROP POLICY IF EXISTS cc_checklist_items_insert ON public.cc_checklist_items;
CREATE POLICY cc_checklist_items_insert ON public.cc_checklist_items FOR INSERT TO authenticated
  WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_checklist_items_update ON public.cc_checklist_items;
CREATE POLICY cc_checklist_items_update ON public.cc_checklist_items FOR UPDATE TO authenticated
  USING (cc_private.is_manager_of(project)) WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_checklist_items_delete ON public.cc_checklist_items;
CREATE POLICY cc_checklist_items_delete ON public.cc_checklist_items FOR DELETE TO authenticated
  USING (cc_private.is_manager_of(project));

DROP POLICY IF EXISTS cc_checklist_checks_select ON public.cc_checklist_checks;
CREATE POLICY cc_checklist_checks_select ON public.cc_checklist_checks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM cc_checklist_items i WHERE i.id = cc_checklist_checks.item_id AND cc_private.is_staff_of(i.project)));
DROP POLICY IF EXISTS cc_checklist_checks_insert ON public.cc_checklist_checks;
CREATE POLICY cc_checklist_checks_insert ON public.cc_checklist_checks FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM cc_checklist_items i WHERE i.id = cc_checklist_checks.item_id AND cc_private.is_staff_of(i.project)));
DROP POLICY IF EXISTS cc_checklist_checks_delete ON public.cc_checklist_checks;
CREATE POLICY cc_checklist_checks_delete ON public.cc_checklist_checks FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM cc_checklist_items i WHERE i.id = cc_checklist_checks.item_id AND cc_private.is_staff_of(i.project)));

DROP POLICY IF EXISTS cc_feed_posts_select ON public.cc_feed_posts;
CREATE POLICY cc_feed_posts_select ON public.cc_feed_posts FOR SELECT TO authenticated
  USING (cc_private.is_staff_of(project));
DROP POLICY IF EXISTS cc_feed_posts_insert ON public.cc_feed_posts;
CREATE POLICY cc_feed_posts_insert ON public.cc_feed_posts FOR INSERT TO authenticated
  WITH CHECK (cc_private.is_staff_of(project) AND author = (select auth.uid()));
DROP POLICY IF EXISTS cc_feed_posts_delete ON public.cc_feed_posts;
CREATE POLICY cc_feed_posts_delete ON public.cc_feed_posts FOR DELETE TO authenticated
  USING (author = (select auth.uid()) OR (select cc_private.role_of()) = 'owner');

DROP POLICY IF EXISTS cc_initiatives_select ON public.cc_initiatives;
CREATE POLICY cc_initiatives_select ON public.cc_initiatives FOR SELECT TO authenticated
  USING (cc_private.is_staff_of(project));
DROP POLICY IF EXISTS cc_initiatives_insert ON public.cc_initiatives;
CREATE POLICY cc_initiatives_insert ON public.cc_initiatives FOR INSERT TO authenticated
  WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_initiatives_update ON public.cc_initiatives;
CREATE POLICY cc_initiatives_update ON public.cc_initiatives FOR UPDATE TO authenticated
  USING (cc_private.is_manager_of(project)) WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_initiatives_delete ON public.cc_initiatives;
CREATE POLICY cc_initiatives_delete ON public.cc_initiatives FOR DELETE TO authenticated
  USING (cc_private.is_manager_of(project));

DROP POLICY IF EXISTS cc_kpis_all ON public.cc_kpis;
CREATE POLICY cc_kpis_all ON public.cc_kpis FOR ALL TO authenticated
  USING (cc_private.is_manager_of(project)) WITH CHECK (cc_private.is_manager_of(project));

DROP POLICY IF EXISTS cc_schedule_items_select ON public.cc_schedule_items;
CREATE POLICY cc_schedule_items_select ON public.cc_schedule_items FOR SELECT TO authenticated
  USING (cc_private.is_staff_of(project));
DROP POLICY IF EXISTS cc_schedule_items_insert ON public.cc_schedule_items;
CREATE POLICY cc_schedule_items_insert ON public.cc_schedule_items FOR INSERT TO authenticated
  WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_schedule_items_update ON public.cc_schedule_items;
CREATE POLICY cc_schedule_items_update ON public.cc_schedule_items FOR UPDATE TO authenticated
  USING (cc_private.is_manager_of(project)) WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_schedule_items_delete ON public.cc_schedule_items;
CREATE POLICY cc_schedule_items_delete ON public.cc_schedule_items FOR DELETE TO authenticated
  USING (cc_private.is_manager_of(project));

DROP POLICY IF EXISTS cc_strategy_notes_select ON public.cc_strategy_notes;
CREATE POLICY cc_strategy_notes_select ON public.cc_strategy_notes FOR SELECT TO authenticated
  USING (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_strategy_notes_insert ON public.cc_strategy_notes;
CREATE POLICY cc_strategy_notes_insert ON public.cc_strategy_notes FOR INSERT TO authenticated
  WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_strategy_notes_update ON public.cc_strategy_notes;
CREATE POLICY cc_strategy_notes_update ON public.cc_strategy_notes FOR UPDATE TO authenticated
  USING (cc_private.is_manager_of(project)) WITH CHECK (cc_private.is_manager_of(project));

DROP POLICY IF EXISTS cc_alerts_select ON public.cc_alerts;
CREATE POLICY cc_alerts_select ON public.cc_alerts FOR SELECT TO authenticated
  USING (cc_private.is_staff_of(project));
DROP POLICY IF EXISTS cc_alerts_insert ON public.cc_alerts;
CREATE POLICY cc_alerts_insert ON public.cc_alerts FOR INSERT TO authenticated
  WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_alerts_update ON public.cc_alerts;
CREATE POLICY cc_alerts_update ON public.cc_alerts FOR UPDATE TO authenticated
  USING (cc_private.is_manager_of(project)) WITH CHECK (cc_private.is_manager_of(project));
DROP POLICY IF EXISTS cc_alerts_delete ON public.cc_alerts;
CREATE POLICY cc_alerts_delete ON public.cc_alerts FOR DELETE TO authenticated
  USING (cc_private.is_manager_of(project));

DROP POLICY IF EXISTS cc_cash_entries_all ON public.cc_cash_entries;
CREATE POLICY cc_cash_entries_all ON public.cc_cash_entries FOR ALL TO authenticated
  USING (cc_private.is_manager_of(project)) WITH CHECK (cc_private.is_manager_of(project));

DROP POLICY IF EXISTS cc_monthly_financials_all ON public.cc_monthly_financials;
CREATE POLICY cc_monthly_financials_all ON public.cc_monthly_financials FOR ALL TO authenticated
  USING (cc_private.is_manager_of(project)) WITH CHECK (cc_private.is_manager_of(project));

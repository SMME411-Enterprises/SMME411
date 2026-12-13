-- supabase/migrations/491_drop_dead_command_centre_schema.sql
--
-- Drops the dedicated Command Centre schema from migration
-- 400_command_centre.sql: cc_projects, cc_tasks, cc_team_members,
-- cc_activity, cc_files, cc_strategy, cc_predictions. A full-scale audit
-- confirmed zero real callers anywhere in this repo (src/, backend/,
-- tests/) -- no browser-side query, no server-side query, no test. The
-- real Command Centre UI (src/components/command-centre/) never reads or
-- writes any of these tables; its tabs either call real, unrelated
-- backend routes (business-advisor.js, onboarding.js, coach endpoints,
-- command-centre.js's own unrelated admin-ops routes) or hold their state
-- in plain client-side React state with no persistence at all. Same
-- dead-schema pattern as 487/488.
--
-- cc_projects is dropped with CASCADE: the other six tables each carry
-- an `project_id UUID ... REFERENCES cc_projects(id) ON DELETE CASCADE`
-- FK, so dropping it removes them all in one statement.

DROP TABLE IF EXISTS cc_projects CASCADE;

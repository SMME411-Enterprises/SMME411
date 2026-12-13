-- supabase/migrations/493_drop_remaining_command_centre_tables.sql
--
-- Completes the dead Command Centre schema drop started in
-- 491_drop_dead_command_centre_schema.sql. DROP TABLE ... CASCADE on
-- cc_projects only cascaded the FK constraints these six tables held
-- against it, not the tables themselves -- they survived 491 and need
-- dropping directly. Same zero-real-callers finding as 491.

DROP TABLE IF EXISTS cc_tasks CASCADE;
DROP TABLE IF EXISTS cc_team_members CASCADE;
DROP TABLE IF EXISTS cc_activity CASCADE;
DROP TABLE IF EXISTS cc_files CASCADE;
DROP TABLE IF EXISTS cc_strategy CASCADE;
DROP TABLE IF EXISTS cc_predictions CASCADE;

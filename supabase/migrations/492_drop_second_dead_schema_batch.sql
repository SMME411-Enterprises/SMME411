-- supabase/migrations/492_drop_second_dead_schema_batch.sql
--
-- Second dead-schema batch from the wholesale audit's migrations pass.
-- Every table below was confirmed via full-repo grep (src/, backend/,
-- tests/) to have zero real readers or writers -- no frontend query, no
-- backend route, no cron job, no test. Same dead-schema pattern as
-- 487/488/491.
--
-- Cluster 1: migration 105_complete_platform.sql's workflow-automation
-- schema. workflows/workflow_step_status/automations/automation_logs
-- back an "automation" subsystem with no real caller; partners/
-- api_requests/copilot_interactions/intelligence_reports are likewise
-- orphaned tables from the same migration.
DROP TABLE IF EXISTS workflow_step_status CASCADE;
DROP TABLE IF EXISTS workflows CASCADE;
DROP TABLE IF EXISTS automation_logs CASCADE;
DROP TABLE IF EXISTS automations CASCADE;
DROP TABLE IF EXISTS api_requests CASCADE;
DROP TABLE IF EXISTS copilot_interactions CASCADE;
DROP TABLE IF EXISTS intelligence_reports CASCADE;
DROP TABLE IF EXISTS partners CASCADE;

-- Cluster 2: migration 102's workflow_instances -- same dead automation
-- subsystem, no real caller.
DROP TABLE IF EXISTS workflow_instances CASCADE;

-- Cluster 3: scattered zero-caller tables found across the remaining
-- migrations audit. data_breaches is deliberately excluded -- migration
-- 486 this session repointed its FK on purpose; it is intentional
-- dormant schema, not a fabricated/dead table.
DROP TABLE IF EXISTS verification_templates CASCADE;
DROP TABLE IF EXISTS tenants CASCADE;
DROP TABLE IF EXISTS predictive_recommendations CASCADE;
DROP TABLE IF EXISTS agent_interactions CASCADE;
DROP TABLE IF EXISTS agent_performance CASCADE;
DROP TABLE IF EXISTS award_sponsors CASCADE;
DROP TABLE IF EXISTS award_years CASCADE;
DROP TABLE IF EXISTS bank_statement_verifications CASCADE;
DROP TABLE IF EXISTS bank_transactions CASCADE;
DROP TABLE IF EXISTS bank_verification_logs CASCADE;
DROP TABLE IF EXISTS bank_verification_requests CASCADE;
DROP TABLE IF EXISTS certificate_renewals CASCADE;
DROP TABLE IF EXISTS certificate_verification_logs CASCADE;
DROP TABLE IF EXISTS compliance_records CASCADE;
DROP TABLE IF EXISTS daily_action_feeds CASCADE;
DROP TABLE IF EXISTS directory_categories CASCADE;
DROP TABLE IF EXISTS directory_search_logs CASCADE;
DROP TABLE IF EXISTS gemini_qa CASCADE;
DROP TABLE IF EXISTS gemini_searches CASCADE;
DROP TABLE IF EXISTS impact_warehouse_logs CASCADE;
DROP TABLE IF EXISTS processed_webhook_events CASCADE;
DROP TABLE IF EXISTS trust_score_snapshots CASCADE;

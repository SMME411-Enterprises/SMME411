-- supabase/migrations/487_drop_dead_event_recommendation_intelligence_schema.sql
--
-- Drops three tables created in an earlier pass for features that were
-- never actually wired to any real application code, confirmed by a full
-- repo grep (zero references to any of these table names outside the
-- migrations themselves):
--
-- - domain_events / event_queue (101_events_db.sql): a generic
--   event-sourcing pair with no publisher, no subscriber, no caller
--   anywhere. A real, DIFFERENT event store already exists and is
--   actually used -- event_store / event_projections
--   (109_event_sourcing.sql), wired through src/lib/events/EventStore.ts
--   -> EventBus.ts -> src/lib/intelligence/event-tracker.ts, called from
--   real components (FundingReadinessDashboard, OnboardingWizard,
--   BusinessTimeline). That real pair is untouched by this migration.
-- - opportunities (104_recommendations_db.sql): a "dynamic opportunity
--   pool" table with zero real readers or writers anywhere in the app.
-- - intelligence_warehouse (106_intelligence_db.sql): a benchmarking/ML
--   table (growth/industry/revenue/compliance percentiles,
--   churn_probability, funding_likelihood, survival_probability) with
--   zero real readers or writers, and no real cross-business data
--   pipeline anywhere in this codebase that could honestly populate
--   predictive fields like these -- building against it would mean
--   fabricated numbers, not real intelligence.
--
-- Dropping dead schema rather than letting it accumulate, same approach
-- already taken with the orphaned voice-parser/bizstore edge functions.

BEGIN;

DROP TABLE IF EXISTS event_queue CASCADE;
DROP TABLE IF EXISTS domain_events CASCADE;
DROP TABLE IF EXISTS opportunities CASCADE;
DROP TABLE IF EXISTS intelligence_warehouse CASCADE;

COMMIT;

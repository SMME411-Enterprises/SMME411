-- supabase/migrations/459_seed_trust_score_rule.sql
--
-- One real seed rule for src/lib/rules/rules-engine.ts's first real
-- trigger point (backend/routes/business.js's POST /ledger, right after a
-- real trust-score update): flags when a business's trust score crosses
-- the real FUNDING_READY_SCORE threshold (src/lib/score/trustScale.ts)
-- and records a real business_events row for it.
INSERT INTO business_rules (id, ruleset_id, name, conditions, actions, priority)
VALUES (
  'rule-funding-ready-reached',
  'trust_score_updates',
  'Funding-ready threshold reached',
  '{"logic": "AND", "conditions": [{"field": "trust_score", "operator": "gte", "value": 700}]}'::jsonb,
  '[{"type": "record_event", "event_name": "Funding-Ready Threshold Reached", "event_category": "trust_score"}]'::jsonb,
  10
)
ON CONFLICT (id) DO NOTHING;

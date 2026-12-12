-- supabase/migrations/477_add_missing_fk_indexes.sql
--
-- Supabase's performance advisor (unindexed_foreign_keys) flagged 77
-- foreign keys with no covering index -- generated directly from a live
-- pg_constraint/pg_index query against the project, not guessed from
-- migration text. No correctness impact, but a real latency/lock-
-- contention risk on cascading deletes and joins once there's real
-- traffic volume. Plain (non-CONCURRENTLY) indexes are fine here: the
-- project has zero production traffic yet (confirmed by the advisor's
-- own unused_index finding showing 194 indexes with zero scans).

CREATE INDEX IF NOT EXISTS idx_agency_commission_payouts_confirmed_by ON public.agency_commission_payouts (confirmed_by);
CREATE INDEX IF NOT EXISTS idx_audit_logs_business_id ON public.audit_logs (business_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_business_id ON public.automation_logs (business_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_automation_id ON public.automation_logs (automation_id);
CREATE INDEX IF NOT EXISTS idx_bank_statement_verifications_verification_request_id ON public.bank_statement_verifications (verification_request_id);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_verification_request_id ON public.bank_transactions (verification_request_id);
CREATE INDEX IF NOT EXISTS idx_bank_verification_requests_tenant_id ON public.bank_verification_requests (tenant_id);
CREATE INDEX IF NOT EXISTS idx_bank_verification_requests_verified_by ON public.bank_verification_requests (verified_by);
CREATE INDEX IF NOT EXISTS idx_beneficial_declarations_declared_by ON public.beneficial_declarations (declared_by);
CREATE INDEX IF NOT EXISTS idx_beneficial_owners_declared_by ON public.beneficial_owners (declared_by);
CREATE INDEX IF NOT EXISTS idx_business_conversations_business_id ON public.business_conversations (business_id);
CREATE INDEX IF NOT EXISTS idx_business_directory_updated_by ON public.business_directory (updated_by);
CREATE INDEX IF NOT EXISTS idx_business_directory_created_by ON public.business_directory (created_by);
CREATE INDEX IF NOT EXISTS idx_business_events_tenant_id ON public.business_events (tenant_id);
CREATE INDEX IF NOT EXISTS idx_business_identities_identity_verified_by ON public.business_identities (identity_verified_by);
CREATE INDEX IF NOT EXISTS idx_business_referrals_referred_business_id ON public.business_referrals (referred_business_id);
CREATE INDEX IF NOT EXISTS idx_business_timeline_events_business_id ON public.business_timeline_events (business_id);
CREATE INDEX IF NOT EXISTS idx_businesses_onboarded_by_agent_id ON public.businesses (onboarded_by_agent_id);
CREATE INDEX IF NOT EXISTS idx_cc_activity_project_id ON public.cc_activity (project_id);
CREATE INDEX IF NOT EXISTS idx_cc_activity_user_id ON public.cc_activity (user_id);
CREATE INDEX IF NOT EXISTS idx_cc_files_uploaded_by ON public.cc_files (uploaded_by);
CREATE INDEX IF NOT EXISTS idx_cc_files_project_id ON public.cc_files (project_id);
CREATE INDEX IF NOT EXISTS idx_cc_predictions_project_id ON public.cc_predictions (project_id);
CREATE INDEX IF NOT EXISTS idx_cc_strategy_project_id ON public.cc_strategy (project_id);
CREATE INDEX IF NOT EXISTS idx_cc_tasks_project_id ON public.cc_tasks (project_id);
CREATE INDEX IF NOT EXISTS idx_cc_tasks_assignee_id ON public.cc_tasks (assignee_id);
CREATE INDEX IF NOT EXISTS idx_cc_team_members_user_id ON public.cc_team_members (user_id);
CREATE INDEX IF NOT EXISTS idx_certificate_verification_logs_certificate_id ON public.certificate_verification_logs (certificate_id);
CREATE INDEX IF NOT EXISTS idx_certification_requirements_business_id ON public.certification_requirements (business_id);
CREATE INDEX IF NOT EXISTS idx_compliance_records_business_id ON public.compliance_records (business_id);
CREATE INDEX IF NOT EXISTS idx_crm_quotes_contact_id ON public.crm_quotes (contact_id);
CREATE INDEX IF NOT EXISTS idx_daily_action_feeds_tenant_id ON public.daily_action_feeds (tenant_id);
CREATE INDEX IF NOT EXISTS idx_data_breaches_user_id ON public.data_breaches (user_id);
CREATE INDEX IF NOT EXISTS idx_directory_categories_parent_id ON public.directory_categories (parent_id);
CREATE INDEX IF NOT EXISTS idx_directory_search_logs_user_id ON public.directory_search_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_event_queue_event_id ON public.event_queue (event_id);
CREATE INDEX IF NOT EXISTS idx_fact_business_funding_funder_id ON public.fact_business_funding (funder_id);
CREATE INDEX IF NOT EXISTS idx_fact_business_funding_business_id ON public.fact_business_funding (business_id);
CREATE INDEX IF NOT EXISTS idx_fact_business_registrations_business_id ON public.fact_business_registrations (business_id);
CREATE INDEX IF NOT EXISTS idx_fact_compliance_completed_business_id ON public.fact_compliance_completed (business_id);
CREATE INDEX IF NOT EXISTS idx_fact_jobs_created_business_id ON public.fact_jobs_created (business_id);
CREATE INDEX IF NOT EXISTS idx_fact_sales_transactions_business_id ON public.fact_sales_transactions (business_id);
CREATE INDEX IF NOT EXISTS idx_forum_post_comments_business_id ON public.forum_post_comments (business_id);
CREATE INDEX IF NOT EXISTS idx_forum_post_votes_business_id ON public.forum_post_votes (business_id);
CREATE INDEX IF NOT EXISTS idx_intelligence_warehouse_business_id ON public.intelligence_warehouse (business_id);
CREATE INDEX IF NOT EXISTS idx_investor_commitments_confirmed_by ON public.investor_commitments (confirmed_by);
CREATE INDEX IF NOT EXISTS idx_licence_applications_decided_by ON public.licence_applications (decided_by);
CREATE INDEX IF NOT EXISTS idx_loan_disbursements_confirmed_by ON public.loan_disbursements (confirmed_by);
CREATE INDEX IF NOT EXISTS idx_loan_disbursements_funder_id ON public.loan_disbursements (funder_id);
CREATE INDEX IF NOT EXISTS idx_notifications_business_id ON public.notifications (business_id);
CREATE INDEX IF NOT EXISTS idx_partner_applications_reviewed_by ON public.partner_applications (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_partner_applications_created_partner_id ON public.partner_applications (created_partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_submitted_by ON public.partner_referrals (submitted_by);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_commission_payout_id ON public.partner_referrals (commission_payout_id);
CREATE INDEX IF NOT EXISTS idx_partner_referrals_verified_by ON public.partner_referrals (verified_by);
CREATE INDEX IF NOT EXISTS idx_predictive_recommendations_business_id ON public.predictive_recommendations (business_id);
CREATE INDEX IF NOT EXISTS idx_rule_audit_log_business_id ON public.rule_audit_log (business_id);
CREATE INDEX IF NOT EXISTS idx_sales_business_id ON public.sales (business_id);
CREATE INDEX IF NOT EXISTS idx_success_stories_business_id ON public.success_stories (business_id);
CREATE INDEX IF NOT EXISTS idx_supplier_bids_supplier_network_id ON public.supplier_bids (supplier_network_id);
CREATE INDEX IF NOT EXISTS idx_supplier_bids_business_id ON public.supplier_bids (business_id);
CREATE INDEX IF NOT EXISTS idx_supplier_network_supplier_id ON public.supplier_network (supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_promotions_supplier_id ON public.supplier_promotions (supplier_id);
CREATE INDEX IF NOT EXISTS idx_system_alerts_acknowledged_by ON public.system_alerts (acknowledged_by);
CREATE INDEX IF NOT EXISTS idx_trust_score_snapshots_business_id ON public.trust_score_snapshots (business_id);
CREATE INDEX IF NOT EXISTS idx_trust_stack_elements_category_id ON public.trust_stack_elements (category_id);
CREATE INDEX IF NOT EXISTS idx_verification_instances_dimension_id ON public.verification_instances (dimension_id);
CREATE INDEX IF NOT EXISTS idx_verification_instances_verified_by ON public.verification_instances (verified_by);
CREATE INDEX IF NOT EXISTS idx_verification_logs_request_id ON public.verification_logs (request_id);
CREATE INDEX IF NOT EXISTS idx_verification_requests_reviewed_by ON public.verification_requests (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_verification_requests_business_id ON public.verification_requests (business_id);
CREATE INDEX IF NOT EXISTS idx_verified_documents_business_id ON public.verified_documents (business_id);
CREATE INDEX IF NOT EXISTS idx_verified_documents_verification_request_id ON public.verified_documents (verification_request_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_business_id ON public.wallet_transactions (business_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_sessions_business_id ON public.whatsapp_sessions (business_id);
CREATE INDEX IF NOT EXISTS idx_white_label_instances_created_by ON public.white_label_instances (created_by);
CREATE INDEX IF NOT EXISTS idx_workflow_runs_definition_id ON public.workflow_runs (definition_id);

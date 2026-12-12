-- 76 of the 99 business_id -> businesses(id) foreign keys already use
-- ON DELETE CASCADE (the intended, documented pattern: these are all
-- business-owned child rows -- logs, analytics facts, session state --
-- that have no reason to survive their owning business's deletion). 23
-- were left on Postgres's implicit default, ON DELETE NO ACTION, with no
-- comment or migration note explaining a deliberate exception -- meaning
-- deleting a business would unpredictably fail with a FK violation
-- depending on which of these 23 incidental tables happened to have a row.
-- 2 further business_id FKs (investor_commitments, partner_referrals) use
-- ON DELETE SET NULL, which is a deliberate, different design (a
-- referral/commitment that can exist before or after its business
-- resolves) and is left untouched here.
--
-- All 23 are plain `FOREIGN KEY (business_id) REFERENCES businesses(id)`
-- with no other modifiers, so this is a uniform, mechanical change.
--
-- Verified after applying: 97 CASCADE + 2 SET NULL = 99, no NO ACTION left.
ALTER TABLE public.automation_logs DROP CONSTRAINT automation_logs_business_id_fkey;
ALTER TABLE public.automation_logs ADD CONSTRAINT automation_logs_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.business_directory DROP CONSTRAINT business_directory_business_id_fkey;
ALTER TABLE public.business_directory ADD CONSTRAINT business_directory_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.copilot_interactions DROP CONSTRAINT copilot_interactions_business_id_fkey;
ALTER TABLE public.copilot_interactions ADD CONSTRAINT copilot_interactions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.fact_business_funding DROP CONSTRAINT fact_business_funding_business_id_fkey;
ALTER TABLE public.fact_business_funding ADD CONSTRAINT fact_business_funding_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.fact_business_registrations DROP CONSTRAINT fact_business_registrations_business_id_fkey;
ALTER TABLE public.fact_business_registrations ADD CONSTRAINT fact_business_registrations_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.fact_compliance_completed DROP CONSTRAINT fact_compliance_completed_business_id_fkey;
ALTER TABLE public.fact_compliance_completed ADD CONSTRAINT fact_compliance_completed_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.fact_jobs_created DROP CONSTRAINT fact_jobs_created_business_id_fkey;
ALTER TABLE public.fact_jobs_created ADD CONSTRAINT fact_jobs_created_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.fact_sales_transactions DROP CONSTRAINT fact_sales_transactions_business_id_fkey;
ALTER TABLE public.fact_sales_transactions ADD CONSTRAINT fact_sales_transactions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.field_visit_logs DROP CONSTRAINT field_visit_logs_business_id_fkey;
ALTER TABLE public.field_visit_logs ADD CONSTRAINT field_visit_logs_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.gemini_indexed_files DROP CONSTRAINT gemini_indexed_files_business_id_fkey;
ALTER TABLE public.gemini_indexed_files ADD CONSTRAINT gemini_indexed_files_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.gemini_qa DROP CONSTRAINT gemini_qa_business_id_fkey;
ALTER TABLE public.gemini_qa ADD CONSTRAINT gemini_qa_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.gemini_searches DROP CONSTRAINT gemini_searches_business_id_fkey;
ALTER TABLE public.gemini_searches ADD CONSTRAINT gemini_searches_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.graph_nodes DROP CONSTRAINT graph_nodes_business_id_fkey;
ALTER TABLE public.graph_nodes ADD CONSTRAINT graph_nodes_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.intelligence_warehouse DROP CONSTRAINT intelligence_warehouse_business_id_fkey;
ALTER TABLE public.intelligence_warehouse ADD CONSTRAINT intelligence_warehouse_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.predictive_recommendations DROP CONSTRAINT predictive_recommendations_business_id_fkey;
ALTER TABLE public.predictive_recommendations ADD CONSTRAINT predictive_recommendations_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.product_intelligence DROP CONSTRAINT product_intelligence_business_id_fkey;
ALTER TABLE public.product_intelligence ADD CONSTRAINT product_intelligence_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.rule_audit_log DROP CONSTRAINT rule_audit_log_business_id_fkey;
ALTER TABLE public.rule_audit_log ADD CONSTRAINT rule_audit_log_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.success_stories DROP CONSTRAINT success_stories_business_id_fkey;
ALTER TABLE public.success_stories ADD CONSTRAINT success_stories_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.supplier_bids DROP CONSTRAINT supplier_bids_business_id_fkey;
ALTER TABLE public.supplier_bids ADD CONSTRAINT supplier_bids_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.trust_score_snapshots DROP CONSTRAINT trust_score_snapshots_business_id_fkey;
ALTER TABLE public.trust_score_snapshots ADD CONSTRAINT trust_score_snapshots_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.verification_instances DROP CONSTRAINT verification_instances_business_id_fkey;
ALTER TABLE public.verification_instances ADD CONSTRAINT verification_instances_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.whatsapp_sessions DROP CONSTRAINT whatsapp_sessions_business_id_fkey;
ALTER TABLE public.whatsapp_sessions ADD CONSTRAINT whatsapp_sessions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

ALTER TABLE public.workflow_instances DROP CONSTRAINT workflow_instances_business_id_fkey;
ALTER TABLE public.workflow_instances ADD CONSTRAINT workflow_instances_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;

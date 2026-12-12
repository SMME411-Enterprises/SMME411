-- supabase/migrations/464_disbursement_idempotency.sql
--
-- backend/routes/disbursements.js's POST /:applicationId/generate-batch
-- guards against a duplicate batch with a check-then-insert: it SELECTs for
-- an existing 'pending_confirmation'/'confirmed' row, then INSERTs a new one
-- if none is found. That's a classic TOCTOU race -- two concurrent calls for
-- the same application (an admin double-click, two admin tabs, or a client
-- retry after a timeout) can both pass the read check before either INSERT
-- lands, producing two distinct loan_disbursements rows for one application.
-- Each can then be /confirm'd independently with its own bank reference,
-- crediting businesses.funding_received and funder_profiles.total_disbursed
-- twice for a single real loan. 408_funding_real_tables_and_disbursement.sql
-- only created plain (non-unique) indexes, so nothing in the database
-- actually prevented this -- the application-level check was the only
-- guard, and an application-level check can never close a true race.
--
-- A partial unique index on application_id, excluding only 'cancelled' rows
-- (the sole non-terminal-active status besides 'pending_confirmation' and
-- 'confirmed' per the CHECK constraint in 408), makes "at most one active
-- disbursement per application" a real database invariant: the loser of a
-- concurrent insert race now gets a 23505 unique_violation instead of a
-- second row, which backend/routes/disbursements.js maps to the same 409
-- response it already returns for the (still useful, since it avoids
-- building a CSV batch unnecessarily) application-level pre-check.
CREATE UNIQUE INDEX IF NOT EXISTS idx_loan_disbursements_one_active_per_application
  ON loan_disbursements (application_id)
  WHERE status <> 'cancelled';

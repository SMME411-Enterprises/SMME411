-- Idempotency guard for the new funder-portfolio report cron job
-- (backend/lib/funder-portfolio-report.js, run by backend/routes/
-- scheduled-emails.js's POST /funder-portfolio-report), matching the
-- same claim-then-send pattern already used for
-- monthly_performance_reports_sent / certificate_expiry_reminders_sent
-- (450_cron_email_idempotency.sql) -- a retried or manually re-triggered
-- run must not re-send the same funder's report for the same period.

CREATE TABLE IF NOT EXISTS funder_portfolio_reports_sent (
  funder_id TEXT NOT NULL REFERENCES funder_profiles(id) ON DELETE CASCADE,
  period TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (funder_id, period)
);

ALTER TABLE funder_portfolio_reports_sent ENABLE ROW LEVEL SECURITY;

-- Written only by the service-role backend cron job above; no
-- client-facing role has any grant on it, so no policy admits anyone.

-- Idempotency guard for the investor-weekly-report cron job
-- (backend/lib/investor-weekly-report.js, run by backend/routes/
-- scheduled-emails.js's POST /investor-weekly-report), matching the same
-- claim-then-send pattern already used for funder_portfolio_reports_sent
-- (489_funder_portfolio_reports_sent.sql) / monthly_performance_reports_sent
-- / certificate_expiry_reminders_sent (450_cron_email_idempotency.sql) --
-- unlike those three sibling cron email jobs, this one had no dedup table
-- at all, so a retried curl call or a manually re-triggered run would
-- re-send that week's report to every subscriber a second time.

CREATE TABLE IF NOT EXISTS investor_weekly_reports_sent (
  email TEXT NOT NULL REFERENCES investor_report_subscriptions(email) ON DELETE CASCADE,
  week_ending TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (email, week_ending)
);

ALTER TABLE investor_weekly_reports_sent ENABLE ROW LEVEL SECURITY;

-- Written only by the service-role backend cron job above; no
-- client-facing role has any grant on it, so no policy admits anyone.

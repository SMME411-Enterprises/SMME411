-- Idempotency guards for two real, billed cron email jobs
-- (backend/lib/monthly-performance-reports.js and
-- backend/lib/certificate-expiry-reminders.js, both run by
-- backend/routes/scheduled-emails.js). Neither job tracked what it had
-- already sent, so a retried HTTP call (the cron script has no --max-time
-- on these curl invocations) or a manual re-trigger of the same endpoint
-- would re-send real emails to every recipient.
--
-- Each table is claimed with an INSERT before the matching email is
-- enqueued (same claim-then-send order as 449_profile_welcome_email_
-- tracking.sql's welcome_email_sent_at column). The primary key makes a
-- duplicate claim attempt fail with a unique-violation (23505) instead of
-- silently re-sending, and two concurrent runs can never both win the
-- claim for the same (business, period) / (certification, reminder day).

CREATE TABLE IF NOT EXISTS monthly_performance_reports_sent (
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  period TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (business_id, period)
);

CREATE TABLE IF NOT EXISTS certificate_expiry_reminders_sent (
  certification_id UUID NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
  reminder_days INTEGER NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (certification_id, reminder_days)
);

ALTER TABLE monthly_performance_reports_sent ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificate_expiry_reminders_sent ENABLE ROW LEVEL SECURITY;

-- Both tables are written only by the service-role backend cron jobs above;
-- no client-facing role has any grant on them, so no policy admits anyone.

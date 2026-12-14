// backend/lib/investor-weekly-report.js
//
// Real weekly job backing InvestorPitchHub.tsx's "Schedule Weekly Report"
// button (previously a disabled "Coming Soon" button wired to nothing --
// see docs/email_plan.md). Runs weekly (see backend/routes/
// scheduled-emails.js's POST /investor-weekly-report) against every
// active row in investor_report_subscriptions, using only real,
// already-tracked platform totals (businesses, certificate_audit_logs) --
// the same real counts GET /api/investor/platform-stats exposes, not an
// invented growth percentage.
import { supabase } from '../shared.js';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { logInfo, logWarn } from '../../src/lib/logger.js';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

async function computeWeeklyStats() {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - WEEK_MS);

  const [totalBusinesses, newBusinesses, totalCertifiedEvents, newCertifiedEvents] = await Promise.all([
    supabase.from('businesses').select('*', { count: 'exact', head: true }),
    supabase.from('businesses').select('*', { count: 'exact', head: true }).gte('created_at', weekAgo.toISOString()),
    supabase.from('certificate_audit_logs').select('*', { count: 'exact', head: true }),
    supabase.from('certificate_audit_logs').select('*', { count: 'exact', head: true }).gte('created_at', weekAgo.toISOString())
  ]);

  return {
    weekEnding: now.toISOString().split('T')[0],
    totalBusinesses: totalBusinesses.count ?? 0,
    newBusinessesThisWeek: newBusinesses.count ?? 0,
    totalCertifiedEvents: totalCertifiedEvents.count ?? 0,
    certifiedEventsThisWeek: newCertifiedEvents.count ?? 0
  };
}

export async function sendInvestorWeeklyReports() {
  const { data: subscribers, error } = await supabase
    .from('investor_report_subscriptions')
    .select('email, name')
    .eq('active', true);

  if (error) {
    logWarn('[InvestorWeeklyReport] Could not list subscribers:', error.message);
    return { sent: 0, checked: 0 };
  }

  if (!subscribers || subscribers.length === 0) {
    logInfo('[InvestorWeeklyReport] No active subscribers -- nothing to send.');
    return { sent: 0, checked: 0 };
  }

  const stats = await computeWeeklyStats();
  let sent = 0;

  for (const subscriber of subscribers) {
    try {
      // Claim this (email, week) pair before sending -- a retried curl
      // call, a manually re-triggered POST /investor-weekly-report, or a
      // GitHub Actions "re-run failed job" on the investor-weekly-report
      // matrix task must not re-send the same week's report twice.
      const { error: claimError } = await supabase
        .from('investor_weekly_reports_sent')
        .insert({ email: subscriber.email, week_ending: stats.weekEnding });
      if (claimError) {
        if (claimError.code !== '23505') {
          logWarn(`[InvestorWeeklyReport] Could not claim send for ${subscriber.email}:`, claimError.message);
        }
        continue;
      }

      await emailQueue.enqueue({
        to: subscriber.email,
        subject: `Your Weekly SMME411 Platform Report -- ${stats.weekEnding}`,
        html: emailTemplates.investorWeeklyReport(subscriber.name, stats),
        from: defaultFrom,
        isMarketing: true
      });
      sent++;
    } catch (err) {
      logWarn(`[InvestorWeeklyReport] Failed to send report to ${subscriber.email}:`, err.message);
    }
  }

  logInfo(`[InvestorWeeklyReport] Checked ${subscribers.length} subscriber(s), sent ${sent} report(s) for week ending ${stats.weekEnding}.`);
  return { sent, checked: subscribers.length };
}

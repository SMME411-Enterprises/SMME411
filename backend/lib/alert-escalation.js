// backend/lib/alert-escalation.js
//
// AlertSystem.sendAlert() (src/lib/alerts.ts) already tries Slack/Twilio
// when those secrets are configured -- but an infrastructure audit found
// SLACK_WEBHOOK_URL/ON_CALL_PHONE/TWILIO_* were never documented anywhere
// in docs/deployment.md, so in the real deployment today none of them are
// set. A 'critical' alert's only real trace right now is a system_alerts
// row an admin would have to think to check (OpsConsole's System Alerts
// Feed, src/components/admin/ops-console/OverviewTab.tsx). This is the
// real escalation path: run on a schedule (see backend/routes/scheduled-
// emails.js's /alert-escalation, backend/cron/activate-cron-jobs.sh), find
// every critical alert that's sat unacknowledged past the threshold, and
// email a real person via the emailQueue infrastructure that's already
// wired and working in this codebase -- no new third-party account needed,
// unlike Slack/Twilio. escalated_at (505_system_alerts_escalation.sql)
// is set once an alert is emailed so it's never re-sent on every run.
import { supabase } from '../shared.js';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { logInfo, logWarn } from '../../src/lib/logger.js';

const ESCALATION_THRESHOLD_MINUTES = 15;
const PAGE_SIZE = 100;

export async function escalateUnacknowledgedAlerts() {
  const escalationEmail = process.env.ALERT_ESCALATION_EMAIL;
  if (!escalationEmail) {
    logInfo('[AlertEscalation] ALERT_ESCALATION_EMAIL is not configured -- skipping (no real recipient to email).');
    return { escalated: 0, skipped: true };
  }

  const cutoff = new Date(Date.now() - ESCALATION_THRESHOLD_MINUTES * 60 * 1000).toISOString();

  const { data: alerts, error } = await supabase
    .from('system_alerts')
    .select('id, level, title, data, created_at')
    .eq('level', 'critical')
    .eq('acknowledged', false)
    .is('escalated_at', null)
    .lte('created_at', cutoff)
    .order('created_at', { ascending: true })
    .limit(PAGE_SIZE);

  if (error) {
    logWarn('[AlertEscalation] Failed to query unacknowledged alerts:', error.message);
    return { escalated: 0, skipped: false, error: error.message };
  }

  if (!alerts || alerts.length === 0) {
    return { escalated: 0, skipped: false };
  }

  let escalated = 0;
  for (const alert of alerts) {
    const ageMinutes = Math.round((Date.now() - new Date(alert.created_at).getTime()) / 60000);
    try {
      await emailQueue.enqueue({
        to: escalationEmail,
        subject: `[SMME411] Unacknowledged critical alert: ${alert.title}`,
        html: emailTemplates.systemAlertEscalation(alert.level, alert.title, ageMinutes),
        from: defaultFrom,
      });

      const { error: updateError } = await supabase
        .from('system_alerts')
        .update({ escalated_at: new Date().toISOString() })
        .eq('id', alert.id);

      if (updateError) {
        logWarn(`[AlertEscalation] Emailed alert ${alert.id} but failed to mark it escalated:`, updateError.message);
      } else {
        escalated++;
      }
    } catch (err) {
      logWarn(`[AlertEscalation] Failed to escalate alert ${alert.id}:`, err.message);
    }
  }

  return { escalated, skipped: false };
}

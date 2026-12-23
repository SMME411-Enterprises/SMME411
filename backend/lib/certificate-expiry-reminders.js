// backend/lib/certificate-expiry-reminders.js
//
// complianceAlert (backend/config/email-templates.js) was built but never
// called -- docs/email_plan.md Phase 5.1 found no real expiry/compliance-
// deadline detection mechanism anywhere in this codebase (a previous
// attempt, 201_certificate_expiry.sql's renewal-tracking columns/table,
// was dropped in 445_drop_dead_certificate_renewal_system.sql for being
// completely unreachable dead code). This is the real mechanism: the
// `certifications` table (backend/routes/certificates.js's real,
// Payfast-integrated certification system) already carries a genuine
// `expiry_date` that nothing has ever proactively checked. Sends a
// reminder at exactly 30, 14 and 7 days before expiry -- run once daily
// by backend/routes/scheduled-emails.js's POST /certificate-expiry-
// reminders. certificate_expiry_reminders_sent (450_cron_email_
// idempotency.sql) claims each (certification, reminder day) pair before
// sending, so a retried or manually re-triggered run never double-sends
// the same reminder.
import { supabase } from '../shared.js';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { certificationLevels } from '../../src/lib/certificates/CertificationLevels.js';
import { logInfo, logWarn } from '../../src/lib/logger.js';
import { quietAIEngine } from '../../src/lib/ai/quiet-ai-engine.js';

const REMINDER_DAYS = [30, 14, 7];
const PAGE_SIZE = 1000;

function levelDisplayName(level) {
  return certificationLevels.find((l) => l.level === level)?.name || level;
}

// PostgREST silently caps an unbounded .select() at 1000 rows with no
// error -- past 1000 certifications expiring within the reminder window,
// this would quietly skip every one past the first page with no sign
// anything was wrong. Same fix as backend/lib/monthly-performance-
// reports.js's fetchAllBusinesses().
async function fetchAllExpiring(today, horizon) {
  const rows = [];
  for (let page = 0; ; page++) {
    const from = page * PAGE_SIZE;
    const { data, error } = await supabase
      .from('certifications')
      .select('id, business_id, level, expiry_date')
      .eq('status', 'active')
      .gte('expiry_date', today.toISOString().slice(0, 10))
      .lte('expiry_date', horizon.toISOString().slice(0, 10))
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}

export async function sendCertificateExpiryReminders() {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const horizon = new Date(today);
  horizon.setUTCDate(horizon.getUTCDate() + Math.max(...REMINDER_DAYS));

  let expiring;
  try {
    expiring = await fetchAllExpiring(today, horizon);
  } catch (error) {
    logWarn('[CertExpiry] Could not query expiring certifications:', error.message);
    return { sent: 0, checked: 0 };
  }

  let sent = 0;
  for (const cert of expiring || []) {
    const expiryDate = new Date(`${cert.expiry_date}T00:00:00Z`);
    const daysRemaining = Math.round((expiryDate.getTime() - today.getTime()) / 86400000);
    if (!REMINDER_DAYS.includes(daysRemaining)) continue;

    try {
      // `businesses` has no `name` or `email` column anywhere in
      // supabase/migrations/*.sql (only `business_name` and `user_id` are
      // real, confirmed live against the actual Supabase schema) --
      // selecting either of the first two made PostgREST reject this
      // whole query against a real Supabase project, so `business` came
      // back null/undefined and this reminder silently never sent.
      // Select only columns that actually exist, and check `error`
      // explicitly (a real PostgREST error must be visible, not just
      // swallowed by a falsy `business`).
      const { data: business, error: businessErr } = await supabase
        .from('businesses')
        .select('business_name, user_id')
        .eq('id', cert.business_id)
        .maybeSingle();

      if (businessErr) {
        logWarn(`[CertExpiry] Could not look up business ${cert.business_id} for expiry reminder:`, businessErr.message);
        continue;
      }
      if (!business) continue;

      // No real email column exists on `businesses` (see above) -- the
      // only real source of a recipient address is the owning Supabase
      // Auth user's own account email.
      let recipientEmail = business.email;
      if (!recipientEmail && business.user_id && typeof supabase?.auth?.admin?.getUserById === 'function') {
        try {
          const { data: userData } = await supabase.auth.admin.getUserById(business.user_id);
          recipientEmail = userData?.user?.email;
        } catch (err) {
          logWarn('[CertExpiry] Could not resolve owner email:', err.message);
        }
      }
      if (!recipientEmail) continue;

      // Claim this (certification, reminder day) pair before sending -- a
      // retried or manually re-triggered run of this job must not re-send
      // the same reminder.
      const { error: claimError } = await supabase
        .from('certificate_expiry_reminders_sent')
        .insert({ certification_id: cert.id, reminder_days: daysRemaining });
      if (claimError) {
        if (claimError.code !== '23505') {
          logWarn(`[CertExpiry] Could not claim reminder for certification ${cert.id}:`, claimError.message);
        }
        continue;
      }

      const displayName = business.business_name || 'your business';
      const levelName = levelDisplayName(cert.level);
      await emailQueue.enqueue({
        to: recipientEmail,
        subject: `Action needed: your ${levelName} Certificate expires in ${daysRemaining} days`,
        html: emailTemplates.complianceAlert(displayName, `${levelName} Certificate -- renews in ${daysRemaining} days`),
        from: defaultFrom
      });
      sent++;

      // At 7 days out this is genuinely urgent (the certificate lapses
      // within a week) -- also raise it as a real in-app notification via
      // QuietAIEngine, which decides whether to actually deliver it
      // against this business's own quiet hours/daily cap/cooldown rather
      // than just unconditionally inserting a row. The email above already
      // goes out regardless; this is an additional, rate-limited in-app
      // channel for the most urgent tier only.
      if (daysRemaining === 7) {
        try {
          await quietAIEngine.notifyIfAppropriate(cert.business_id, {
            type: 'certificate_expiry',
            message: `Your ${levelName} Certificate expires in ${daysRemaining} days. Renew now to keep your verified status active.`,
            urgency: 'critical'
          });
        } catch (err) {
          logWarn(`[CertExpiry] QuietAIEngine notification failed for certification ${cert.id}:`, err.message);
        }
      }
    } catch (err) {
      logWarn(`[CertExpiry] Failed to send reminder for certification ${cert.id}:`, err.message);
    }
  }

  logInfo(`[CertExpiry] Checked ${expiring?.length || 0} expiring certification(s), sent ${sent} reminder(s).`);
  return { sent, checked: expiring?.length || 0 };
}

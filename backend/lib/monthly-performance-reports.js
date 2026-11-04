// backend/lib/monthly-performance-reports.js
//
// monthlyPerformance (backend/config/email-templates.js) was built but
// never called by any real monthly job -- docs/email_plan.md Phase 5.1.
// This is that job: run once a month (1st, see backend/routes/
// scheduled-emails.js's POST /monthly-performance-reports) against every
// business with a resolvable email, using only real, already-tracked
// data -- the real trust score (trust_score_history), the real
// employee_count column, and real CRM contact counts
// (crm_contacts.type) for "customers"/"suppliers". There is no tracked
// "supplier"/"customer" count anywhere else in this codebase; a business
// that has never used the CRM feature honestly gets 0 for both rather
// than an invented number.
import { supabase } from '../shared.js';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { logInfo, logWarn } from '../../src/lib/logger.js';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function previousMonthLabel() {
  const now = new Date();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return `${MONTH_NAMES[prev.getUTCMonth()]} ${prev.getUTCFullYear()}`;
}

async function resolveRecipientEmail(business) {
  if (business.email) return business.email;
  if (business.user_id && typeof supabase?.auth?.admin?.getUserById === 'function') {
    try {
      const { data: userData } = await supabase.auth.admin.getUserById(business.user_id);
      return userData?.user?.email || null;
    } catch (err) {
      logWarn('[MonthlyReport] Could not resolve owner email:', err.message);
    }
  }
  return null;
}

async function contactCount(businessId, types) {
  const { count, error } = await supabase
    .from('crm_contacts')
    .select('id', { count: 'exact', head: true })
    .eq('business_id', businessId)
    .in('type', types);
  if (error) {
    logWarn('[MonthlyReport] Could not count crm_contacts:', error.message);
    return 0;
  }
  return count || 0;
}

async function latestTrustScore(businessId) {
  const { data } = await supabase
    .from('trust_score_history')
    .select('overall_score, level')
    .eq('business_id', businessId)
    .order('calculated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { current: data.overall_score, level: data.level } : { current: 0, level: 'BRONZE' };
}

export async function sendMonthlyPerformanceReports() {
  const { data: businesses, error } = await supabase
    .from('businesses')
    .select('id, name, business_name, email, user_id, employee_count')
    .is('deleted_at', null);

  if (error) {
    logWarn('[MonthlyReport] Could not list businesses:', error.message);
    return { sent: 0, checked: 0 };
  }

  const period = previousMonthLabel();
  let sent = 0;

  for (const business of businesses || []) {
    try {
      const recipientEmail = await resolveRecipientEmail(business);
      if (!recipientEmail) continue;

      const [trustScore, customers, suppliers] = await Promise.all([
        latestTrustScore(business.id),
        contactCount(business.id, ['retail_customer', 'wholesale_client']),
        contactCount(business.id, ['supplier'])
      ]);

      const displayName = business.name || business.business_name || 'your business';
      await emailQueue.enqueue({
        to: recipientEmail,
        subject: `Your ${period} SMME411 Performance Report`,
        html: emailTemplates.monthlyPerformance(displayName, {
          period,
          trustScore,
          growth: {
            employees: business.employee_count ?? 0,
            customers,
            suppliers
          }
        }),
        from: defaultFrom,
        isMarketing: true
      });
      sent++;
    } catch (err) {
      logWarn(`[MonthlyReport] Failed to send report for business ${business.id}:`, err.message);
    }
  }

  logInfo(`[MonthlyReport] Checked ${businesses?.length || 0} business(es), sent ${sent} report(s) for ${period}.`);
  return { sent, checked: businesses?.length || 0 };
}

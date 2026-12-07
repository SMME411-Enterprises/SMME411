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

const PAGE_SIZE = 1000;

// PostgREST silently caps an unbounded .select() at 1000 rows with no
// error, so a plain query here would quietly skip every business past
// the first page once the table grows past that -- paginate explicitly.
async function fetchAllBusinesses() {
  const businesses = [];
  for (let page = 0; ; page++) {
    const from = page * PAGE_SIZE;
    // `businesses` has no `name` or `email` column anywhere in
    // supabase/migrations/*.sql (only `business_name`, `user_id` and
    // `employee_count` are real, confirmed live against the actual
    // Supabase schema) -- selecting either of the first two made
    // PostgREST reject this whole query against a real Supabase project,
    // so this threw on every single run and the monthly job silently sent
    // nothing every month (the outer catch below just logs a warning and
    // returns `{sent: 0, checked: 0}`). Select only columns that actually
    // exist.
    const { data, error } = await supabase
      .from('businesses')
      .select('id, business_name, user_id, employee_count')
      .is('deleted_at', null)
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    businesses.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return businesses;
}

export async function sendMonthlyPerformanceReports() {
  let businesses;
  try {
    businesses = await fetchAllBusinesses();
  } catch (error) {
    logWarn('[MonthlyReport] Could not list businesses:', error.message);
    return { sent: 0, checked: 0 };
  }

  const period = previousMonthLabel();
  let sent = 0;

  for (const business of businesses || []) {
    try {
      const recipientEmail = await resolveRecipientEmail(business);
      if (!recipientEmail) continue;

      // Claim this (business, period) pair before sending -- a retried or
      // manually re-triggered run of this job must not re-send the same
      // report. The table's primary key makes a duplicate claim fail with
      // a unique-violation instead of silently sending twice.
      const { error: claimError } = await supabase
        .from('monthly_performance_reports_sent')
        .insert({ business_id: business.id, period });
      if (claimError) {
        if (claimError.code !== '23505') {
          logWarn(`[MonthlyReport] Could not claim send for business ${business.id}:`, claimError.message);
        }
        continue;
      }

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

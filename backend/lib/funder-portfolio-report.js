// backend/lib/funder-portfolio-report.js
//
// Real monthly job for funder_profiles, matching the convention of
// backend/lib/monthly-performance-reports.js (claim-then-send dedup,
// same cadence) and backend/lib/investor-weekly-report.js (compute real
// counts at send time rather than trusting a cached counter). Run
// against POST /api/scheduled-emails/funder-portfolio-report.
//
// A municipality-portfolio equivalent was considered alongside this, but
// is not buildable honestly today: there is no real municipality
// identity (MunicipalIntegration's municipalities are a hardcoded
// 5-entry reference list with no contact email), no real municipal
// official account, and no real business-to-municipality linkage
// (MunicipalityOS.tsx's own disclosure: "no real municipality/ward
// column anywhere on businesses yet"). Sending a report would mean
// inventing a recipient, a business-to-municipality mapping, or both.
import { supabase } from '../shared.js';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { logInfo, logWarn } from '../../src/lib/logger.js';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function previousMonthRange() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return {
    start,
    end,
    label: `${MONTH_NAMES[start.getUTCMonth()]} ${start.getUTCFullYear()}`
  };
}

// Average days between an application's submission and its funder
// decision, computed only from applications that actually have a real
// decisionDate (set by backend/routes/funders.js's /applications/:id/review
// route) -- never defaulted or estimated for applications still pending.
function averageDecisionDays(applications) {
  const decided = applications.filter(a => a.funder_decision?.decisionDate && a.created_at);
  if (decided.length === 0) return null;

  const totalDays = decided.reduce((sum, a) => {
    const created = new Date(a.created_at).getTime();
    const decidedAt = new Date(a.funder_decision.decisionDate).getTime();
    if (!Number.isFinite(created) || !Number.isFinite(decidedAt)) return sum;
    return sum + Math.max(0, (decidedAt - created) / (1000 * 60 * 60 * 24));
  }, 0);

  return Math.round((totalDays / decided.length) * 10) / 10;
}

async function computePortfolioStats(funderId, period) {
  const { data, error } = await supabase
    .from('funding_applications')
    .select('amount, status, created_at, funder_decision')
    .eq('funder_id', funderId);

  if (error) {
    logWarn(`[FunderPortfolioReport] Could not load applications for funder ${funderId}:`, error.message);
    return null;
  }

  const applications = data || [];
  const disbursed = applications.filter(a => a.status === 'disbursed');
  const approved = applications.filter(a => a.status === 'approved' || a.status === 'disbursed');
  const pending = applications.filter(a => a.status === 'pending');
  const rejected = applications.filter(a => a.status === 'rejected');
  const newThisPeriod = applications.filter(a => {
    const createdAt = new Date(a.created_at);
    return createdAt >= period.start && createdAt < period.end;
  });

  return {
    period: period.label,
    totalApplications: applications.length,
    newApplicationsThisPeriod: newThisPeriod.length,
    approvedCount: approved.length,
    disbursedCount: disbursed.length,
    pendingCount: pending.length,
    rejectedCount: rejected.length,
    totalDisbursed: disbursed.reduce((sum, a) => sum + (Number(a.amount) || 0), 0),
    totalApprovedAmount: approved.reduce((sum, a) => sum + (Number(a.amount) || 0), 0),
    totalPendingAmount: pending.reduce((sum, a) => sum + (Number(a.amount) || 0), 0),
    avgDecisionDays: averageDecisionDays(applications)
  };
}

export async function sendFunderPortfolioReports() {
  const { data: funders, error } = await supabase
    .from('funder_profiles')
    .select('id, name, email')
    .eq('subscription_active', true)
    .not('email', 'is', null);

  if (error) {
    logWarn('[FunderPortfolioReport] Could not list funders:', error.message);
    return { sent: 0, checked: 0 };
  }

  if (!funders || funders.length === 0) {
    logInfo('[FunderPortfolioReport] No active, emailable funders -- nothing to send.');
    return { sent: 0, checked: 0 };
  }

  const period = previousMonthRange();
  let sent = 0;

  for (const funder of funders) {
    try {
      if (!funder.email) continue;

      // Claim this (funder, period) pair before sending -- a retried or
      // manually re-triggered run must not re-send the same report.
      const { error: claimError } = await supabase
        .from('funder_portfolio_reports_sent')
        .insert({ funder_id: funder.id, period: period.label });
      if (claimError) {
        if (claimError.code !== '23505') {
          logWarn(`[FunderPortfolioReport] Could not claim send for funder ${funder.id}:`, claimError.message);
        }
        continue;
      }

      const stats = await computePortfolioStats(funder.id, period);
      if (!stats) continue;

      await emailQueue.enqueue({
        to: funder.email,
        subject: `Your ${period.label} SMME411 Portfolio Report`,
        html: emailTemplates.funderPortfolioReport(funder.name, stats),
        from: defaultFrom,
        isMarketing: true
      });
      sent++;
    } catch (err) {
      logWarn(`[FunderPortfolioReport] Failed to send report for funder ${funder.id}:`, err.message);
    }
  }

  logInfo(`[FunderPortfolioReport] Checked ${funders.length} funder(s), sent ${sent} report(s) for ${period.label}.`);
  return { sent, checked: funders.length };
}

// backend/lib/business-metrics.js
//
// Single source of real, computed SMME411-the-company metrics -- shared by
// GET /api/command-centre/metrics (the founder's own dashboard, which
// previously hardcoded invented numbers like "MRR: R125500" and "412
// businesses" regardless of what the real database held) and the Business
// Advisor (backend/lib/business-advisor.js), which needs real figures to
// reason over rather than inventing its own. Every field here is either a
// real query result or explicitly 0/null when nothing has happened yet --
// never a plausible-looking placeholder.
import { supabase } from '../shared.js';
import { impactWarehouse } from '../../src/lib/warehouse/ImpactWarehouse.ts';
import { logWarn } from '../../src/lib/logger.js';

async function countBusinesses() {
  const result = { total: 0, newLast7Days: 0, newLast30Days: 0 };
  try {
    const { count: total } = await supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null);
    result.total = total || 0;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { count: new7 } = await supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null)
      .gte('created_at', sevenDaysAgo);
    result.newLast7Days = new7 || 0;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { count: new30 } = await supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null)
      .gte('created_at', thirtyDaysAgo);
    result.newLast30Days = new30 || 0;
  } catch (err) {
    logWarn('[BusinessMetrics] Failed to count businesses:', err.message);
  }
  return result;
}

async function sumCertificateRevenue() {
  try {
    const { data, error } = await supabase
      .from('certificate_purchases')
      .select('amount')
      .eq('status', 'completed');
    if (error) throw error;
    return (data || []).reduce((sum, row) => sum + Number(row.amount || 0), 0);
  } catch (err) {
    logWarn('[BusinessMetrics] Failed to sum certificate revenue:', err.message);
    return 0;
  }
}

async function sumSponsorRevenue() {
  try {
    const { data, error } = await supabase
      .from('sponsor_listings')
      .select('fee_paid')
      .eq('payment_confirmed', true);
    if (error) throw error;
    return (data || []).reduce((sum, row) => sum + Number(row.fee_paid || 0), 0);
  } catch (err) {
    logWarn('[BusinessMetrics] Failed to sum sponsor revenue:', err.message);
    return 0;
  }
}

async function trustScoreDistribution() {
  // Buckets match the real 0-1000 tier scale (src/lib/score/trustScale.ts),
  // not the legacy 0-100 scale this session already unified away from.
  const buckets = { bronze: 0, silver: 0, gold: 0, platinum: 0, diamond: 0 };
  try {
    const { data, error } = await supabase
      .from('businesses')
      .select('trust_score')
      .is('deleted_at', null);
    if (error) throw error;
    for (const row of data || []) {
      const s = Number(row.trust_score) || 0;
      if (s >= 950) buckets.diamond++;
      else if (s >= 850) buckets.platinum++;
      else if (s >= 750) buckets.gold++;
      else if (s >= 600) buckets.silver++;
      else buckets.bronze++;
    }
  } catch (err) {
    logWarn('[BusinessMetrics] Failed to compute trust score distribution:', err.message);
  }
  return buckets;
}

/**
 * Real, computed metrics for SMME411 as a company -- used by the founder's
 * own Command Centre dashboard and the Business Advisor's prompts. Nothing
 * here is invented: a metric this platform cannot yet actually measure
 * (e.g. real-time daily active sessions -- no analytics/session-tracking
 * table exists in this codebase yet) is reported as such explicitly,
 * rather than silently papered over with a plausible-looking number.
 */
export async function gatherFounderMetrics() {
  const [businesses, certificateRevenue, sponsorRevenue, trustDistribution, impactEvidence] = await Promise.all([
    countBusinesses(),
    sumCertificateRevenue(),
    sumSponsorRevenue(),
    trustScoreDistribution(),
    impactWarehouse.getInvestorEvidence().catch((err) => {
      logWarn('[BusinessMetrics] Failed to load impact warehouse evidence:', err.message);
      return null;
    })
  ]);

  const totalRevenue = certificateRevenue + sponsorRevenue;

  return {
    generatedAt: new Date().toISOString(),
    businesses,
    revenue: {
      certificates: certificateRevenue,
      sponsorListings: sponsorRevenue,
      total: totalRevenue,
      currency: 'ZAR'
    },
    trustScoreDistribution: trustDistribution,
    fundingUnlocked: impactEvidence?.total_funding_unlocked ?? 0,
    businessesFunded: impactEvidence?.businesses_funded ?? 0,
    jobsCreated: impactEvidence?.jobs_created ?? 0,
    complianceAchieved: impactEvidence?.compliance_achieved ?? 0,
    // No session/analytics tracking table exists yet, so there is no real
    // measurement of day-to-day active usage -- only how many businesses
    // have signed up. Reported honestly as null rather than inventing a
    // "daily active users" figure; the Business Advisor is told this
    // explicitly so it can reason about the gap instead of assuming data
    // that doesn't exist.
    dailyActiveUsers: null,
    dailyActiveUsersTrackingExists: false
  };
}

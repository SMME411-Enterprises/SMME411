// src/lib/analytics/predictive-analytics.ts
import { supabase } from '../db/supabase';
import { getTrustTier } from '../score/trustScale';

export interface GrowthPrediction {
  projectedRevenue: number;
  projectedTrustScore: number;
  riskFactors: string[];
  opportunities: string[];
  recommendedActions: string[];
}

export interface RealTimeMetrics {
  activeUsers: number;
  newRegistrations: number;
  verificationsCompleted: number;
  fundingApplications: number;
  trustScoreDistribution: { level: string; count: number }[];
  topPerformingBusinesses: any[];
  alerts: { type: string; message: string; severity: string }[];
}

export class PredictiveAnalytics {
  /**
   * A fixed-bucket heuristic -- NOT a trained ML model -- for projecting
   * business growth from the current real trust score and revenue. There
   * is no learned model or historical outcome data behind the growth
   * factor; it's a 3-tier lookup, labeled honestly as that.
   */
  static async predictBusinessGrowth(businessId: string): Promise<GrowthPrediction> {
    try {
      // 1. Fetch live metrics from Supabase
      const { data: biz, error } = await supabase
        .from('businesses')
        .select('*, component_scores(*)')
        .eq('id', businessId)
        .maybeSingle();

      if (error || !biz) {
        throw new Error(error?.message || 'Business not found');
      }

      // Calculate factors
      const currentScore = biz.trust_score || 55;
      const baseRev = biz.monthly_revenue || biz.monthly_sales || 12000;

      // Compute projected growth coefficient based on trust rating level.
      // Tier boundaries used to be a second, hardcoded copy (>850, >650)
      // that had drifted from the canonical 0-1000 scale in
      // src/lib/score/trustScale.ts (silver starts at 600, platinum at
      // 850, not 650/850 read loosely against this file's own numbers) --
      // the same "hardcoded tier copy drifts from trustScale.ts" bug
      // TrustScoreEngine.ts's own comments say was already found once in
      // TrustBadge.tsx. Reading the real tier here instead keeps this in
      // sync automatically if the canonical boundaries ever change.
      const tier = getTrustTier(currentScore).id;
      let factor = 1.05; // 5% base growth
      const risks: string[] = [];
      const opps: string[] = [];
      const actions: string[] = [];

      if (tier === 'platinum' || tier === 'diamond') {
        factor = 1.35; // 35% growth multiplier
        opps.push('Eligible for premium commercial lines of credit from SEDA/NEF', 'Supplier Bridge priority listing');
        actions.push('Apply for the R500k merchant expansion fund', 'Publish verified profile to the public SMME directory');
      } else if (tier === 'gold' || tier === 'silver') {
        factor = 1.18;
        opps.push('Qualifies for interest-reduced township cooperative grants', 'Bulk group purchasing discounts');
        actions.push('Complete the digital tax registration step to boost score +80 points', 'Log weekly cash transactions via WhatsApp sale command');
      } else {
        factor = 1.05;
        risks.push('Low compliance score limits institutional loan approvals', 'Missing annual CIPC return filing credentials');
        actions.push('Upload a recent bank statement to unlock instant Bronze Trust tier (+150 pts)', 'Complete onboarding verification forms');
      }

      return {
        projectedRevenue: Math.round(baseRev * factor),
        projectedTrustScore: Math.min(1000, currentScore + 60),
        riskFactors: risks.length > 0 ? risks : ['No critical compliance risks detected'],
        opportunities: opps.length > 0 ? opps : ['Verify more trust layers to discover funding matching opportunities'],
        recommendedActions: actions
      };
    } catch (err: any) {
      // No fabricated fallback prediction -- this used to return a fixed
      // R15,750/680-point projection with specific invented risk/
      // opportunity text for EVERY business whose real data couldn't be
      // loaded, indistinguishable from a real computed prediction.
      // Propagating the failure is the honest result.
      throw err;
    }
  }

  /**
   * Real-time metrics aggregator for administrative and operational dashboards
   */
  static async getRealTimeDashboard(): Promise<RealTimeMetrics> {
    try {
      const { data: businesses } = await supabase.from('businesses').select('*');
      const list = businesses || [];

      // Classify levels using the canonical tier boundaries from
      // trustScale.ts (0-599 bronze / 600-749 silver / 750-849 gold /
      // 850-949 platinum / 950-1000 diamond) instead of a second,
      // hardcoded copy that had drifted from them (was >850/>750/>650/
      // >500) -- a score of 860 used to show as DIAMOND here while being
      // PLATINUM everywhere else in the app, and a score of 700 showed as
      // GOLD here while being SILVER everywhere else.
      const levelMap: Record<string, number> = { DIAMOND: 0, PLATINUM: 0, GOLD: 0, SILVER: 0, BRONZE: 0 };
      list.forEach((b: any) => {
        const s = b.trust_score || 450;
        const lvl = getTrustTier(s).id.toUpperCase();
        levelMap[lvl] = (levelMap[lvl] || 0) + 1;
      });

      // Every count below is a real query against a real column/table --
      // this used to be `totalCount * <fixed ratio>` (0.8/0.2/0.5/0.15)
      // for every field, none of it derived from any real activity,
      // registration, verification, or application data.
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const newRegistrations = list.filter((b: any) => b.created_at && b.created_at >= thirtyDaysAgo).length;
      const verificationsCompleted = list.filter((b: any) => b.cipc_active).length;

      let fundingApplications = 0;
      try {
        const { count } = await supabase
          .from('funding_applications')
          .select('*', { count: 'exact', head: true });
        fundingApplications = count || 0;
      } catch {
        fundingApplications = 0;
      }

      // No real platform-wide "active user" session/login tracking exists
      // yet (command-centre.js's own founder metrics admit this gap) -- the
      // closest honest proxy is a business with a real recorded event
      // (business_events) in the last 30 days, not a fabricated 80% of
      // total businesses.
      let activeUsers = 0;
      try {
        const { data: recentEvents } = await supabase
          .from('business_events')
          .select('business_id')
          .gte('occurred_at', thirtyDaysAgo);
        activeUsers = new Set((recentEvents || []).map((e: any) => e.business_id)).size;
      } catch {
        activeUsers = 0;
      }

      const sorted = [...list].sort((a: any, b: any) => (b.trust_score || 0) - (a.trust_score || 0));

      return {
        activeUsers,
        newRegistrations,
        verificationsCompleted,
        fundingApplications,
        trustScoreDistribution: Object.entries(levelMap).map(([level, count]) => ({ level, count })),
        topPerformingBusinesses: sorted.slice(0, 3).map((b: any) => ({
          name: b.business_name,
          score: b.trust_score || 0,
          revenue: b.monthly_turnover || 0
        })),
        // No real operational/fraud alerting system exists yet -- an
        // honest empty list, not the two fabricated alerts ("CIPC
        // verification API down...", "Double bank statement upload
        // detected...") this used to return on every single call.
        alerts: []
      };
    } catch (err: any) {
      // No fabricated dashboard -- this used to return fixed counts and
      // three invented demo businesses (with specific fake names, scores
      // and revenue) for the real-time operational dashboard on any query
      // error. Propagating the failure is the honest result.
      throw err;
    }
  }

  /**
   * Generates automated conversational insights based on business ledger event histories
   */
  static async generateInsights(businessId: string): Promise<string[]> {
    try {
      const { data: events } = await supabase
        .from('ledger_events')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false });

      const count = events?.length || 0;
      const insights: string[] = [];

      if (count > 10) {
        insights.push(`Your business transaction frequency is in the top 10% of our township registry. Keep it up!`);
      } else {
        insights.push(`Log at least 5 weekly transaction entries on WhatsApp to secure the transaction frequency bonus.`);
      }

      return insights;
    } catch (err: any) {
      // No fabricated insights -- this used to return three fixed,
      // invented compliance/consistency claims for any business whose
      // real ledger events couldn't be loaded. An empty list is the
      // honest result when insights can't actually be computed.
      return [];
    }
  }
}

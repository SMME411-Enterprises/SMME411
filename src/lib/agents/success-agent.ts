// src/lib/agents/success-agent.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { TRUST_SCORE_BASELINE, FUNDING_READY_SCORE } from '../score/trustScale';

export interface MorningBrief {
  health: {
    score: number;
    change: number;
    components: {
      trust: number;
      financial: number;
      compliance: number;
    };
  };
  actions: string[];
  opportunities: string[];
  alerts: string[];
  recommendation: string;
}

export class EntrepreneurSuccessAgent {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Daily morning check
  async dailyMorningBrief(businessId: string): Promise<MorningBrief> {
    const [health, actions, opportunities, alerts] = await Promise.all([
      this.getBusinessHealth(businessId),
      this.getPriorityActions(businessId),
      this.getOpportunities(businessId),
      this.getAlerts(businessId),
    ]);

    return {
      health: {
        score: health.score,
        change: health.change,
        components: health.components,
      },
      actions: actions.slice(0, 5),
      opportunities: opportunities.slice(0, 3),
      alerts: alerts,
      recommendation: await this.generateRecommendation(businessId, health),
    };
  }

  // businesses.trust_score is a stale snapshot -- written once at
  // onboarding and ad hoc by kazang.js, never by TrustScoreEngine.ts
  // (which only ever writes business_trust_scores/trust_score_history).
  // Reading the real, continuously-updated score instead, same source
  // ApplicationSnapshot.ts's getBusinessState uses.
  private async getTrustScore(businessId: string): Promise<number> {
    try {
      const { data } = await this.supabase
        .from('trust_score_history')
        .select('overall_score')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data?.overall_score ?? TRUST_SCORE_BASELINE;
    } catch {
      return TRUST_SCORE_BASELINE;
    }
  }

  private async getVerificationFlags(businessId: string) {
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('cipc_active, sars_active, id_verified')
        .eq('id', businessId)
        .single();
      return {
        cipc: !!data?.cipc_active,
        sars: !!data?.sars_active,
        identity: !!data?.id_verified,
      };
    } catch {
      return { cipc: false, sars: false, identity: false };
    }
  }

  private async hasVerifiedBankAccount(businessId: string): Promise<boolean> {
    try {
      const { data } = await this.supabase
        .from('bank_accounts')
        .select('verification_status')
        .eq('business_id', businessId);
      return (data || []).some((a: any) => a.verification_status === 'verified');
    } catch {
      return false;
    }
  }

  private async getWeekRevenue(businessId: string, daysAgo: number, daysSpan: number): Promise<number> {
    try {
      const end = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      const start = new Date(end.getTime() - daysSpan * 24 * 60 * 60 * 1000);
      const { data } = await this.supabase
        .from('financial_transactions')
        .select('amount, transaction_type')
        .eq('business_id', businessId)
        .gte('transaction_date', start.toISOString())
        .lt('transaction_date', end.toISOString());
      return (data || [])
        .filter((t: any) => t.transaction_type === 'credit' || t.transaction_type === 'deposit')
        .reduce((sum: number, t: any) => sum + Math.abs(Number(t.amount) || 0), 0);
    } catch {
      return 0;
    }
  }

  // Real trust score, verification flags, and revenue trend instead of a
  // fixed 72/80/68/75 shown identically to every business regardless of
  // any actual data.
  private async getBusinessHealth(businessId: string) {
    const [trustScore, flags, verifiedBank, thisWeek, lastWeek] = await Promise.all([
      this.getTrustScore(businessId),
      this.getVerificationFlags(businessId),
      this.hasVerifiedBankAccount(businessId),
      this.getWeekRevenue(businessId, 0, 7),
      this.getWeekRevenue(businessId, 7, 7),
    ]);

    const trust = Math.max(0, Math.min(100, Math.round((trustScore / 1000) * 100)));
    const verifiedCount = [flags.cipc, flags.sars, flags.identity, verifiedBank].filter(Boolean).length;
    const compliance = Math.round((verifiedCount / 4) * 100);
    // Financial component: revenue logged at all counts for something;
    // growth vs the prior week nudges it further. No fabricated baseline
    // is assumed when there's no revenue history yet.
    const financial = thisWeek === 0 ? 0 : Math.max(0, Math.min(100, Math.round(50 + ((thisWeek - lastWeek) / Math.max(thisWeek, lastWeek, 1)) * 50)));
    const score = Math.round((trust + compliance + financial) / 3);

    return {
      score,
      // No real score-history table is reliably available to compute a
      // trend against, so this is reported as flat rather than a
      // fabricated "+4" shown to every business.
      change: 0,
      components: { trust, financial, compliance },
    };
  }

  private async getPriorityActions(businessId: string): Promise<string[]> {
    const [flags, verifiedBank] = await Promise.all([
      this.getVerificationFlags(businessId),
      this.hasVerifiedBankAccount(businessId),
    ]);

    const actions: string[] = [];
    if (!flags.identity) actions.push('Verify your identity');
    if (!flags.cipc) actions.push('Register or verify your business with CIPC');
    if (!flags.sars) actions.push('Complete SARS tax clearance pin renewal');
    if (!verifiedBank) actions.push('Verify a business bank account');
    actions.push('Upload daily WhatsApp sales ledger');
    return actions.slice(0, 5);
  }

  // No real catalog of live grants/discounts/courses exists in this
  // codebase to match against -- this used to name three specific,
  // invented offers (a fixed R15,000 grant, a fixed 14% co-op discount,
  // a named masterclass) for every business. Reporting a real, computed
  // funding-tier signal from the trust score instead of fabricated named
  // offers.
  // The 45/70 thresholds this used to compare against were leftover
  // 0-100-scale values from before 427_trust_score_scale_1000.sql
  // rescaled the whole platform to 0-1000 -- on the real scale, every
  // business starts at TRUST_SCORE_BASELINE (450), so both thresholds
  // were trivially satisfied by every business regardless of real
  // verification state. Using the same real FUNDING_READY_SCORE (700)
  // threshold ApplicationSnapshot.ts underwrites against instead.
  private async getOpportunities(businessId: string): Promise<string[]> {
    const trustScore = await this.getTrustScore(businessId);

    if (trustScore >= FUNDING_READY_SCORE) {
      return ['Your trust score qualifies you for fast-tracked funding at a subsidized rate -- apply from the Funding tab.'];
    }
    if (trustScore >= TRUST_SCORE_BASELINE) {
      return ['Your trust score qualifies you for standard-rate funding, reviewed by a Ward Captain -- apply from the Funding tab.'];
    }
    return ['Complete verification steps to raise your trust score above the funding qualification threshold.'];
  }

  private async getAlerts(businessId: string): Promise<string[]> {
    const alerts: string[] = [];
    const [flags, thisWeek, lastWeek] = await Promise.all([
      this.getVerificationFlags(businessId),
      this.getWeekRevenue(businessId, 0, 7),
      this.getWeekRevenue(businessId, 7, 7),
    ]);

    if (!flags.cipc) alerts.push('CIPC registration is not yet verified');
    if (!flags.sars) alerts.push('SARS tax clearance is not yet verified');
    if (lastWeek > 0 && thisWeek < lastWeek * 0.8) {
      alerts.push(`Revenue is down ${Math.round((1 - thisWeek / lastWeek) * 100)}% versus last week`);
    }
    return alerts;
  }

  // Proactive recommendations
  async generateRecommendation(businessId: string, health: any): Promise<string> {
    if (health.score < 50) {
      // business.nextVerification used to be read here, but that field
      // doesn't exist on the businesses table -- it was always undefined
      // for a real row, so this branch always said "Start with undefined".
      // Deriving the actual next missing verification step instead.
      const flags = await this.getVerificationFlags(businessId);
      const next = !flags.identity ? 'identity verification' : !flags.cipc ? 'CIPC registration' : !flags.sars ? 'SARS tax clearance' : 'bank account verification';
      return `Focus on completing verification steps. Start with ${next}`;
    }
    if (health.score < 70) {
      return `Complete bank verification to unlock funding opportunities.`;
    }
    if (health.score < 85) {
      return `You're close to funding ready! Complete compliance checklist.`;
    }
    return `You're doing great! Focus on growth opportunities.`;
  }

  // Achievement celebration
  async celebrateAchievement(businessId: string, achievement: string): Promise<void> {
    console.log(`[Success Agent] Celebrating achievement for ${businessId}: ${achievement}`);
    try {
      await this.supabase.from('audit_logs').insert({
        entity_id: businessId,
        action: 'ACHIEVEMENT_UNLOCKED',
        details: { achievement, timestamp: new Date().toISOString() }
      });
    } catch {
      // Fallback
    }
  }
}

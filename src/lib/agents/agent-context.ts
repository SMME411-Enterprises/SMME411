// src/lib/agents/agent-context.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { isFundingReady, TRUST_SCORE_BASELINE } from '../score/trustScale';

export interface UserContext {
  user: any;
  business: any;
  trustScore: number;
  verifications: any[];
  compliance: any;
  funding: any[];
  recentActivity: any[];
  preferences: any;
  session: {
    startTime: Date;
    interactionCount: number;
    lastIntent: string | null;
    lastInteraction?: Date;
  };
}

export class AgentContext {
  private supabase: any;
  private cache: Map<string, UserContext> = new Map();

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Get context for a user
  async getContext(userId: string): Promise<UserContext> {
    const cacheKey = `context_${userId}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const business = await this.getBusiness(userId);

    const context: UserContext = {
      user: await this.getUser(userId),
      business,
      // business.trust_score has already been overlaid with the real,
      // continuously-updated trust_score_history value by getBusiness()
      // below -- 0 (not a fabricated 742) when no business row exists yet.
      trustScore: business?.trust_score || 0,
      verifications: this.getVerifications(business),
      compliance: this.getCompliance(business),
      funding: this.getFunding(business),
      recentActivity: await this.getRecentActivity(business?.id),
      preferences: await this.getPreferences(userId),
      session: {
        startTime: new Date(),
        interactionCount: 0,
        lastIntent: null,
      },
    };

    this.cache.set(cacheKey, context);
    return context;
  }

  private async getUser(userId: string) {
    // No matching profile, or the query itself failed, is the honest
    // "unknown user" state -- this used to default to a fabricated
    // identity (entrepreneur@soweto.co.za / "Sibusiso") for every lookup
    // miss.
    try {
      const { data } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      return data || { id: userId, email: null, name: null };
    } catch {
      return { id: userId, email: null, name: null };
    }
  }

  private async getBusiness(userId: string) {
    // businesses is owned via user_id (001_initial_schema.sql), not
    // owner_id -- the old column name meant this query always errored and
    // fell through to a fabricated "Soweto Fresh Spaza" business with a
    // trust_score of 742 for every real user, regardless of whether they
    // actually own a business yet.
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('user_id', userId)
        .single();
      if (!data) return null;

      // businesses.trust_score is a stale snapshot -- written once at
      // onboarding and ad hoc by kazang.js, never by TrustScoreEngine.ts
      // (which only ever writes business_trust_scores/trust_score_history).
      // Reading the real, continuously-updated score instead, same source
      // growth-agent.ts/success-agent.ts/ApplicationSnapshot.ts already use.
      const { data: trustRow } = await this.supabase
        .from('trust_score_history')
        .select('overall_score')
        .eq('business_id', data.id)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      return { ...data, trust_score: trustRow?.overall_score ?? TRUST_SCORE_BASELINE };
    } catch {
      return null;
    }
  }

  // Derived from the business's own real cipc_active/sars_active/
  // id_verified columns (402_fix_business_ownership.sql), matching the
  // pattern already used in compliance-agent.ts, instead of three
  // unconditionally "verified" entries shown for every business.
  private getVerifications(business: any) {
    if (!business) return [];
    return [
      { type: 'CIPC', status: business.cipc_active ? 'verified' : 'pending' },
      { type: 'SARS', status: business.sars_active ? 'verified' : 'pending' },
      { type: 'Identity', status: business.id_verified ? 'verified' : 'pending' },
    ];
  }

  private getCompliance(business: any) {
    if (!business) return { status: 'unknown', cipc_valid: false, sars_valid: false };
    const cipc_valid = !!business.cipc_active;
    const sars_valid = !!business.sars_active;
    return {
      status: cipc_valid && sars_valid ? 'compliant' : 'incomplete',
      cipc_valid,
      sars_valid,
    };
  }

  // Real eligibility tier derived from the business's own trust score
  // (same FUNDING_READY_SCORE threshold used throughout the app) instead
  // of two named funds ("SEFA Micro Fund", "NEF Expansion Fund") marked
  // "eligible" for every business regardless of their real score.
  private getFunding(business: any) {
    const trustScore = Number(business?.trust_score) || 0;
    if (!business) {
      return [{ name: 'Funding readiness', status: 'pending', note: 'No business profile found yet' }];
    }
    return [{
      name: 'Funding readiness',
      status: isFundingReady(trustScore) ? 'eligible' : 'not_yet_eligible',
      note: isFundingReady(trustScore)
        ? `Trust score ${trustScore} meets the funding-ready threshold`
        : `Trust score ${trustScore} is below the funding-ready threshold`,
    }];
  }

  // Reads the business's own real audit_logs rows (004_tenant_isolation.sql)
  // instead of two fixed fabricated entries ("WhatsApp Sales Upload",
  // "CIPC Verification Renewal") shown for every business.
  private async getRecentActivity(businessId: string | undefined) {
    if (!businessId) return [];
    try {
      const { data } = await this.supabase
        .from('audit_logs')
        .select('action, created_at')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(5);
      return (data || []).map((row: any) => ({ action: row.action, timestamp: row.created_at }));
    } catch {
      return [];
    }
  }

  private async getPreferences(_userId: string) {
    // No real per-user preferences table exists yet; these are sane
    // platform-wide defaults, not a specific user's saved choice.
    return {
      language: 'en-ZA',
      whatsappNotifications: true,
      dailyBriefingTime: '07:00',
    };
  }

  // Update context after interaction
  async updateContext(userId: string, interaction: any): Promise<void> {
    const context = await this.getContext(userId);
    
    context.session.interactionCount++;
    context.session.lastIntent = interaction.intent;
    context.session.lastInteraction = new Date();
    
    this.cache.set(`context_${userId}`, context);
  }
}

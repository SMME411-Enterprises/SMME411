// src/lib/agents/growth-agent.ts
//
// scanOpportunities() used to also call scanGrants/scanTenders/
// scanCompetitions/scanSupplierPromotions/scanRetailOpportunities, each of
// which returned a single hardcoded fake listing regardless of businessId
// -- a fixed "Gauteng Township Economy Grant" (R25,000), a fixed municipal
// tender, a competition naming a real company ("SAB KickStart SMME
// Innovation Challenge"), and fake supplier/retail deals attributed to a
// real VAS partner ("Kazang Wholesalers"/"Kazang Connect") -- shown
// identically to every business with fake deadlines, reachable live via
// POST /api/agents/request (funding_help/general_coaching intents). This
// also constructed a Gemini client that was never actually called anywhere
// in the class. No real grants/tenders/competitions/supplier-deals table
// exists in this codebase to back any of that, so scanOpportunities() now
// only returns scanFunding()'s result -- the one real, trust-score-driven
// signal -- rather than inventing named offers, the same honest-empty
// pattern used for advertising-automation.ts and partnership-pipeline.ts.
import { createServerSupabaseClient } from '../supabase/serverClient';
import { TRUST_SCORE_BASELINE, FUNDING_READY_SCORE } from '../score/trustScale';

export interface Opportunity {
  type: 'funding' | 'grant' | 'tender' | 'competition' | 'supplier' | 'retail';
  name: string;
  provider: string;
  amount?: number | string;
  value?: number | string;
  matchScore: number;
  deadline?: string;
  action: string;
  link?: string;
}

export class GrowthAgent {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Scan for opportunities daily
  async scanOpportunities(businessId: string): Promise<Opportunity[]> {
    const business = await this.getBusiness(businessId);
    const opportunities = await this.scanFunding(business);
    return this.rankOpportunities(opportunities, business);
  }

  private async getBusiness(businessId: string) {
    const empty = { id: businessId, name: 'Your Business', sector: 'Retail', trust_score: TRUST_SCORE_BASELINE };
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      if (!data) return empty;

      // businesses.trust_score is a stale snapshot -- written once at
      // onboarding and ad hoc by kazang.js, never by TrustScoreEngine.ts
      // (which only ever writes business_trust_scores/trust_score_history).
      // Reading the real, continuously-updated score instead, same source
      // ApplicationSnapshot.ts's getBusinessState uses.
      const { data: trustRow } = await this.supabase
        .from('trust_score_history')
        .select('overall_score')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      return { ...data, trust_score: trustRow?.overall_score ?? TRUST_SCORE_BASELINE };
    } catch {
      return empty;
    }
  }

  // Real eligibility computed from the business's actual trust score,
  // mirroring the tiers ApplicationSnapshot.ts's evaluateApplication()
  // uses to underwrite a real application, instead of two fixed named
  // programs ("SEFA Micro-Enterprise Growth Fund", "NEF Township
  // Expansion Capital") with fixed amounts and deadlines shown to every
  // business regardless of their actual eligibility.
  //
  // The 45/70 thresholds this used to compare against were leftover
  // 0-100-scale values from before 427_trust_score_scale_1000.sql
  // rescaled the whole platform to 0-1000 -- on the real scale, every
  // business starts at TRUST_SCORE_BASELINE (450), so both thresholds
  // were trivially satisfied by every business regardless of real
  // verification state, telling brand-new, unverified businesses they
  // qualified for "Fast-tracked funding (subsidized rate)". Using the
  // same real FUNDING_READY_SCORE (700) threshold ApplicationSnapshot.ts
  // underwrites against instead.
  private async scanFunding(business: any): Promise<Opportunity[]> {
    const trustScore = Number(business.trust_score) || 0;
    if (trustScore < TRUST_SCORE_BASELINE) {
      return [{
        type: 'funding',
        name: 'Funding readiness',
        provider: 'SMME411',
        matchScore: 1,
        action: 'Complete verification to become funding eligible',
        link: '/funding',
      }];
    }
    const tier = trustScore >= FUNDING_READY_SCORE
      ? { name: 'Fast-tracked funding (subsidized rate)', rate: '7.5% subsidized annual rate' }
      : { name: 'Standard funding (Ward Captain reviewed)', rate: '12.0% simple annual interest rate' };
    return [{
      type: 'funding',
      name: tier.name,
      provider: 'SMME411',
      matchScore: 1,
      action: `Apply now -- ${tier.rate}`,
      link: '/funding',
    }];
  }

  private rankOpportunities(opportunities: Opportunity[], _business: any): Opportunity[] {
    return opportunities.sort((a, b) => b.matchScore - a.matchScore);
  }

  // WhatsApp daily briefing
  async sendWhatsAppBriefing(businessId: string): Promise<void> {
    const opportunities = await this.scanOpportunities(businessId);
    const top3 = opportunities.slice(0, 3);
    
    const message = `
🌅 Good morning.

${top3.length > 0 ? 'Three growth opportunities are available today:' : 'No new opportunities today.'}

${top3.map((o, i) => `
${i+1}. ${o.type.toUpperCase()}: ${o.name}
   ${o.provider} • ${o.amount ? `R${o.amount}` : ''}
   Deadline: ${o.deadline || 'No deadline'}
   → ${o.action}`
).join('\n')}

Reply with "help" to see all opportunities.
    `;

    console.log(`[Growth Agent] Sending WhatsApp briefing to business ${businessId}:\n${message}`);
  }
}

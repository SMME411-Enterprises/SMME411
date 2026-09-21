// src/lib/agents/growth-agent.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { GoogleGenAI } from '@google/genai';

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
  private gemini: any;

  constructor() {
    this.supabase = createServerSupabaseClient();

    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || 'placeholder-api-key';
    this.gemini = new GoogleGenAI({ apiKey });
  }

  // Scan for opportunities daily
  async scanOpportunities(businessId: string): Promise<Opportunity[]> {
    const business = await this.getBusiness(businessId);
    const opportunities: Opportunity[] = [];

    // Funding opportunities
    opportunities.push(...await this.scanFunding(business));

    // Grant opportunities
    opportunities.push(...await this.scanGrants(business));

    // Tender opportunities
    opportunities.push(...await this.scanTenders(business));

    // Competition opportunities
    opportunities.push(...await this.scanCompetitions(business));

    // Supplier promotions
    opportunities.push(...await this.scanSupplierPromotions(business));

    // Retail opportunities
    opportunities.push(...await this.scanRetailOpportunities(business));

    // Rank by relevance
    return this.rankOpportunities(opportunities, business);
  }

  private async getBusiness(businessId: string) {
    const empty = { id: businessId, name: 'Your Business', sector: 'Retail', trust_score: 0 };
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      return data || empty;
    } catch {
      return empty;
    }
  }

  private matchScore(program: any, _business: any): number {
    return program.matchScore || 0.85;
  }

  // Real eligibility computed from the business's actual trust score,
  // mirroring the tiers ApplicationSnapshot.ts's evaluateApplication()
  // uses to underwrite a real application, instead of two fixed named
  // programs ("SEFA Micro-Enterprise Growth Fund", "NEF Township
  // Expansion Capital") with fixed amounts and deadlines shown to every
  // business regardless of their actual eligibility.
  private async scanFunding(business: any): Promise<Opportunity[]> {
    const trustScore = Number(business.trust_score) || 0;
    if (trustScore < 45) {
      return [{
        type: 'funding',
        name: 'Funding readiness',
        provider: 'SMME411',
        matchScore: 1,
        action: 'Complete verification to become funding eligible',
        link: '/funding',
      }];
    }
    const tier = trustScore >= 70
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

  private async scanGrants(_business: any): Promise<Opportunity[]> {
    const grants = [
      { name: 'Gauteng Township Economy Grant', provider: 'Gauteng DED', amount: 25000, deadline: '2026-08-30', link: '/funding/grants/gauteng' }
    ];

    return grants.map(g => ({
      type: 'grant',
      name: g.name,
      provider: g.provider,
      amount: g.amount,
      matchScore: 0.9,
      deadline: g.deadline,
      action: 'Learn more',
      link: g.link,
    }));
  }

  private async scanTenders(_business: any): Promise<Opportunity[]> {
    const tenders = [
      { name: 'Johannesburg School Feeding Spaza Supply', provider: 'City of JHB', value: 85000, deadline: '2026-08-10', link: '/tenders/jhb-feeding' }
    ];

    return tenders.map(t => ({
      type: 'tender',
      name: t.name,
      provider: t.provider,
      value: t.value,
      matchScore: 0.85,
      deadline: t.deadline,
      action: 'View tender',
      link: t.link,
    }));
  }

  private async scanCompetitions(_business: any): Promise<Opportunity[]> {
    return [
      {
        type: 'competition',
        name: 'SAB KickStart SMME Innovation Challenge',
        provider: 'SAB Foundation',
        amount: 100000,
        matchScore: 0.82,
        deadline: '2026-08-25',
        action: 'Enter pitch',
        link: '/competitions/sab-kickstart'
      }
    ];
  }

  private async scanSupplierPromotions(_business: any): Promise<Opportunity[]> {
    return [
      {
        type: 'supplier',
        name: 'Bulk White Maize Meal Co-op Discount (15% Off)',
        provider: 'Kazang Wholesalers',
        amount: '15% Discount',
        matchScore: 0.95,
        deadline: '2026-07-31',
        action: 'Order stock',
        link: '/coop/bulk-maize'
      }
    ];
  }

  private async scanRetailOpportunities(_business: any): Promise<Opportunity[]> {
    return [
      {
        type: 'retail',
        name: 'Local Spaza Digital POS Terminal Placement',
        provider: 'Kazang Connect',
        matchScore: 0.89,
        action: 'Request device',
        link: '/pos/request'
      }
    ];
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

// src/lib/agents/growth-agent.ts
import { createSupabaseClient } from '../supabase/safeCreateClient';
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
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);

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
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      return data || { id: businessId, name: 'Soweto Fresh Spaza', sector: 'Retail', location: 'Soweto' };
    } catch {
      return { id: businessId, name: 'Soweto Fresh Spaza', sector: 'Retail', location: 'Soweto' };
    }
  }

  private matchScore(program: any, _business: any): number {
    return program.matchScore || 0.85;
  }

  private async scanFunding(business: any): Promise<Opportunity[]> {
    const programs = [
      { name: 'SEFA Micro-Enterprise Growth Fund', provider: 'SEFA', amount: 50000, deadline: '2026-08-15', applicationUrl: '/funding/sefa', matchScore: 0.92 },
      { name: 'NEF Township Expansion Capital', provider: 'National Empowerment Fund', amount: 150000, deadline: '2026-09-01', applicationUrl: '/funding/nef', matchScore: 0.88 },
    ];

    return programs
      .filter(p => this.matchScore(p, business) > 0.7)
      .map(p => ({
        type: 'funding',
        name: p.name,
        provider: p.provider,
        amount: p.amount,
        matchScore: this.matchScore(p, business),
        deadline: p.deadline,
        action: 'Apply now',
        link: p.applicationUrl,
      }));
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

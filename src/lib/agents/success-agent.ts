// src/lib/agents/success-agent.ts
import { createSupabaseClient } from '../supabase/safeCreateClient';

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
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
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

  private async getBusinessHealth(_businessId: string) {
    return {
      score: 72,
      change: 4,
      components: {
        trust: 80,
        financial: 68,
        compliance: 75,
      }
    };
  }

  private async getPriorityActions(_businessId: string): Promise<string[]> {
    return [
      'Upload daily WhatsApp sales ledger',
      'Verify business bank account details',
      'Submit POPIA compliance consent form',
      'Restock top-selling flour inventory',
      'Review SEFA funding application requirements',
    ];
  }

  private async getOpportunities(_businessId: string): Promise<string[]> {
    return [
      'Gauteng SMME Micro Grant - R15,000 available',
      'Co-op bulk purchase discount on maize meal (Save 14%)',
      'Free Digital Bookkeeping Masterclass via Academy',
    ];
  }

  private async getAlerts(_businessId: string): Promise<string[]> {
    return [
      'CIPC annual return due in 18 days',
    ];
  }

  private async getBusiness(businessId: string) {
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      return data || { nextVerification: 'CIPC Registration' };
    } catch {
      return { nextVerification: 'CIPC Registration' };
    }
  }

  // Proactive recommendations
  async generateRecommendation(businessId: string, health: any): Promise<string> {
    const business = await this.getBusiness(businessId);
    
    if (health.score < 50) {
      return `Focus on completing verification steps. Start with ${business.nextVerification}`;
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

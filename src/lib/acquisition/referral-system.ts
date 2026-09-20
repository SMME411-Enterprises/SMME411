import { createSupabaseClient } from '../supabase/safeCreateClient';

export interface ReferralAgent {
  id: string;
  userId: string;
  name: string;
  type: 'individual' | 'organization' | 'field_agent';
  code: string;
  commissionRate: number;
  totalReferrals: number;
  totalEarnings: number;
  status: 'active' | 'inactive' | 'suspended';
  territory: string[];
  performanceScore: number;
}

export interface Referral {
  id: string;
  agentId: string;
  businessId: string;
  referralCode: string;
  status: 'pending' | 'converted' | 'lost';
  convertedAt?: Date;
  commission: number;
  paidAt?: Date;
  createdAt: Date;
}

export interface Partnership {
  id: string;
  name: string;
  type: 'corporate' | 'government' | 'non_profit' | 'media';
  website?: string;
  contactEmail: string;
  benefits: string[];
  terms: {
    commissionRate: number;
    minimumReferrals: number;
    exclusivity: boolean;
  };
  status: 'active' | 'inactive' | 'pending';
  createdAt: Date;
}

export class ReferralSystem {
  private supabase: any;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
  }

  async generateReferralCode(agentId: string): Promise<string> {
    const prefix = 'SMME';
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    const code = `${prefix}-${random}`;
    
    await this.supabase
      .from('referral_agents')
      .update({ code })
      .eq('id', agentId);

    return code;
  }

  async trackReferral(referralCode: string, businessId: string): Promise<void> {
    const { data: agent } = await this.supabase
      .from('referral_agents')
      .select('id, commission_rate')
      .eq('code', referralCode)
      .single();

    if (agent) {
      await this.supabase
        .from('referrals')
        .insert({
          agent_id: agent.id,
          business_id: businessId,
          referral_code: referralCode,
          status: 'pending',
          commission: agent.commission_rate || 0,
          created_at: new Date()
        });
    }
  }

  async convertReferral(referralId: string): Promise<void> {
    await this.supabase
      .from('referrals')
      .update({
        status: 'converted',
        converted_at: new Date()
      })
      .eq('id', referralId);

    // Update agent stats
    const { data: referral } = await this.supabase
      .from('referrals')
      .select('agent_id, commission')
      .eq('id', referralId)
      .single();

    if (referral) {
      try {
        await this.supabase.rpc('increment_agent_stats', {
          p_agent_id: referral.agent_id,
          p_referrals: 1,
          p_earnings: referral.commission
        });
      } catch (e) {
        // Fallback update if RPC does not exist
        const { data: agent } = await this.supabase
          .from('referral_agents')
          .select('total_referrals, total_earnings')
          .eq('id', referral.agent_id)
          .single();
        if (agent) {
          await this.supabase
            .from('referral_agents')
            .update({
              total_referrals: (agent.total_referrals || 0) + 1,
              total_earnings: (agent.total_earnings || 0) + referral.commission
            })
            .eq('id', referral.agent_id);
        }
      }
    }
  }

  async createPartnership(partnershipData: any): Promise<Partnership> {
    const { data, error } = await this.supabase
      .from('partnerships')
      .insert(partnershipData)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async getPartnerships(): Promise<Partnership[]> {
    const { data, error } = await this.supabase
      .from('partnerships')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }

    return data || [];
  }

  async getAgentPerformance(agentId: string): Promise<any> {
    const { data: agent } = await this.supabase
      .from('referral_agents')
      .select('*')
      .eq('id', agentId)
      .single();

    if (!agent) {
      return null;
    }

    const { data: referrals } = await this.supabase
      .from('referrals')
      .select('*')
      .eq('agent_id', agentId)
      .order('created_at', { ascending: false });

    const referralList = referrals || [];
    const conversionRate = referralList.length > 0
      ? (referralList.filter((r: any) => r.status === 'converted').length / referralList.length) * 100
      : 0;

    return {
      agent,
      referrals: referralList,
      stats: {
        total: referralList.length,
        converted: referralList.filter((r: any) => r.status === 'converted').length,
        conversionRate,
        totalEarnings: referralList
          .filter((r: any) => r.status === 'converted')
          .reduce((sum: number, r: any) => sum + (r.commission || 0), 0)
      }
    };
  }
}

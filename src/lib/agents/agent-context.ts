// src/lib/agents/agent-context.ts
import { createSupabaseClient } from '../supabase/safeCreateClient';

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
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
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
      trustScore: business?.trust_score || 742,
      verifications: await this.getVerifications(userId),
      compliance: await this.getCompliance(userId),
      funding: await this.getFunding(userId),
      recentActivity: await this.getRecentActivity(userId),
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
    try {
      const { data } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      return data || { id: userId, email: 'entrepreneur@soweto.co.za', name: 'Sibusiso' };
    } catch {
      return { id: userId, email: 'entrepreneur@soweto.co.za', name: 'Sibusiso' };
    }
  }

  private async getBusiness(userId: string) {
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', userId)
        .single();
      return data || { id: 'biz-soweto-001', name: 'Soweto Fresh Spaza', sector: 'Retail', trust_score: 742 };
    } catch {
      return { id: 'biz-soweto-001', name: 'Soweto Fresh Spaza', sector: 'Retail', trust_score: 742 };
    }
  }

  private async getVerifications(_userId: string) {
    return [
      { type: 'CIPC', status: 'verified', points: 150 },
      { type: 'Bank', status: 'verified', points: 200 },
      { type: 'SARS', status: 'verified', points: 100 },
    ];
  }

  private async getCompliance(_userId: string) {
    return {
      status: 'compliant',
      cipc_valid: true,
      sars_valid: true,
    };
  }

  private async getFunding(_userId: string) {
    return [
      { name: 'SEFA Micro Fund', status: 'eligible' },
      { name: 'NEF Expansion Fund', status: 'eligible' },
    ];
  }

  private async getRecentActivity(_userId: string) {
    return [
      { action: 'WhatsApp Sales Upload', timestamp: new Date().toISOString() },
      { action: 'CIPC Verification Renewal', timestamp: new Date().toISOString() },
    ];
  }

  private async getPreferences(_userId: string) {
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

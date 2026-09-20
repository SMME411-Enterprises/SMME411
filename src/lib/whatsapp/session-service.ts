// src/lib/whatsapp/session-service.ts - Complete rewrite without fallback
import { createSupabaseClient } from '../supabase/safeCreateClient';

export interface WhatsAppSession {
  phone_number: string;
  session_data: Record<string, any>;
  step: string;
  business_name?: string;
  business_type?: string;
  location?: string;
  monthly_sales?: number;
  pending_product?: string;
  pending_qty?: number;
  auth_otp?: string;
  auth_verified: boolean;
  trust_score?: number;
  sales_total?: number;
  sales_count?: number;
  last_active: Date;
  created_at: Date;
  updated_at: Date;
}

export interface WhatsAppGlobalState {
  salesTotal: number;
  salesCount: number;
  trustScore: number;
  tickets: string[];
  businessName: string;
}

export class WhatsAppSessionService {
  private supabase: any;
  private isConfigured: boolean;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    // FIX: Validate environment configuration
    if (!supabaseUrl || supabaseUrl === 'https://placeholder.supabase.co' || 
        !supabaseKey || supabaseKey === 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder') {
      console.error('❌ Supabase not configured. WhatsApp sessions will NOT persist.');
      this.isConfigured = false;
      this.supabase = null;
      return;
    }

    try {
      this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
      this.isConfigured = true;
      console.log('✅ WhatsApp Session Service: Supabase configured');
    } catch (error) {
      console.error('❌ Failed to initialize Supabase client:', error);
      this.isConfigured = false;
      this.supabase = null;
    }
  }

  // FIX: No in-memory fallback - throw error if not configured
  async getSession(phoneNumber: string): Promise<WhatsAppSession | null> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    }

    const { data, error } = await this.supabase
      .from('whatsapp_sessions')
      .select('*')
      .eq('phone_number', phoneNumber)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // No session found
      }
      console.error('Failed to get session:', error);
      throw error;
    }

    return data;
  }

  async saveSession(session: WhatsAppSession): Promise<void> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    }

    const now = new Date();
    const sessionData = {
      ...session,
      updated_at: now,
      last_active: now
    };

    const { error } = await this.supabase
      .from('whatsapp_sessions')
      .upsert({
        phone_number: sessionData.phone_number,
        session_data: sessionData.session_data || {},
        step: sessionData.step || 'none',
        business_name: sessionData.business_name,
        business_type: sessionData.business_type,
        location: sessionData.location,
        monthly_sales: sessionData.monthly_sales,
        pending_product: sessionData.pending_product,
        pending_qty: sessionData.pending_qty,
        auth_otp: sessionData.auth_otp,
        auth_verified: sessionData.auth_verified || false,
        trust_score: sessionData.trust_score || 45,
        sales_total: sessionData.sales_total || 0,
        sales_count: sessionData.sales_count || 0,
        last_active: now,
        updated_at: now,
        created_at: sessionData.created_at || now
      }, {
        onConflict: 'phone_number'
      });

    if (error) {
      console.error('Failed to save session:', error);
      throw error;
    }
  }

  async deleteSession(phoneNumber: string): Promise<void> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured');
    }

    const { error } = await this.supabase
      .from('whatsapp_sessions')
      .delete()
      .eq('phone_number', phoneNumber);

    if (error) {
      console.error('Failed to delete session:', error);
      throw error;
    }
  }

  async getGlobalState(): Promise<WhatsAppGlobalState> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured');
    }

    const { data, error } = await this.supabase
      .from('whatsapp_global_state')
      .select('*')
      .eq('id', 'global_store')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // Initialize default state
        const defaultState: WhatsAppGlobalState = {
          salesTotal: 4200,
          salesCount: 16,
          trustScore: 45,
          tickets: [],
          businessName: ''
        };
        await this.saveGlobalState(defaultState);
        return defaultState;
      }
      console.error('Failed to get global state:', error);
      throw error;
    }

    return {
      salesTotal: data.sales_total || 0,
      salesCount: data.sales_count || 0,
      trustScore: data.trust_score || 45,
      tickets: data.tickets || [],
      businessName: data.business_name || ''
    };
  }

  async saveGlobalState(state: WhatsAppGlobalState): Promise<void> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured');
    }

    const { error } = await this.supabase
      .from('whatsapp_global_state')
      .upsert({
        id: 'global_store',
        sales_total: state.salesTotal,
        sales_count: state.salesCount,
        trust_score: state.trustScore,
        tickets: state.tickets,
        business_name: state.businessName,
        updated_at: new Date()
      });

    if (error) {
      console.error('Failed to save global state:', error);
      throw error;
    }
  }

  async generateOTP(phoneNumber: string): Promise<string> {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    let session = await this.getSession(phoneNumber);
    if (!session) {
      session = {
        phone_number: phoneNumber,
        session_data: {},
        step: 'none',
        auth_verified: false,
        last_active: new Date(),
        created_at: new Date(),
        updated_at: new Date()
      };
    }
    
    session.auth_otp = otp;
    await this.saveSession(session);
    
    return otp;
  }

  async verifyOTP(phoneNumber: string, otp: string): Promise<boolean> {
    const session = await this.getSession(phoneNumber);
    if (!session || !session.auth_otp) {
      return false;
    }
    
    const isValid = session.auth_otp === otp;
    if (isValid) {
      session.auth_verified = true;
      session.auth_otp = undefined;
      await this.saveSession(session);
    }
    
    return isValid;
  }

  async cleanupOldSessions(maxAgeHours: number = 24): Promise<number> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured');
    }

    const cutoff = new Date();
    cutoff.setHours(cutoff.getHours() - maxAgeHours);

    const { data, error } = await this.supabase
      .from('whatsapp_sessions')
      .delete()
      .lt('last_active', cutoff.toISOString())
      .select();

    if (error) {
      console.error('Failed to cleanup old sessions:', error);
      throw error;
    }

    return data?.length || 0;
  }

  async getActiveSessions(minutes: number = 15): Promise<WhatsAppSession[]> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured');
    }

    const cutoff = new Date();
    cutoff.setMinutes(cutoff.getMinutes() - minutes);

    const { data, error } = await this.supabase
      .from('whatsapp_sessions')
      .select('*')
      .gte('last_active', cutoff.toISOString())
      .order('last_active', { ascending: false });

    if (error) {
      console.error('Failed to get active sessions:', error);
      return [];
    }

    return data || [];
  }

  // Health check
  async healthCheck(): Promise<{ configured: boolean; connected: boolean }> {
    if (!this.isConfigured || !this.supabase) {
      return { configured: false, connected: false };
    }

    try {
      const { error } = await this.supabase
        .from('whatsapp_sessions')
        .select('count')
        .limit(1);
      
      return { configured: true, connected: !error };
    } catch (error) {
      return { configured: true, connected: false };
    }
  }
}

let sessionServiceInstance: WhatsAppSessionService | null = null;

export function getWhatsAppSessionService(): WhatsAppSessionService {
  if (!sessionServiceInstance) {
    sessionServiceInstance = new WhatsAppSessionService();
  }
  return sessionServiceInstance;
}

// src/lib/whatsapp/session-service.ts
import { randomInt } from 'crypto';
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

// supabase/migrations/018_whatsapp_sessions.sql's real `whatsapp_sessions`
// table only has columns `phone, step INTEGER, data JSONB, last_activity,
// status, business_id` -- this service used to read/write a completely
// different, imagined column set (phone_number, session_data, step TEXT,
// business_name, business_type, location, monthly_sales, auth_otp,
// auth_verified, trust_score, sales_total, sales_count, last_active),
// none of which exist. Every real write therefore failed (caught and
// logged, never surfaced), and the one production caller reachable from
// `backend/routes/whatsapp.js`'s `GET /sessions` admin endpoint
// (`getActiveSessions()`) silently returned [] on every call -- the admin
// "active sessions" view always reported zero sessions, with no error
// shown anywhere. Rewritten to store this service's own logical fields
// inside the real `data` JSONB column (`phone`/`last_activity` map
// directly), with migration 495 adding the UNIQUE(phone) constraint the
// `onConflict: 'phone'` upsert below actually needs.
interface WhatsAppSessionRow {
  phone: string;
  data: Record<string, any>;
  status: string;
  last_activity: string;
  created_at?: string;
  updated_at?: string;
}

function toRow(session: WhatsAppSession, now: Date): WhatsAppSessionRow {
  const { phone_number, last_active, created_at, updated_at, ...rest } = session;
  return {
    phone: phone_number,
    data: rest,
    status: session.auth_verified ? 'verified' : 'pending',
    last_activity: now.toISOString(),
    created_at: (created_at || now).toISOString(),
    updated_at: now.toISOString()
  };
}

function fromRow(row: WhatsAppSessionRow): WhatsAppSession {
  const data = row.data || {};
  return {
    phone_number: row.phone,
    session_data: data.session_data || {},
    step: data.step || 'none',
    business_name: data.business_name,
    business_type: data.business_type,
    location: data.location,
    monthly_sales: data.monthly_sales,
    pending_product: data.pending_product,
    pending_qty: data.pending_qty,
    auth_otp: data.auth_otp,
    auth_verified: data.auth_verified || false,
    trust_score: data.trust_score,
    sales_total: data.sales_total,
    sales_count: data.sales_count,
    last_active: new Date(row.last_activity),
    created_at: new Date(row.created_at || row.last_activity),
    updated_at: new Date(row.updated_at || row.last_activity)
  };
}

export class WhatsAppSessionService {
  private supabase: any;
  private isConfigured: boolean;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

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

  async getSession(phoneNumber: string): Promise<WhatsAppSession | null> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    }

    const { data, error } = await this.supabase
      .from('whatsapp_sessions')
      .select('*')
      .eq('phone', phoneNumber)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // No session found
      }
      console.error('Failed to get session:', error);
      throw error;
    }

    return data ? fromRow(data) : null;
  }

  async saveSession(session: WhatsAppSession): Promise<void> {
    if (!this.isConfigured || !this.supabase) {
      throw new Error('Supabase not configured. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    }

    const now = new Date();
    const row = toRow(session, now);

    const { error } = await this.supabase
      .from('whatsapp_sessions')
      .upsert(row, { onConflict: 'phone' });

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
      .eq('phone', phoneNumber);

    if (error) {
      console.error('Failed to delete session:', error);
      throw error;
    }
  }

  async generateOTP(phoneNumber: string): Promise<string> {
    // Math.random() is a predictable PRNG (V8's xorshift128+) with no
    // security guarantee against prediction -- unsuitable for a real
    // auth_otp value that gates auth_verified. crypto.randomInt is a
    // cryptographically secure, uniformly distributed replacement with
    // the same 6-digit range (this file is server-only, see the
    // SUPABASE_SERVICE_ROLE_KEY usage above, so Node's crypto module is
    // always available here).
    const otp = randomInt(100000, 1000000).toString();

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
      .lt('last_activity', cutoff.toISOString())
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
      .gte('last_activity', cutoff.toISOString())
      .order('last_activity', { ascending: false });

    if (error) {
      console.error('Failed to get active sessions:', error);
      return [];
    }

    return (data || []).map(fromRow);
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

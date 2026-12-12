import { supabase } from '../db/supabase'

export interface OnboardingSession {
  phone: string
  step: number
  data: Record<string, any>
  lastActivity: Date
  status: 'started' | 'in_progress' | 'completed'
}

export class OnboardingFlow {
  
  async getSession(phone: string): Promise<OnboardingSession | null> {
    // ✅ FIX: Query Supabase instead of Map/localStorage
    const { data, error } = await supabase
      .from('whatsapp_sessions')
      .select('*')
      .eq('phone', phone)
      .eq('status', 'in_progress')
      .order('last_activity', { ascending: false })
      .limit(1)
      .maybeSingle() as any;
    
    if (error || !data) return null;
    return data;
  }
  
  async saveSession(session: OnboardingSession): Promise<void> {
    // ✅ FIX: Persist to Supabase
    await supabase
      .from('whatsapp_sessions')
      .upsert({
        phone: session.phone,
        step: session.step,
        data: session.data,
        last_activity: new Date(),
        status: session.status
      });
  }
  
  getWelcomeMessage(): string {
    return `👋 *Welcome to SMME411!*\n\nI'm your WhatsApp business assistant. Let's get you set up and funding-ready in 5 minutes.\n\n📝 What is your *Business Name*?`;
  }

  async processStep(session: OnboardingSession, message: string): Promise<string> {
    const textMsg = message.trim();
    
    switch (session.step) {
      case 1:
        session.data.businessName = textMsg;
        session.step = 2;
        return `Great! What type of business do you run?\n\n1️⃣ Spaza Shop\n2️⃣ Small Business\n3️⃣ Cooperative\n\n_Reply with the number (1, 2, or 3)._`;
        
      case 2:
        const opt = parseInt(textMsg);
        if (opt === 1 || textMsg.toLowerCase().includes('spaza')) {
          session.data.businessType = 'spaza';
        } else if (opt === 3 || textMsg.toLowerCase().includes('coop')) {
          session.data.businessType = 'cooperative';
        } else {
          session.data.businessType = 'small_business';
        }
        session.step = 3;
        return `Where is your business located?\n\n_Example: Soweto, Johannesburg_`;
        
      case 3:
        session.data.location = textMsg;
        session.step = 4;
        return `What are your average monthly sales (in South African Rands)?\n\n_Example: 15000_`;
        
      case 4:
        const amount = parseFloat(textMsg.replace(/[^0-9.]/g, ''));
        session.data.monthlySales = isNaN(amount) ? 8000 : amount;
        session.status = 'completed';
        session.step = 5;

        // Used to insert a `businesses` row directly from here with a
        // manually-assigned non-UUID id, camelCase field names that don't
        // match the real (snake_case) schema, and a hardcoded fake owner
        // name ("Thabo (WhatsApp Joiner)") applied to every real signup --
        // none of which ever actually worked, since `businesses.user_id` is
        // NOT NULL with a foreign key to auth.users (001_initial_schema.sql)
        // and a WhatsApp-only chat has no Supabase Auth session to supply
        // one. The collected answers are already persisted in this
        // session's `data` JSONB by saveSession() below (same real
        // whatsapp_sessions table + "attach the real record once a real
        // identity exists" pattern already used for partner referrals --
        // see supabase/migrations/409_agency_partners_and_referrals.sql).
        // A real `businesses` row only gets created once this person
        // actually signs up (web/app) and a real user_id exists to own it.
        return `✅ *Thanks! Your details are saved.*\n\n📝 *${session.data.businessName || 'Your business'}* is ready to go live. To create your real SMME411 account and start earning a verified Trust Score, finish signing up here:\n🔗 https://smme411.biz/onboarding\n\nUse this same WhatsApp number when you sign up so we can find these details again.\n\n_Type "help" to display all operational commands._`;
        
      default:
        return `👋 Hi! You are already fully onboarded.\nType "*help*" to see available commands.`;
    }
  }

  async handleMessage(phone: string, message: string): Promise<string> {
    // Get session from Supabase
    let session = await this.getSession(phone)
    
    if (!session) {
      session = {
        phone,
        step: 1,
        data: {},
        lastActivity: new Date(),
        status: 'started'
      }
      await this.saveSession(session)
      return this.getWelcomeMessage()
    }
    
    // Process based on current step
    const response = await this.processStep(session, message)
    
    // Save updated session
    await this.saveSession(session)
    
    return response;
  }
}

// Aliasing for compatibility to WhatsAppOnboarding
export class WhatsAppOnboarding extends OnboardingFlow {}

// src/lib/whatsapp/OnboardingFlow.ts
import { TRUST_SCORE_FLOOR, TRUST_SCORE_MAX } from '../score/trustScale';

export interface WhatsAppSession {
  step: 'none' | 'business_name' | 'business_type' | 'location' | 'monthly_sales' | 'complete';
  businessName?: string;
  businessType?: 'spaza' | 'small_business' | 'cooperative';
  location?: string;
  monthlySales?: number;
}

// Simulated active session pool
const onboardingSessions = new Map<string, WhatsAppSession>();

export class WhatsAppOnboarding {
  
  async sendMessage(phone: string, text: string): Promise<string> {
    // Returns simulated reply message
    return text;
  }

  async createSession(phone: string, initialData: WhatsAppSession): Promise<void> {
    onboardingSessions.set(phone, initialData);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(`wa_session_${phone}`, JSON.stringify(initialData));
      }
    } catch (e) {}
  }

  async getSession(phone: string): Promise<WhatsAppSession> {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = localStorage.getItem(`wa_session_${phone}`);
        if (raw) return JSON.parse(raw);
      }
    } catch (e) {}
    
    if (!onboardingSessions.has(phone)) {
      onboardingSessions.set(phone, { step: 'none' });
    }
    return onboardingSessions.get(phone)!;
  }

  async updateSession(phone: string, session: WhatsAppSession): Promise<void> {
    onboardingSessions.set(phone, session);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(`wa_session_${phone}`, JSON.stringify(session));
      }
    } catch (e) {}
  }

  async createAccount(session: WhatsAppSession): Promise<string> {
    const businessId = `b-wa-${Date.now()}`;
    
    // Sync with the app client's primary database simulator
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const key = 'supabase_businesses';
        const raw = localStorage.getItem(key);
        const list = raw ? JSON.parse(raw) : [];
        
        const newBusiness = {
          id: businessId,
          name: session.businessName || "New Merchant",
          owner: "Thabo (WhatsApp Joiner)",
          location: session.location || "Soweto, Johannesburg",
          registered: false,
          cipcNumber: "None",
          beeLevel: "None",
          vatRegistered: false,
          established: new Date().getFullYear().toString(),
          employees: 1,
          trustScore: 400, // Base level with initial inputs
          stage: "informal",
          bankAccountOpened: false,
          bankName: "None",
          bankAccountNumber: "None",
          permitStatus: "none",
          monthlyRevenue: session.monthlySales || 8000,
          hasSLA: false,
          deleted_at: null,
          referrals: 0,
          localSpend: 0,
          taxesPaid: 0,
          fundingReceived: 0
        };
        
        // Replace or prepend so it manifests on-screen
        const nextList = [newBusiness, ...list.filter((b: any) => b.id !== 'b-gugulethu-trader')];
        localStorage.setItem(key, JSON.stringify(nextList));
        window.dispatchEvent(new Event('db_updated'));
      }
    } catch (e: any) {
      console.warn('LocalStorage not available for account writing.', e?.message || e);
    }
    
    return businessId;
  }

  async calculateInitialScore(session: WhatsAppSession): Promise<number> {
    let score = TRUST_SCORE_FLOOR; // base score starts at the floor
    if (session.location) score += 100; // location provided
    if (session.businessType) score += 100; // group segment identified
    if (session.monthlySales && session.monthlySales > 5000) score += 100; // revenue threshold
    return score;
  }

  async startOnboarding(phone: string): Promise<string> {
    const response = `👋 *Welcome to SMME411!*\n\nI'm your WhatsApp business assistant. Let's get you set up and funding-ready in 5 minutes.\n\n📝 What is your *Business Name*?`;
    await this.createSession(phone, { step: 'business_name' });
    return response;
  }
  
  async processResponse(phone: string, message: string): Promise<string> {
    const session = await this.getSession(phone);
    const textMsg = message.trim();
    let reply = '';
    
    switch (session.step) {
      case 'business_name':
        session.businessName = textMsg;
        session.step = 'business_type';
        reply = `Great! What type of business do you run?\n\n1️⃣ Spaza Shop\n2️⃣ Small Business\n3️⃣ Cooperative\n\n_Reply with the number (1, 2, or 3)._`;
        break;
        
      case 'business_type':
        const opt = parseInt(textMsg);
        if (opt === 1 || textMsg.toLowerCase().includes('spaza')) {
          session.businessType = 'spaza';
        } else if (opt === 3 || textMsg.toLowerCase().includes('coop')) {
          session.businessType = 'cooperative';
        } else {
          session.businessType = 'small_business';
        }
        session.step = 'location';
        reply = `Where is your business located?\n\n_Example: Soweto, Johannesburg_`;
        break;
        
      case 'location':
        session.location = textMsg;
        session.step = 'monthly_sales';
        reply = `What are your average monthly sales (in South African Rands)?\n\n_Example: 15000_`;
        break;
        
      case 'monthly_sales':
        const amount = parseFloat(textMsg.replace(/[^0-9.]/g, ''));
        session.monthlySales = isNaN(amount) ? 8000 : amount;
        session.step = 'complete';
        
        // Create account in standard simulation state
        await this.createAccount(session);
        
        // Generate initial trust score
        const initialScore = await this.calculateInitialScore(session);
        
        reply = `✅ *Account created successfully!*\n\n📊 *Your initial Trust Score: ${initialScore}/${TRUST_SCORE_MAX}*\n\n💡 *Immediate Next Steps:*\n• Log your first sale (\`sale 150\`) (+20 points)\n• Open a business wallet to collect client payments\n• Upload a photo of stock to expand buying pools\n\n_Type "help" to display all operational commands._`;
        break;
        
      default:
        reply = `👋 Hi! You are already fully onboarded.\nType "*help*" to see available commands.`;
        break;
    }
    
    await this.updateSession(phone, session);
    return reply;
  }
}

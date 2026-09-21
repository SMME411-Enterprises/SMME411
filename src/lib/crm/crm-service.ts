// src/lib/crm/crm-service.ts
import {
  CRMContact,
  CRMDeal,
  CRMInteraction,
  CRMOutreachCampaign,
  CRMTemplate,
  CRMQuote,
  CRMMetrics,
  ContactStage,
  DealStage
} from '../../types/crm';
import { api } from '../api/APIClient';

// Pre-written message copy for the outreach composer -- this is static
// template *content* (like the ID-verification failure copy in
// src/lib/errors/user-friendly-errors.ts), not a claim about live
// business data, so it stays as plain frontend constants.
export const INITIAL_TEMPLATES: CRMTemplate[] = [
  {
    id: 'tpl_welcome_wa',
    name: 'WhatsApp Welcome & Loyalty Opt-In',
    category: 'welcome',
    channel: 'whatsapp',
    body: 'Sanibonani {{contact_name}}! 🎉 Thank you for visiting {{business_name}}. You have been registered for our Spaza VIP Rewards program. Reply YES to receive weekly exclusive specials and bulk discounts on your phone. (Reply STOP to opt-out anytime).',
    variables: ['contact_name', 'business_name']
  },
  {
    id: 'tpl_promo_fmcg',
    name: 'Weekend FMCG Bulk Special',
    category: 'promotion',
    channel: 'whatsapp',
    body: 'Dumelang {{contact_name}}! 🌽 Super Weekend Savings at {{business_name}}: 10kg Maize Meal + 2L Cooking Oil + 10kg Sugar combo for only R{{combo_price}}! Valid until Sunday or while stocks last in {{township}}. Visit us today!',
    variables: ['contact_name', 'business_name', 'combo_price', 'township']
  },
  {
    id: 'tpl_layaway_due',
    name: 'Layaway / Stokvel Installment Reminder',
    category: 'layaway_reminder',
    channel: 'sms',
    body: 'Reminder: Dear {{contact_name}}, your layaway balance of R{{balance}} for {{order_title}} at {{business_name}} is due on {{due_date}}. Pay via Kazang EFT or in-store. Enquiries: {{phone}}.',
    variables: ['contact_name', 'balance', 'order_title', 'business_name', 'due_date', 'phone']
  },
  {
    id: 'tpl_quote_dispatch',
    name: 'Wholesale B2B Pro-Forma Quotation',
    category: 'quote',
    channel: 'email',
    subject: 'Pro-Forma Quote #{{quote_number}} - {{business_name}}',
    body: 'Dear {{contact_name}},\n\nPlease find attached the official quotation #{{quote_number}} for {{business_name}} (Valued at R{{total_amount}}).\n\nBank: {{bank_name}}\nAccount: {{account_number}}\n\nPlease use Quote #{{quote_number}} as payment reference.\n\nWarm regards,\n{{owner_name}}\n{{business_name}}',
    variables: ['contact_name', 'quote_number', 'business_name', 'total_amount', 'bank_name', 'account_number', 'owner_name']
  },
  {
    id: 'tpl_reorder_b2b',
    name: 'Wholesale Weekly Stock Replenishment',
    category: 'reorder',
    channel: 'whatsapp',
    body: 'Hi {{contact_name}}, weekly restocking for {{company_name}} is now open. We have fresh bread, dairy, and cold drinks in stock with free local delivery in {{township}}. Send us your order list by 3 PM for early morning delivery! 🚚',
    variables: ['contact_name', 'company_name', 'township']
  }
];

// Every method here now calls the real, per-business-authenticated
// backend (backend/routes/crm.js), backed by Supabase
// (supabase/migrations/403_crm_schema.sql). This used to be a localStorage-
// only client: everything lived in the current browser and was invisible
// to the backend, other devices, or any other user, despite the UI
// presenting it as saved business records.
class CRMService {
  async getContacts(filters?: { type?: string; stage?: ContactStage | 'all'; search?: string }): Promise<CRMContact[]> {
    const params = new URLSearchParams();
    if (filters?.type && filters.type !== 'all') params.set('type', filters.type);
    if (filters?.stage && filters.stage !== 'all') params.set('stage', filters.stage);
    if (filters?.search) params.set('search', filters.search);
    const qs = params.toString();
    const data = await api.get<{ success: boolean; contacts: CRMContact[] }>(`/crm/contacts${qs ? `?${qs}` : ''}`);
    return data.contacts;
  }

  async addContact(contact: Omit<CRMContact, 'id' | 'createdAt' | 'updatedAt'>): Promise<CRMContact> {
    const data = await api.post<{ success: boolean; contact: CRMContact }>('/crm/contacts', contact);
    return data.contact;
  }

  async updateContact(id: string, updates: Partial<CRMContact>): Promise<CRMContact> {
    const data = await api.put<{ success: boolean; contact: CRMContact }>(`/crm/contacts/${id}`, updates);
    return data.contact;
  }

  async deleteContact(id: string): Promise<boolean> {
    const data = await api.delete<{ success: boolean }>(`/crm/contacts/${id}`);
    return data.success;
  }

  async addNoteToContact(contactId: string, author: string, text: string): Promise<CRMContact> {
    const data = await api.post<{ success: boolean; contact: CRMContact }>(`/crm/contacts/${contactId}/notes`, { author, text });
    return data.contact;
  }

  async generateAiRecommendation(contactId: string): Promise<{ recommendation: string; generatedAt: string }> {
    return api.post<{ recommendation: string; generatedAt: string }>(`/crm/contacts/${contactId}/ai-recommendation`, {});
  }

  // --- Deals ---
  async getDeals(): Promise<CRMDeal[]> {
    const data = await api.get<{ success: boolean; deals: CRMDeal[] }>('/crm/deals');
    return data.deals;
  }

  async addDeal(deal: Omit<CRMDeal, 'id' | 'createdAt' | 'updatedAt'>): Promise<CRMDeal> {
    const data = await api.post<{ success: boolean; deal: CRMDeal }>('/crm/deals', deal);
    return data.deal;
  }

  async updateDeal(id: string, updates: Partial<CRMDeal>): Promise<CRMDeal> {
    const data = await api.put<{ success: boolean; deal: CRMDeal }>(`/crm/deals/${id}`, updates);
    return data.deal;
  }

  async moveDealStage(dealId: string, nextStage: DealStage): Promise<CRMDeal> {
    const data = await api.put<{ success: boolean; deal: CRMDeal }>(`/crm/deals/${dealId}/stage`, { stage: nextStage });
    return data.deal;
  }

  async deleteDeal(id: string): Promise<boolean> {
    const data = await api.delete<{ success: boolean }>(`/crm/deals/${id}`);
    return data.success;
  }

  // --- Interactions ---
  async getInteractions(contactId?: string): Promise<CRMInteraction[]> {
    const qs = contactId ? `?contactId=${encodeURIComponent(contactId)}` : '';
    const data = await api.get<{ success: boolean; interactions: CRMInteraction[] }>(`/crm/interactions${qs}`);
    return data.interactions;
  }

  async addInteraction(interaction: Omit<CRMInteraction, 'id'>): Promise<CRMInteraction> {
    const data = await api.post<{ success: boolean; interaction: CRMInteraction }>('/crm/interactions', interaction);
    return data.interaction;
  }

  // --- Templates & Campaigns ---
  getTemplates(): CRMTemplate[] {
    return INITIAL_TEMPLATES;
  }

  async getCampaigns(): Promise<CRMOutreachCampaign[]> {
    const data = await api.get<{ success: boolean; campaigns: CRMOutreachCampaign[] }>('/crm/campaigns');
    return data.campaigns;
  }

  async createCampaign(campaign: {
    title: string;
    channel: CRMOutreachCampaign['channel'];
    targetSegment: CRMOutreachCampaign['targetSegment'];
    templateId?: string;
    content: string;
  }): Promise<CRMOutreachCampaign> {
    const data = await api.post<{ success: boolean; campaign: CRMOutreachCampaign }>('/crm/campaigns', campaign);
    return data.campaign;
  }

  // --- Quotes ---
  async getQuotes(): Promise<CRMQuote[]> {
    const data = await api.get<{ success: boolean; quotes: CRMQuote[] }>('/crm/quotes');
    return data.quotes;
  }

  async addQuote(quote: Omit<CRMQuote, 'id' | 'quoteNumber'>): Promise<CRMQuote> {
    const data = await api.post<{ success: boolean; quote: CRMQuote }>('/crm/quotes', quote);
    return data.quote;
  }

  async updateQuoteStatus(id: string, status: CRMQuote['status']): Promise<CRMQuote> {
    const data = await api.put<{ success: boolean; quote: CRMQuote }>(`/crm/quotes/${id}`, { status });
    return data.quote;
  }

  // --- Metrics ---
  async getMetrics(): Promise<CRMMetrics> {
    const data = await api.get<{ success: boolean; analytics: CRMMetrics }>('/crm/analytics');
    return data.analytics;
  }
}

export const crmService = new CRMService();

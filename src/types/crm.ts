// src/types/crm.ts
export type ContactType = 'retail_customer' | 'wholesale_client' | 'supplier' | 'partner' | 'funder';

export type ContactStage = 
  | 'lead' 
  | 'contacted' 
  | 'nurturing' 
  | 'verified' 
  | 'active_client' 
  | 'vip_client' 
  | 'at_risk' 
  | 'churned';

export type DealStage = 
  | 'prospecting' 
  | 'qualification' 
  | 'proposal_quote' 
  | 'negotiation' 
  | 'closed_won' 
  | 'closed_lost' 
  | 'invoiced' 
  | 'paid';

export type PreferredChannel = 'whatsapp' | 'sms' | 'email' | 'phone' | 'in_person';

export type InteractionType = 'call' | 'whatsapp' | 'sms' | 'email' | 'in_person' | 'purchase' | 'quote' | 'note';

export interface CRMNote {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface CRMContact {
  id: string;
  name: string;
  companyName?: string;
  role?: string;
  type: ContactType;
  email?: string;
  phone: string;
  whatsapp?: string;
  address?: string;
  township: string;
  province: string;
  stage: ContactStage;
  leadScore: number; // 0 - 100
  tags: string[];
  notes: CRMNote[];
  totalPurchases: number; // ZAR value
  orderCount: number;
  lastInteractionDate: string;
  popiaConsent: boolean;
  consentDate?: string;
  preferredChannel: PreferredChannel;
  creditLimit?: number;
  outstandingBalance?: number;
  createdAt: string;
  updatedAt: string;
  churnRisk?: 'low' | 'medium' | 'high';
  aiRecommendation?: string;
  aiRecommendationGeneratedAt?: string;
}

export interface CRMDealProduct {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface CRMDeal {
  id: string;
  contactId: string;
  contactName: string;
  contactPhone?: string;
  companyName?: string;
  title: string;
  value: number; // ZAR
  stage: DealStage;
  probability: number; // 0 - 100 %
  expectedCloseDate: string;
  products: CRMDealProduct[];
  paymentTerms: 'immediate' | 'cod' | 'net7' | 'net15' | 'net30' | 'layaway';
  paymentStatus: 'unpaid' | 'partial' | 'paid' | 'overdue';
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface CRMInteraction {
  id: string;
  contactId: string;
  contactName: string;
  type: InteractionType;
  summary: string;
  details?: string;
  timestamp: string;
  staffName: string;
  outcome?: string;
  value?: number;
}

export interface CRMTemplate {
  id: string;
  name: string;
  category: 'welcome' | 'promotion' | 'layaway_reminder' | 'payment_reminder' | 'loyalty_voucher' | 'quote' | 'reorder';
  channel: 'whatsapp' | 'sms' | 'email';
  subject?: string;
  body: string;
  variables: string[];
}

export interface CRMOutreachCampaign {
  id: string;
  title: string;
  channel: 'whatsapp' | 'sms' | 'email';
  targetSegment: ContactType | 'all' | 'vip' | 'at_risk';
  templateId?: string;
  content: string;
  totalRecipients: number;
  sentCount: number;
  deliveredCount: number;
  failedCount: number;
  optedOutCount: number;
  // Real reply/engagement attribution isn't tracked yet -- always 0 rather
  // than a fabricated percentage (see backend/routes/crm.js).
  responseCount: number;
  status: 'draft' | 'scheduled' | 'sending' | 'completed' | 'failed';
  sentAt?: string;
  createdAt: string;
}

export interface CRMQuote {
  id: string;
  quoteNumber: string;
  contactId: string;
  contactName: string;
  contactEmail?: string;
  contactPhone?: string;
  issueDate: string;
  expiryDate: string;
  items: CRMDealProduct[];
  subtotal: number;
  vat: number;
  total: number;
  status: 'draft' | 'sent' | 'accepted' | 'declined' | 'converted_invoice';
  terms: string;
  paymentBank?: string;
  bankAccountNumber?: string;
}

export interface CRMMetrics {
  totalContacts: number;
  retailCustomers: number;
  wholesaleClients: number;
  fmcgSuppliers: number;
  activeDealsCount: number;
  totalPipelineValue: number;
  weightedPipelineValue: number;
  closedWonRevenue: number;
  averageDealSize: number;
  customerRetentionRate: number; // percentage
  popiaConsentRate: number; // percentage
  churnRiskCount: number;
  highValueVIPCount: number;
}

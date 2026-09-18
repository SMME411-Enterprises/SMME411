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
  ContactType,
  DealStage
} from '../../types/crm';

const CONTACTS_STORAGE_KEY = 'smme411_crm_contacts_v1';
const DEALS_STORAGE_KEY = 'smme411_crm_deals_v1';
const INTERACTIONS_STORAGE_KEY = 'smme411_crm_interactions_v1';
const CAMPAIGNS_STORAGE_KEY = 'smme411_crm_campaigns_v1';
const QUOTES_STORAGE_KEY = 'smme411_crm_quotes_v1';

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
    body: 'Dear {{contact_name}},\n\nPlease find attached the official quotation #{{quote_number}} for {{business_name}} (Valued at R{{total_amount}}).\n\nBank: {{bank_name}}\nAccount: {{account_number}}\nBranch Code: 250655\n\nPlease use Quote #{{quote_number}} as payment reference.\n\nWarm regards,\n{{owner_name}}\n{{business_name}}',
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

export const INITIAL_CONTACTS: CRMContact[] = [
  {
    id: 'cnt_001',
    name: 'Nomsa Dlamini',
    companyName: 'Mama Dlamini Catering & Events',
    role: 'Managing Director',
    type: 'wholesale_client',
    email: 'nomsa@dlaminicatering.co.za',
    phone: '072 555 1892',
    whatsapp: '+27725551892',
    address: 'Section 4, Stand 1042',
    township: 'Gugulethu',
    province: 'Western Cape',
    stage: 'vip_client',
    leadScore: 94,
    tags: ['VIP Buyer', 'Catering', 'Weekly Wholesale', 'Fast Payer'],
    notes: [
      { id: 'n1', author: 'Sipho (Sales)', text: 'Orders bulk flour, rice, and cooking oil every Tuesday morning.', createdAt: '2026-08-10T08:30:00Z' },
      { id: 'n2', author: 'Sipho (Sales)', text: 'Requested 30-day invoice terms for funeral society catering project.', createdAt: '2026-08-12T14:15:00Z' }
    ],
    totalPurchases: 48500,
    orderCount: 18,
    lastInteractionDate: '2026-08-12T14:15:00Z',
    popiaConsent: true,
    consentDate: '2026-01-15T10:00:00Z',
    preferredChannel: 'whatsapp',
    creditLimit: 15000,
    outstandingBalance: 3200,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: '2026-08-12T14:15:00Z',
    churnRisk: 'low',
    aiRecommendation: 'Offer 5% bulk discount on next 200kg flour order to lock in monthly exclusivity.'
  },
  {
    id: 'cnt_002',
    name: 'Bongani Khumalo',
    companyName: 'Khumalo Corner Fast Foods',
    role: 'Owner & Chef',
    type: 'wholesale_client',
    email: 'bongani@khumalofastfoods.co.za',
    phone: '083 411 9021',
    whatsapp: '+27834119021',
    address: 'NY 112, Shop 5',
    township: 'Gugulethu',
    province: 'Western Cape',
    stage: 'active_client',
    leadScore: 82,
    tags: ['Kota Shop', 'Daily Buyer', 'Cash On Delivery'],
    notes: [
      { id: 'n3', author: 'Thabo', text: 'Buys polony, cheese slices, chips potatoes, and atchar daily.', createdAt: '2026-08-08T09:00:00Z' }
    ],
    totalPurchases: 24600,
    orderCount: 42,
    lastInteractionDate: '2026-08-13T11:20:00Z',
    popiaConsent: true,
    consentDate: '2026-02-01T11:00:00Z',
    preferredChannel: 'whatsapp',
    creditLimit: 5000,
    outstandingBalance: 850,
    createdAt: '2026-02-01T11:00:00Z',
    updatedAt: '2026-08-13T11:20:00Z',
    churnRisk: 'low',
    aiRecommendation: 'Suggest bundling cold beverage cans with his weekly potato sack deliveries.'
  },
  {
    id: 'cnt_003',
    name: 'Gareth Mokoena',
    companyName: 'Tiger Brands Wholesale Depot',
    role: 'Regional Accounts Manager',
    type: 'supplier',
    email: 'gmokoena@tigerbrands-rep.co.za',
    phone: '011 840 4000',
    whatsapp: '+27118404000',
    address: 'Epping Industrial 2',
    township: 'Cape Town Central',
    province: 'Western Cape',
    stage: 'verified',
    leadScore: 88,
    tags: ['Tier-1 Supplier', 'FMCG Distributor', 'Credit Facility'],
    notes: [
      { id: 'n4', author: 'Director', text: 'Approved R50,000 14-day trade float for Ace Maize and Jungle Oats stock.', createdAt: '2026-07-20T16:00:00Z' }
    ],
    totalPurchases: 142000,
    orderCount: 12,
    lastInteractionDate: '2026-08-09T10:00:00Z',
    popiaConsent: true,
    consentDate: '2026-01-10T09:00:00Z',
    preferredChannel: 'email',
    creditLimit: 50000,
    outstandingBalance: 12500,
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-08-09T10:00:00Z',
    churnRisk: 'low',
    aiRecommendation: 'Review invoice discount rebates before month-end order window closes.'
  },
  {
    id: 'cnt_004',
    name: 'Zanele Sithole',
    companyName: 'Local Resident / Stokvel Treasurer',
    role: 'Community Stokvel Leader',
    type: 'retail_customer',
    email: 'zanele.sithole@gmail.com',
    phone: '076 991 3284',
    whatsapp: '+27769913284',
    address: 'Zone 2, House 48',
    township: 'Langa',
    province: 'Western Cape',
    stage: 'nurturing',
    leadScore: 71,
    tags: ['Stokvel Grocery Club', 'December Bulk Buyer', 'Loyalty Member'],
    notes: [
      { id: 'n5', author: 'Sipho', text: 'Organizing 25-member December meat & grocery hamper collection.', createdAt: '2026-08-01T15:00:00Z' }
    ],
    totalPurchases: 12800,
    orderCount: 6,
    lastInteractionDate: '2026-08-05T12:30:00Z',
    popiaConsent: true,
    consentDate: '2026-03-12T14:00:00Z',
    preferredChannel: 'whatsapp',
    creditLimit: 2000,
    outstandingBalance: 0,
    createdAt: '2026-03-12T14:00:00Z',
    updatedAt: '2026-08-05T12:30:00Z',
    churnRisk: 'medium',
    aiRecommendation: 'Send early-bird Stokvel Hamper quotation with 3-part layaway payment plan.'
  },
  {
    id: 'cnt_005',
    name: 'Sello Ramaphosa',
    companyName: 'SEDA Enterprise Development Unit',
    role: 'Senior SMME Business Advisor',
    type: 'funder',
    email: 'sramaphosa@seda.org.za',
    phone: '021 487 3600',
    whatsapp: '+27214873600',
    address: 'The Towers, Hertzog Blvd',
    township: 'Foreshore',
    province: 'Western Cape',
    stage: 'verified',
    leadScore: 90,
    tags: ['Government Grant', 'SEDA Tech Transfer', 'Asset Funding'],
    notes: [
      { id: 'n6', author: 'Director', text: 'Reviewed compliant Trust Score (785). Invited business for R250k grant review.', createdAt: '2026-08-11T11:00:00Z' }
    ],
    totalPurchases: 0,
    orderCount: 0,
    lastInteractionDate: '2026-08-11T11:00:00Z',
    popiaConsent: true,
    consentDate: '2026-01-20T10:00:00Z',
    preferredChannel: 'email',
    createdAt: '2026-01-20T10:00:00Z',
    updatedAt: '2026-08-11T11:00:00Z',
    churnRisk: 'low',
    aiRecommendation: 'Submit verified CIPC COR14.3 and 6-month bank statement OCR pack before Friday deadline.'
  },
  {
    id: 'cnt_006',
    name: 'Lerato Mabena',
    companyName: 'Township Chamber of Commerce',
    role: 'Regional Liaison Officer',
    type: 'partner',
    email: 'lerato@townshipchamber.org.za',
    phone: '081 234 5678',
    whatsapp: '+27812345678',
    address: 'Community Center, Klipfontein Rd',
    township: 'Athlone',
    province: 'Western Cape',
    stage: 'active_client',
    leadScore: 78,
    tags: ['Strategic Partner', 'Bulk Procurement', 'Municipal Zone Captain'],
    notes: [
      { id: 'n7', author: 'Sipho', text: 'Coordinating merchant supplier accreditation for municipal vendor list.', createdAt: '2026-07-28T13:40:00Z' }
    ],
    totalPurchases: 8400,
    orderCount: 3,
    lastInteractionDate: '2026-08-04T10:15:00Z',
    popiaConsent: true,
    consentDate: '2026-02-14T11:00:00Z',
    preferredChannel: 'whatsapp',
    createdAt: '2026-02-14T11:00:00Z',
    updatedAt: '2026-08-04T10:15:00Z',
    churnRisk: 'low',
    aiRecommendation: 'Schedule quarterly joint vendor compliance workshop.'
  },
  {
    id: 'cnt_007',
    name: 'Patrick Ndlovu',
    companyName: 'Ndlovu Builders & Hardware Spaza',
    role: 'Proprietor',
    type: 'wholesale_client',
    email: 'patrick@ndlovuhardware.co.za',
    phone: '079 812 4433',
    whatsapp: '+27798124433',
    address: 'Klipfontein Main Road',
    township: 'Gugulethu',
    province: 'Western Cape',
    stage: 'at_risk',
    leadScore: 55,
    tags: ['Hardware Supply', 'Overdue Balance', 'Needs Follow-up'],
    notes: [
      { id: 'n8', author: 'Thabo', text: 'Has not placed cement & tools order in 28 days. Has R1,800 outstanding.', createdAt: '2026-08-02T16:00:00Z' }
    ],
    totalPurchases: 18900,
    orderCount: 8,
    lastInteractionDate: '2026-07-16T14:20:00Z',
    popiaConsent: true,
    consentDate: '2026-03-01T09:00:00Z',
    preferredChannel: 'phone',
    creditLimit: 3000,
    outstandingBalance: 1800,
    createdAt: '2026-03-01T09:00:00Z',
    updatedAt: '2026-08-02T16:00:00Z',
    churnRisk: 'high',
    aiRecommendation: 'Dispatch personal visit by Field Officer with tailored settlement installment plan.'
  }
];

export const INITIAL_DEALS: CRMDeal[] = [
  {
    id: 'deal_101',
    contactId: 'cnt_001',
    contactName: 'Nomsa Dlamini',
    contactPhone: '072 555 1892',
    companyName: 'Mama Dlamini Catering & Events',
    title: 'Monthly Bulk FMCG Staple Supply (Aug 2026)',
    value: 16500,
    stage: 'proposal_quote',
    probability: 80,
    expectedCloseDate: '2026-08-20',
    products: [
      { id: 'p1', name: 'Ace Super Maize Meal 10kg (x30)', quantity: 30, unitPrice: 135, totalPrice: 4050 },
      { id: 'p2', name: 'Sunflower Cooking Oil 5L (x20)', quantity: 20, unitPrice: 185, totalPrice: 3700 },
      { id: 'p3', name: 'White Star Rice 10kg (x25)', quantity: 25, unitPrice: 190, totalPrice: 4750 },
      { id: 'p4', name: 'Sugar Brown 10kg (x20)', quantity: 20, unitPrice: 200, totalPrice: 4000 }
    ],
    paymentTerms: 'net15',
    paymentStatus: 'unpaid',
    createdAt: '2026-08-10T10:00:00Z',
    updatedAt: '2026-08-12T14:30:00Z',
    notes: 'Quotation sent via WhatsApp PDF. Waiting for signature confirmation.'
  },
  {
    id: 'deal_102',
    contactId: 'cnt_002',
    contactName: 'Bongani Khumalo',
    contactPhone: '083 411 9021',
    companyName: 'Khumalo Corner Fast Foods',
    title: 'Weekly Kota Bread & Cold Meats Standing Order',
    value: 4200,
    stage: 'closed_won',
    probability: 100,
    expectedCloseDate: '2026-08-14',
    products: [
      { id: 'p5', name: 'Albany Superior White Bread Loaves (x60)', quantity: 60, unitPrice: 18.5, totalPrice: 1110 },
      { id: 'p6', name: 'French Polony 2.5kg (x10)', quantity: 10, unitPrice: 95, totalPrice: 950 },
      { id: 'p7', name: 'Gouda Cheese Slices 1kg (x8)', quantity: 8, unitPrice: 140, totalPrice: 1120 },
      { id: 'p8', name: 'Crispy Fries Frozen 10kg (x4)', quantity: 4, unitPrice: 255, totalPrice: 1020 }
    ],
    paymentTerms: 'cod',
    paymentStatus: 'paid',
    createdAt: '2026-08-12T08:00:00Z',
    updatedAt: '2026-08-13T12:00:00Z',
    notes: 'Delivered and settled via Kazang card tap.'
  },
  {
    id: 'deal_103',
    contactId: 'cnt_004',
    contactName: 'Zanele Sithole',
    contactPhone: '076 991 3284',
    companyName: 'Langa Community Stokvel Club',
    title: 'Year-End 25-Hamper Bulk Grocery Layaway',
    value: 31250,
    stage: 'negotiation',
    probability: 65,
    expectedCloseDate: '2026-08-28',
    products: [
      { id: 'p9', name: 'Deluxe Festive Hamper Package (x25)', quantity: 25, unitPrice: 1250, totalPrice: 31250 }
    ],
    paymentTerms: 'layaway',
    paymentStatus: 'partial',
    createdAt: '2026-08-02T11:00:00Z',
    updatedAt: '2026-08-10T16:00:00Z',
    notes: 'First deposit of R6,250 received into business bank account.'
  },
  {
    id: 'deal_104',
    contactId: 'cnt_007',
    contactName: 'Patrick Ndlovu',
    contactPhone: '079 812 4433',
    companyName: 'Ndlovu Builders & Hardware Spaza',
    title: 'Hardware Timber & Cement Restock Deal',
    value: 9500,
    stage: 'qualification',
    probability: 40,
    expectedCloseDate: '2026-08-30',
    products: [
      { id: 'p10', name: 'PPC Surebuild Cement 50kg (x50)', quantity: 50, unitPrice: 110, totalPrice: 5500 },
      { id: 'p11', name: 'Corrugated Iron Roofing Sheets (x20)', quantity: 20, unitPrice: 200, totalPrice: 4000 }
    ],
    paymentTerms: 'cod',
    paymentStatus: 'unpaid',
    createdAt: '2026-08-05T14:00:00Z',
    updatedAt: '2026-08-08T09:30:00Z',
    notes: 'Conditional on clearance of existing R1,800 overdue balance.'
  }
];

export const INITIAL_INTERACTIONS: CRMInteraction[] = [
  {
    id: 'int_01',
    contactId: 'cnt_001',
    contactName: 'Nomsa Dlamini',
    type: 'whatsapp',
    summary: 'Dispatched Pro-Forma Quote #Q-2026-084 for bulk catering order.',
    details: 'Sent official PDF quote with 15-day payment term schedule via WhatsApp Business API.',
    timestamp: '2026-08-12T14:15:00Z',
    staffName: 'Sipho (Field Officer)',
    outcome: 'Quote viewed, agreement in progress',
    value: 16500
  },
  {
    id: 'int_02',
    contactId: 'cnt_002',
    contactName: 'Bongani Khumalo',
    type: 'purchase',
    summary: 'Completed daily standing order delivery and Kazang POS tap settlement.',
    details: '60 bread loaves and fresh cold meats delivered to NY 112 shop.',
    timestamp: '2026-08-13T11:20:00Z',
    staffName: 'Thabo (Driver)',
    outcome: 'Paid in Full (R4,200)',
    value: 4200
  },
  {
    id: 'int_03',
    contactId: 'cnt_005',
    contactName: 'Sello Ramaphosa',
    type: 'call',
    summary: 'Grant technical review call with SEDA Enterprise Advisor.',
    details: 'Advisor confirmed SMME411 verified passport meets Tier-1 eligibility criteria for R250k capital grant.',
    timestamp: '2026-08-11T11:00:00Z',
    staffName: 'Director (Managing Owner)',
    outcome: 'Meeting scheduled for document audit',
    value: 250000
  }
];

export const INITIAL_CAMPAIGNS: CRMOutreachCampaign[] = [
  {
    id: 'cmp_01',
    title: 'Gugulethu FMCG Weekend Price Drop Broadcast',
    channel: 'whatsapp',
    targetSegment: 'wholesale_client',
    content: 'Dumelang! Weekend wholesale specials live at Gugulethu Spaza Traders. Flour, rice and oil combos at wholesale depot prices. Reply 1 to order.',
    totalRecipients: 48,
    sentCount: 48,
    deliveredCount: 47,
    responseCount: 19,
    status: 'completed',
    sentAt: '2026-08-08T09:00:00Z',
    createdAt: '2026-08-07T14:00:00Z'
  },
  {
    id: 'cmp_02',
    title: 'Stokvel Christmas Hamper Early-Bird Layaway SMS',
    channel: 'sms',
    targetSegment: 'retail_customer',
    content: 'Lock in your 2026 December Grocery Hamper today with only R250 deposit. Zero price increases guaranteed. Visit us in Zone 4.',
    totalRecipients: 110,
    sentCount: 110,
    deliveredCount: 108,
    responseCount: 34,
    status: 'completed',
    sentAt: '2026-08-01T10:30:00Z',
    createdAt: '2026-07-31T16:00:00Z'
  }
];

export const INITIAL_QUOTES: CRMQuote[] = [
  {
    id: 'quo_01',
    quoteNumber: 'Q-2026-084',
    contactId: 'cnt_001',
    contactName: 'Nomsa Dlamini',
    contactEmail: 'nomsa@dlaminicatering.co.za',
    contactPhone: '072 555 1892',
    issueDate: '2026-08-10',
    expiryDate: '2026-08-24',
    items: [
      { id: 'p1', name: 'Ace Super Maize Meal 10kg (x30)', quantity: 30, unitPrice: 135, totalPrice: 4050 },
      { id: 'p2', name: 'Sunflower Cooking Oil 5L (x20)', quantity: 20, unitPrice: 185, totalPrice: 3700 },
      { id: 'p3', name: 'White Star Rice 10kg (x25)', quantity: 25, unitPrice: 190, totalPrice: 4750 },
      { id: 'p4', name: 'Sugar Brown 10kg (x20)', quantity: 20, unitPrice: 200, totalPrice: 4000 }
    ],
    subtotal: 16500,
    vat: 0, // SMME micro-exemption or standard
    total: 16500,
    status: 'sent',
    terms: 'Payment due within 15 days of delivery. Ownership remains with supplier until settled in full.',
    paymentBank: 'Standard Bank of South Africa',
    bankAccountNumber: '10198273645'
  }
];

class CRMService {
  private contacts: CRMContact[] = [];
  private deals: CRMDeal[] = [];
  private interactions: CRMInteraction[] = [];
  private campaigns: CRMOutreachCampaign[] = [];
  private quotes: CRMQuote[] = [];
  private templates: CRMTemplate[] = INITIAL_TEMPLATES;
  private isInitialized = false;

  constructor() {
    this.init();
  }

  private init() {
    if (this.isInitialized) return;
    try {
      if (typeof window !== 'undefined') {
        const storedContacts = localStorage.getItem(CONTACTS_STORAGE_KEY);
        const storedDeals = localStorage.getItem(DEALS_STORAGE_KEY);
        const storedInteractions = localStorage.getItem(INTERACTIONS_STORAGE_KEY);
        const storedCampaigns = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
        const storedQuotes = localStorage.getItem(QUOTES_STORAGE_KEY);

        this.contacts = storedContacts ? JSON.parse(storedContacts) : INITIAL_CONTACTS;
        this.deals = storedDeals ? JSON.parse(storedDeals) : INITIAL_DEALS;
        this.interactions = storedInteractions ? JSON.parse(storedInteractions) : INITIAL_INTERACTIONS;
        this.campaigns = storedCampaigns ? JSON.parse(storedCampaigns) : INITIAL_CAMPAIGNS;
        this.quotes = storedQuotes ? JSON.parse(storedQuotes) : INITIAL_QUOTES;
      } else {
        this.contacts = INITIAL_CONTACTS;
        this.deals = INITIAL_DEALS;
        this.interactions = INITIAL_INTERACTIONS;
        this.campaigns = INITIAL_CAMPAIGNS;
        this.quotes = INITIAL_QUOTES;
      }
    } catch (e) {
      console.warn('[CRMService] Could not parse stored CRM data, using seeds', e);
      this.contacts = INITIAL_CONTACTS;
      this.deals = INITIAL_DEALS;
      this.interactions = INITIAL_INTERACTIONS;
      this.campaigns = INITIAL_CAMPAIGNS;
      this.quotes = INITIAL_QUOTES;
    }
    this.isInitialized = true;
  }

  private save() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(this.contacts));
      localStorage.setItem(DEALS_STORAGE_KEY, JSON.stringify(this.deals));
      localStorage.setItem(INTERACTIONS_STORAGE_KEY, JSON.stringify(this.interactions));
      localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(this.campaigns));
      localStorage.setItem(QUOTES_STORAGE_KEY, JSON.stringify(this.quotes));
    } catch (e) {
      console.warn('[CRMService] Failed to persist CRM state', e);
    }
  }

  // --- Contacts ---
  getContacts(filters?: { type?: ContactType | 'all'; stage?: ContactStage | 'all'; search?: string }): CRMContact[] {
    this.init();
    let result = [...this.contacts];

    if (filters) {
      if (filters.type && filters.type !== 'all') {
        result = result.filter(c => c.type === filters.type);
      }
      if (filters.stage && filters.stage !== 'all') {
        result = result.filter(c => c.stage === filters.stage);
      }
      if (filters.search && filters.search.trim() !== '') {
        const query = filters.search.toLowerCase().trim();
        result = result.filter(c => 
          c.name.toLowerCase().includes(query) ||
          (c.companyName && c.companyName.toLowerCase().includes(query)) ||
          c.phone.includes(query) ||
          c.township.toLowerCase().includes(query) ||
          c.tags.some(t => t.toLowerCase().includes(query))
        );
      }
    }

    return result;
  }

  getContactById(id: string): CRMContact | undefined {
    this.init();
    return this.contacts.find(c => c.id === id);
  }

  addContact(contact: Omit<CRMContact, 'id' | 'createdAt' | 'updatedAt'>): CRMContact {
    this.init();
    const newContact: CRMContact = {
      ...contact,
      id: `cnt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.contacts.unshift(newContact);
    this.save();
    return newContact;
  }

  updateContact(id: string, updates: Partial<CRMContact>): CRMContact | null {
    this.init();
    const index = this.contacts.findIndex(c => c.id === id);
    if (index === -1) return null;

    this.contacts[index] = {
      ...this.contacts[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.save();
    return this.contacts[index];
  }

  deleteContact(id: string): boolean {
    this.init();
    const beforeCount = this.contacts.length;
    this.contacts = this.contacts.filter(c => c.id !== id);
    this.deals = this.deals.filter(d => d.contactId !== id);
    this.save();
    return this.contacts.length < beforeCount;
  }

  addNoteToContact(contactId: string, author: string, text: string): CRMContact | null {
    this.init();
    const contact = this.contacts.find(c => c.id === contactId);
    if (!contact) return null;

    const note = {
      id: `n_${Date.now()}`,
      author,
      text,
      createdAt: new Date().toISOString()
    };

    contact.notes.unshift(note);
    contact.updatedAt = new Date().toISOString();
    this.save();
    return contact;
  }

  // --- Deals ---
  getDeals(): CRMDeal[] {
    this.init();
    return [...this.deals];
  }

  getDealsByStage(stage: DealStage): CRMDeal[] {
    this.init();
    return this.deals.filter(d => d.stage === stage);
  }

  addDeal(deal: Omit<CRMDeal, 'id' | 'createdAt' | 'updatedAt'>): CRMDeal {
    this.init();
    const newDeal: CRMDeal = {
      ...deal,
      id: `deal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.deals.unshift(newDeal);
    this.save();
    return newDeal;
  }

  updateDealStage(dealId: string, nextStage: DealStage): CRMDeal | null {
    this.init();
    const deal = this.deals.find(d => d.id === dealId);
    if (!deal) return null;

    deal.stage = nextStage;
    if (nextStage === 'closed_won' || nextStage === 'paid') {
      deal.probability = 100;
      if (nextStage === 'paid') deal.paymentStatus = 'paid';
    } else if (nextStage === 'closed_lost') {
      deal.probability = 0;
    }

    deal.updatedAt = new Date().toISOString();

    // Also record interaction
    this.addInteraction({
      contactId: deal.contactId,
      contactName: deal.contactName,
      type: 'quote',
      summary: `Deal "${deal.title}" moved to ${nextStage.toUpperCase().replace('_', ' ')}`,
      timestamp: new Date().toISOString(),
      staffName: 'SMME Officer',
      value: deal.value
    });

    this.save();
    return deal;
  }

  moveDealStage(dealId: string, nextStage: DealStage): CRMDeal | null {
    return this.updateDealStage(dealId, nextStage);
  }

  updateDeal(id: string, updates: Partial<CRMDeal>): CRMDeal | null {
    this.init();
    const index = this.deals.findIndex(d => d.id === id);
    if (index === -1) return null;
    this.deals[index] = {
      ...this.deals[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.save();
    return this.deals[index];
  }

  deleteDeal(id: string): boolean {
    this.init();
    const beforeCount = this.deals.length;
    this.deals = this.deals.filter(d => d.id !== id);
    this.save();
    return this.deals.length < beforeCount;
  }

  // --- Interactions ---
  getInteractions(contactId?: string): CRMInteraction[] {
    this.init();
    if (contactId) {
      return this.interactions.filter(i => i.contactId === contactId);
    }
    return [...this.interactions];
  }

  addInteraction(interaction: Omit<CRMInteraction, 'id'>): CRMInteraction {
    this.init();
    const newInteraction: CRMInteraction = {
      ...interaction,
      id: `int_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
    };
    this.interactions.unshift(newInteraction);

    // Update last interaction timestamp on contact
    const contact = this.contacts.find(c => c.id === interaction.contactId);
    if (contact) {
      contact.lastInteractionDate = interaction.timestamp;
      contact.updatedAt = new Date().toISOString();
    }

    this.save();
    return newInteraction;
  }

  // --- Templates & Campaigns ---
  getTemplates(): CRMTemplate[] {
    return this.templates;
  }

  getCampaigns(): CRMOutreachCampaign[] {
    this.init();
    return [...this.campaigns];
  }

  createCampaign(campaign: Omit<CRMOutreachCampaign, 'id' | 'createdAt' | 'sentCount' | 'deliveredCount' | 'responseCount' | 'status'>): CRMOutreachCampaign {
    this.init();
    const newCampaign: CRMOutreachCampaign = {
      ...campaign,
      id: `cmp_${Date.now()}`,
      sentCount: campaign.totalRecipients,
      deliveredCount: Math.round(campaign.totalRecipients * 0.96),
      responseCount: Math.round(campaign.totalRecipients * 0.32),
      status: 'completed',
      sentAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    this.campaigns.unshift(newCampaign);
    this.save();
    return newCampaign;
  }

  // --- Quotes ---
  getQuotes(): CRMQuote[] {
    this.init();
    return [...this.quotes];
  }

  addQuote(quote: Omit<CRMQuote, 'id' | 'quoteNumber'>): CRMQuote {
    this.init();
    const quoteNumber = `Q-${new Date().getFullYear()}-${String(this.quotes.length + 85).padStart(3, '0')}`;
    const newQuote: CRMQuote = {
      ...quote,
      id: `quo_${Date.now()}`,
      quoteNumber
    };
    this.quotes.unshift(newQuote);
    this.save();
    return newQuote;
  }

  // --- Metrics ---
  getMetrics(): CRMMetrics {
    this.init();
    const totalContacts = this.contacts.length;
    const retailCustomers = this.contacts.filter(c => c.type === 'retail_customer').length;
    const wholesaleClients = this.contacts.filter(c => c.type === 'wholesale_client').length;
    const fmcgSuppliers = this.contacts.filter(c => c.type === 'supplier').length;

    const activeDeals = this.deals.filter(d => !['closed_lost', 'paid'].includes(d.stage));
    const activeDealsCount = activeDeals.length;

    const totalPipelineValue = activeDeals.reduce((sum, d) => sum + d.value, 0);
    const weightedPipelineValue = activeDeals.reduce((sum, d) => sum + (d.value * (d.probability / 100)), 0);

    const closedWonDeals = this.deals.filter(d => ['closed_won', 'paid'].includes(d.stage));
    const closedWonRevenue = closedWonDeals.reduce((sum, d) => sum + d.value, 0);

    const averageDealSize = this.deals.length > 0
      ? Math.round(this.deals.reduce((sum, d) => sum + d.value, 0) / this.deals.length)
      : 0;

    const popiaConsented = this.contacts.filter(c => c.popiaConsent).length;
    const popiaConsentRate = totalContacts > 0 ? Math.round((popiaConsented / totalContacts) * 100) : 100;

    const churnRiskCount = this.contacts.filter(c => c.churnRisk === 'high').length;
    const highValueVIPCount = this.contacts.filter(c => c.stage === 'vip_client' || c.totalPurchases > 20000).length;

    return {
      totalContacts,
      retailCustomers,
      wholesaleClients,
      fmcgSuppliers,
      activeDealsCount,
      totalPipelineValue,
      weightedPipelineValue,
      closedWonRevenue,
      averageDealSize,
      customerRetentionRate: 88,
      popiaConsentRate,
      churnRiskCount,
      highValueVIPCount
    };
  }

  // Reset to seed data
  resetToDefaults(): void {
    this.contacts = INITIAL_CONTACTS;
    this.deals = INITIAL_DEALS;
    this.interactions = INITIAL_INTERACTIONS;
    this.campaigns = INITIAL_CAMPAIGNS;
    this.quotes = INITIAL_QUOTES;
    this.save();
  }
}

export const crmService = new CRMService();

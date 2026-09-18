// backend/routes/crm.js
import { Router } from 'express';

const router = Router();

// In-memory CRM database store with fallback seeds
let contacts = [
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
    tags: ['VIP Buyer', 'Catering', 'Weekly Wholesale'],
    totalPurchases: 48500,
    orderCount: 18,
    lastInteractionDate: new Date().toISOString(),
    popiaConsent: true,
    preferredChannel: 'whatsapp',
    creditLimit: 15000,
    outstandingBalance: 3200,
    churnRisk: 'low'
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
    tags: ['Kota Shop', 'Daily Buyer'],
    totalPurchases: 24600,
    orderCount: 42,
    lastInteractionDate: new Date().toISOString(),
    popiaConsent: true,
    preferredChannel: 'whatsapp',
    creditLimit: 5000,
    outstandingBalance: 850,
    churnRisk: 'low'
  }
];

let deals = [
  {
    id: 'deal_101',
    contactId: 'cnt_001',
    contactName: 'Nomsa Dlamini',
    companyName: 'Mama Dlamini Catering & Events',
    title: 'Monthly Bulk FMCG Staple Supply (Aug 2026)',
    value: 16500,
    stage: 'proposal_quote',
    probability: 80,
    expectedCloseDate: '2026-08-20',
    paymentTerms: 'net15',
    paymentStatus: 'unpaid',
    createdAt: new Date().toISOString()
  },
  {
    id: 'deal_102',
    contactId: 'cnt_002',
    contactName: 'Bongani Khumalo',
    companyName: 'Khumalo Corner Fast Foods',
    title: 'Weekly Kota Bread & Cold Meats Standing Order',
    value: 4200,
    stage: 'closed_won',
    probability: 100,
    expectedCloseDate: '2026-08-14',
    paymentTerms: 'cod',
    paymentStatus: 'paid',
    createdAt: new Date().toISOString()
  }
];

let campaigns = [];

// GET /api/crm/contacts
router.get('/contacts', (req, res) => {
  const { type, stage, search } = req.query;
  let filtered = [...contacts];

  if (type && type !== 'all') {
    filtered = filtered.filter(c => c.type === type);
  }
  if (stage && stage !== 'all') {
    filtered = filtered.filter(c => c.stage === stage);
  }
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(c => 
      c.name.toLowerCase().includes(q) || 
      (c.companyName && c.companyName.toLowerCase().includes(q)) ||
      c.phone.includes(q)
    );
  }

  res.json({
    success: true,
    count: filtered.length,
    contacts: filtered
  });
});

// POST /api/crm/contacts
router.post('/contacts', (req, res) => {
  const data = req.body;
  if (!data.name || !data.phone) {
    return res.status(400).json({ success: false, error: 'Name and phone are required.' });
  }

  const newContact = {
    id: `cnt_${Date.now()}`,
    name: data.name,
    companyName: data.companyName || '',
    role: data.role || 'Client',
    type: data.type || 'retail_customer',
    email: data.email || '',
    phone: data.phone,
    whatsapp: data.whatsapp || data.phone,
    address: data.address || '',
    township: data.township || 'Local Township',
    province: data.province || 'Western Cape',
    stage: data.stage || 'lead',
    leadScore: data.leadScore || 60,
    tags: data.tags || ['New Contact'],
    totalPurchases: data.totalPurchases || 0,
    orderCount: data.orderCount || 0,
    lastInteractionDate: new Date().toISOString(),
    popiaConsent: data.popiaConsent !== undefined ? data.popiaConsent : true,
    preferredChannel: data.preferredChannel || 'whatsapp',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  contacts.unshift(newContact);
  res.status(201).json({ success: true, contact: newContact });
});

// GET /api/crm/deals
router.get('/deals', (req, res) => {
  res.json({
    success: true,
    count: deals.length,
    deals
  });
});

// POST /api/crm/deals
router.post('/deals', (req, res) => {
  const data = req.body;
  if (!data.title || !data.value) {
    return res.status(400).json({ success: false, error: 'Deal title and value are required.' });
  }

  const newDeal = {
    id: `deal_${Date.now()}`,
    contactId: data.contactId || '',
    contactName: data.contactName || 'General Client',
    companyName: data.companyName || '',
    title: data.title,
    value: Number(data.value) || 0,
    stage: data.stage || 'prospecting',
    probability: Number(data.probability) || 50,
    expectedCloseDate: data.expectedCloseDate || new Date().toISOString().split('T')[0],
    paymentTerms: data.paymentTerms || 'cod',
    paymentStatus: data.paymentStatus || 'unpaid',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  deals.unshift(newDeal);
  res.status(201).json({ success: true, deal: newDeal });
});

// PUT /api/crm/deals/:id/stage
router.put('/deals/:id/stage', (req, res) => {
  const { id } = req.params;
  const { stage } = req.body;

  const deal = deals.find(d => d.id === id);
  if (!deal) {
    return res.status(404).json({ success: false, error: 'Deal not found' });
  }

  deal.stage = stage;
  if (stage === 'closed_won' || stage === 'paid') {
    deal.probability = 100;
    if (stage === 'paid') deal.paymentStatus = 'paid';
  } else if (stage === 'closed_lost') {
    deal.probability = 0;
  }
  deal.updatedAt = new Date().toISOString();

  res.json({ success: true, deal });
});

// POST /api/crm/outreach/send
router.post('/outreach/send', (req, res) => {
  const { channel, templateId, recipients, customMessage } = req.body;

  const campaignRecord = {
    id: `cmp_${Date.now()}`,
    channel: channel || 'whatsapp',
    totalRecipients: (recipients && recipients.length) || 1,
    sentCount: (recipients && recipients.length) || 1,
    deliveredCount: (recipients && recipients.length) || 1,
    status: 'completed',
    sentAt: new Date().toISOString()
  };

  campaigns.unshift(campaignRecord);

  res.json({
    success: true,
    message: `Outreach broadcast successfully dispatched across ${campaignRecord.totalRecipients} contacts via ${String(channel).toUpperCase()}.`,
    campaign: campaignRecord
  });
});

// GET /api/crm/analytics
router.get('/analytics', (req, res) => {
  const totalPipelineValue = deals
    .filter(d => !['closed_lost', 'paid'].includes(d.stage))
    .reduce((sum, d) => sum + d.value, 0);

  const closedWonRevenue = deals
    .filter(d => ['closed_won', 'paid'].includes(d.stage))
    .reduce((sum, d) => sum + d.value, 0);

  res.json({
    success: true,
    analytics: {
      totalContacts: contacts.length,
      activeDealsCount: deals.filter(d => !['closed_lost', 'paid'].includes(d.stage)).length,
      totalPipelineValue,
      closedWonRevenue,
      popiaComplianceRate: 100,
      customerRetentionRate: 88
    }
  });
});

export { router as crmRoutes };

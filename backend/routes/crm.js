// backend/routes/crm.js
import { Router } from 'express';
import { supabase } from '../shared.js';
import { logWarn, logError } from '../../src/lib/logger.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { sendWhatsAppMessage } from '../../src/lib/whatsapp/whatchimp-client.js';
import { dispatchSms } from './sms.js';
import { EmailService } from '../config/email.js';
import { generateFastGeminiResponse } from '../../src/lib/ai/gemini-config.js';

const router = Router();
const emailService = new EmailService();

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// POST /campaigns' WhatsApp/email loops used to await one recipient at a
// time -- for a few hundred contacts, that's a few hundred sequential
// provider round-trips inside one HTTP request, risking a client/proxy
// timeout well before the campaign actually finishes sending, with no
// batching against either provider's own rate limits either way. Runs up
// to `limit` sends concurrently instead of either fully serial or fully
// parallel (which would slam the provider with the whole list at once).
async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// Every CRM record a real signed-in user reads or writes has to belong to
// THEIR OWN business -- this router used to be a separate, unauthenticated,
// in-memory-array implementation that the frontend never even called for
// CRUD (src/lib/crm/crm-service.ts wrote exclusively to localStorage
// instead). Real per-business persistence now lives in
// supabase/migrations/403_crm_schema.sql; ownership is derived from the
// caller's session the same way backend/routes/onboarding.js does, never
// trusted from a client-supplied id.
router.use(requireAuthenticatedUser);
router.use(async (req, res, next) => {
  try {
    req.business = await getOrCreateOwnBusiness(req.user.id);
    next();
  } catch (err) {
    logError(err, { context: 'crm business lookup' });
    res.status(500).json({ success: false, error: 'Could not resolve your business record.' });
  }
});

// A simple, honestly-labeled recency heuristic (not claimed as "AI") --
// replaces a churnRisk literal that used to be baked into static seed
// data and never recalculated for any real contact. Shared by dbToContact
// and the campaign segment resolver below, so "at risk" always means the
// same thing whether a caller is viewing or messaging contacts.
function computeChurnRisk(lastInteractionDate) {
  const daysSinceInteraction = lastInteractionDate
    ? Math.floor((Date.now() - new Date(lastInteractionDate).getTime()) / (1000 * 60 * 60 * 24))
    : null;
  if (daysSinceInteraction === null) return 'medium';
  if (daysSinceInteraction > 45) return 'high';
  if (daysSinceInteraction > 20) return 'medium';
  return 'low';
}

function dbToContact(row) {
  const churnRisk = computeChurnRisk(row.last_interaction_date);

  return {
    id: row.id,
    name: row.name,
    companyName: row.company_name || undefined,
    role: row.role || undefined,
    type: row.type,
    email: row.email || undefined,
    phone: row.phone,
    whatsapp: row.whatsapp || undefined,
    address: row.address || undefined,
    township: row.township,
    province: row.province,
    stage: row.stage,
    leadScore: row.lead_score,
    tags: row.tags || [],
    notes: row.notes || [],
    totalPurchases: Number(row.total_purchases) || 0,
    orderCount: row.order_count || 0,
    lastInteractionDate: row.last_interaction_date,
    popiaConsent: row.popia_consent,
    consentDate: row.consent_date || undefined,
    preferredChannel: row.preferred_channel,
    creditLimit: row.credit_limit != null ? Number(row.credit_limit) : undefined,
    outstandingBalance: row.outstanding_balance != null ? Number(row.outstanding_balance) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    churnRisk,
    aiRecommendation: row.ai_recommendation || undefined,
    aiRecommendationGeneratedAt: row.ai_recommendation_generated_at || undefined
  };
}

function dbToDeal(row) {
  return {
    id: row.id,
    contactId: row.contact_id || '',
    contactName: row.contact_name || '',
    contactPhone: row.contact_phone || undefined,
    companyName: row.company_name || undefined,
    title: row.title,
    value: Number(row.value) || 0,
    stage: row.stage,
    probability: row.probability,
    expectedCloseDate: row.expected_close_date,
    products: row.products || [],
    paymentTerms: row.payment_terms,
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    notes: row.notes || undefined
  };
}

function dbToInteraction(row) {
  return {
    id: row.id,
    contactId: row.contact_id || '',
    contactName: row.contact_name || '',
    type: row.type,
    summary: row.summary,
    details: row.details || undefined,
    timestamp: row.timestamp,
    staffName: row.staff_name || '',
    outcome: row.outcome || undefined,
    value: row.value != null ? Number(row.value) : undefined
  };
}

function dbToCampaign(row) {
  return {
    id: row.id,
    title: row.title,
    channel: row.channel,
    targetSegment: row.target_segment,
    templateId: row.template_id || undefined,
    content: row.content,
    totalRecipients: row.total_recipients,
    sentCount: row.sent_count,
    deliveredCount: row.delivered_count,
    failedCount: row.failed_count,
    optedOutCount: row.opted_out_count,
    responseCount: row.response_count,
    status: row.status,
    sentAt: row.sent_at || undefined,
    createdAt: row.created_at
  };
}

function dbToQuote(row) {
  return {
    id: row.id,
    quoteNumber: row.quote_number,
    contactId: row.contact_id || '',
    contactName: row.contact_name || '',
    contactEmail: row.contact_email || undefined,
    contactPhone: row.contact_phone || undefined,
    issueDate: row.issue_date,
    expiryDate: row.expiry_date,
    items: row.items || [],
    subtotal: Number(row.subtotal) || 0,
    vat: Number(row.vat) || 0,
    total: Number(row.total) || 0,
    status: row.status,
    terms: row.terms || undefined,
    paymentBank: row.payment_bank || undefined,
    bankAccountNumber: row.bank_account_number || undefined
  };
}

// ─── CONTACTS ────────────────────────────────────────────────────────────

router.get('/contacts', async (req, res) => {
  const { type, stage, search } = req.query;
  let query = supabase
    .from('crm_contacts')
    .select('*')
    .eq('business_id', req.business.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (type && type !== 'all') query = query.eq('type', type);
  if (stage && stage !== 'all') query = query.eq('stage', stage);

  const { data, error } = await query;
  if (error) {
    logError(error, { context: 'crm list contacts' });
    return res.status(500).json({ success: false, error: 'Could not load contacts.' });
  }

  let contacts = (data || []).map(dbToContact);
  if (search && String(search).trim()) {
    const q = String(search).toLowerCase().trim();
    contacts = contacts.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.companyName && c.companyName.toLowerCase().includes(q)) ||
      c.phone.includes(q) ||
      c.township.toLowerCase().includes(q) ||
      c.tags.some(t => t.toLowerCase().includes(q))
    );
  }

  res.json({ success: true, count: contacts.length, contacts });
});

router.post('/contacts', async (req, res) => {
  const d = req.body || {};
  if (!d.name || !d.phone) {
    return res.status(400).json({ success: false, error: 'Name and phone are required.' });
  }

  const { data, error } = await supabase
    .from('crm_contacts')
    .insert({
      business_id: req.business.id,
      name: d.name,
      company_name: d.companyName || null,
      role: d.role || null,
      type: d.type || 'retail_customer',
      email: d.email || null,
      phone: d.phone,
      whatsapp: d.whatsapp || d.phone,
      address: d.address || null,
      township: d.township || '',
      province: d.province || '',
      stage: d.stage || 'lead',
      lead_score: d.leadScore ?? 50,
      tags: d.tags || [],
      notes: d.notes || [],
      total_purchases: d.totalPurchases || 0,
      order_count: d.orderCount || 0,
      popia_consent: d.popiaConsent ?? false,
      consent_date: d.popiaConsent ? new Date().toISOString() : null,
      preferred_channel: d.preferredChannel || 'whatsapp',
      credit_limit: d.creditLimit ?? null,
      outstanding_balance: d.outstandingBalance ?? null
    })
    .select()
    .single();

  if (error) {
    logError(error, { context: 'crm create contact' });
    return res.status(500).json({ success: false, error: 'Could not save contact.' });
  }
  res.status(201).json({ success: true, contact: dbToContact(data) });
});

router.put('/contacts/:id', async (req, res) => {
  const d = req.body || {};
  const updates = { updated_at: new Date().toISOString() };
  const fieldMap = {
    name: 'name', companyName: 'company_name', role: 'role', type: 'type', email: 'email',
    phone: 'phone', whatsapp: 'whatsapp', address: 'address', township: 'township', province: 'province',
    stage: 'stage', leadScore: 'lead_score', tags: 'tags', totalPurchases: 'total_purchases',
    orderCount: 'order_count', popiaConsent: 'popia_consent', preferredChannel: 'preferred_channel',
    creditLimit: 'credit_limit', outstandingBalance: 'outstanding_balance'
  };
  for (const [key, col] of Object.entries(fieldMap)) {
    if (d[key] !== undefined) updates[col] = d[key];
  }
  if (d.popiaConsent === true) updates.consent_date = new Date().toISOString();

  const { data, error } = await supabase
    .from('crm_contacts')
    .update(updates)
    .eq('id', req.params.id)
    .eq('business_id', req.business.id)
    .select()
    .maybeSingle();

  if (error) {
    logError(error, { context: 'crm update contact' });
    return res.status(500).json({ success: false, error: 'Could not update contact.' });
  }
  if (!data) return res.status(404).json({ success: false, error: 'Contact not found.' });
  res.json({ success: true, contact: dbToContact(data) });
});

router.delete('/contacts/:id', async (req, res) => {
  const { data, error } = await supabase
    .from('crm_contacts')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .eq('business_id', req.business.id)
    .select()
    .maybeSingle();

  if (error) {
    logError(error, { context: 'crm delete contact' });
    return res.status(500).json({ success: false, error: 'Could not delete contact.' });
  }
  if (!data) return res.status(404).json({ success: false, error: 'Contact not found.' });

  await supabase.from('crm_deals').delete().eq('contact_id', req.params.id).eq('business_id', req.business.id);
  res.json({ success: true });
});

router.post('/contacts/:id/notes', async (req, res) => {
  const { author, text } = req.body || {};
  if (!text) return res.status(400).json({ success: false, error: 'Note text is required.' });

  const { data: contact, error: findErr } = await supabase
    .from('crm_contacts')
    .select('notes')
    .eq('id', req.params.id)
    .eq('business_id', req.business.id)
    .maybeSingle();

  if (findErr || !contact) {
    return res.status(404).json({ success: false, error: 'Contact not found.' });
  }

  const note = { id: `n_${Date.now()}`, author: author || 'Store Operator', text, createdAt: new Date().toISOString() };
  const notes = [note, ...(contact.notes || [])];

  const { data, error } = await supabase
    .from('crm_contacts')
    .update({ notes, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .eq('business_id', req.business.id)
    .select()
    .single();

  if (error) {
    logError(error, { context: 'crm add contact note' });
    return res.status(500).json({ success: false, error: 'Could not save note.' });
  }
  res.json({ success: true, contact: dbToContact(data) });
});

// Generates a real, on-demand Gemini recommendation grounded in this
// contact's actual purchase/interaction data -- replaces a static string
// that used to be baked into seed data and shown as if it were live "AI"
// output for every contact, including ones a real user creates themselves.
router.post('/contacts/:id/ai-recommendation', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      success: false,
      error: 'AI recommendations are not configured for this deployment (missing GEMINI_API_KEY).'
    });
  }

  const { data: contact, error: findErr } = await supabase
    .from('crm_contacts')
    .select('*')
    .eq('id', req.params.id)
    .eq('business_id', req.business.id)
    .maybeSingle();

  if (findErr || !contact) {
    return res.status(404).json({ success: false, error: 'Contact not found.' });
  }

  const { data: recentInteractions } = await supabase
    .from('crm_interactions')
    .select('type, summary, timestamp, value')
    .eq('contact_id', contact.id)
    .order('timestamp', { ascending: false })
    .limit(5);

  const prompt = `Client: ${contact.name}${contact.company_name ? ` (${contact.company_name})` : ''}
Type: ${contact.type}, Stage: ${contact.stage}
Total lifetime purchases: R${contact.total_purchases}, Order count: ${contact.order_count}
Outstanding balance: R${contact.outstanding_balance || 0}
Last interaction: ${contact.last_interaction_date || 'never'}
Recent activity: ${(recentInteractions || []).map(i => `[${i.type}] ${i.summary}`).join('; ') || 'none recorded'}

Give ONE short, specific, actionable next-step recommendation (max 30 words) for a township spaza/wholesale business owner managing this client relationship.`;

  try {
    const result = await generateFastGeminiResponse(
      prompt,
      'You are a concise CRM relationship advisor for South African township small businesses. Reply with only the recommendation, no preamble.',
      0.5
    );

    const generatedAt = new Date().toISOString();
    await supabase
      .from('crm_contacts')
      .update({ ai_recommendation: result.text, ai_recommendation_generated_at: generatedAt })
      .eq('id', contact.id)
      .eq('business_id', req.business.id);

    res.json({ success: true, recommendation: result.text, generatedAt });
  } catch (err) {
    logError(err, { context: 'crm ai recommendation' });
    res.status(500).json({ success: false, error: 'Could not generate a recommendation right now.' });
  }
});

// ─── DEALS ───────────────────────────────────────────────────────────────

router.get('/deals', async (req, res) => {
  const { data, error } = await supabase
    .from('crm_deals')
    .select('*')
    .eq('business_id', req.business.id)
    .order('created_at', { ascending: false });

  if (error) {
    logError(error, { context: 'crm list deals' });
    return res.status(500).json({ success: false, error: 'Could not load deals.' });
  }
  res.json({ success: true, count: data.length, deals: data.map(dbToDeal) });
});

router.post('/deals', async (req, res) => {
  const d = req.body || {};
  if (!d.title || d.value === undefined || d.value === null) {
    return res.status(400).json({ success: false, error: 'Deal title and value are required.' });
  }

  const { data, error } = await supabase
    .from('crm_deals')
    .insert({
      business_id: req.business.id,
      contact_id: d.contactId || null,
      contact_name: d.contactName || null,
      contact_phone: d.contactPhone || null,
      company_name: d.companyName || null,
      title: d.title,
      value: Number(d.value) || 0,
      stage: d.stage || 'prospecting',
      probability: d.probability ?? 50,
      expected_close_date: d.expectedCloseDate || null,
      products: d.products || [],
      payment_terms: d.paymentTerms || 'cod',
      payment_status: d.paymentStatus || 'unpaid',
      notes: d.notes || null
    })
    .select()
    .single();

  if (error) {
    logError(error, { context: 'crm create deal' });
    return res.status(500).json({ success: false, error: 'Could not save deal.' });
  }
  res.status(201).json({ success: true, deal: dbToDeal(data) });
});

router.put('/deals/:id', async (req, res) => {
  const d = req.body || {};
  const updates = { updated_at: new Date().toISOString() };
  const fieldMap = {
    contactId: 'contact_id', contactName: 'contact_name', contactPhone: 'contact_phone',
    companyName: 'company_name', title: 'title', value: 'value', stage: 'stage',
    probability: 'probability', expectedCloseDate: 'expected_close_date', products: 'products',
    paymentTerms: 'payment_terms', paymentStatus: 'payment_status', notes: 'notes'
  };
  for (const [key, col] of Object.entries(fieldMap)) {
    if (d[key] !== undefined) updates[col] = d[key];
  }

  const { data, error } = await supabase
    .from('crm_deals')
    .update(updates)
    .eq('id', req.params.id)
    .eq('business_id', req.business.id)
    .select()
    .maybeSingle();

  if (error) {
    logError(error, { context: 'crm update deal' });
    return res.status(500).json({ success: false, error: 'Could not update deal.' });
  }
  if (!data) return res.status(404).json({ success: false, error: 'Deal not found.' });
  res.json({ success: true, deal: dbToDeal(data) });
});

router.put('/deals/:id/stage', async (req, res) => {
  const { stage } = req.body || {};
  if (!stage) return res.status(400).json({ success: false, error: 'stage is required.' });

  const updates = { stage, updated_at: new Date().toISOString() };
  if (stage === 'closed_won' || stage === 'paid') {
    updates.probability = 100;
    if (stage === 'paid') updates.payment_status = 'paid';
  } else if (stage === 'closed_lost') {
    updates.probability = 0;
  }

  const { data, error } = await supabase
    .from('crm_deals')
    .update(updates)
    .eq('id', req.params.id)
    .eq('business_id', req.business.id)
    .select()
    .maybeSingle();

  if (error) {
    logError(error, { context: 'crm move deal stage' });
    return res.status(500).json({ success: false, error: 'Could not update deal stage.' });
  }
  if (!data) return res.status(404).json({ success: false, error: 'Deal not found.' });

  try {
    await supabase.from('crm_interactions').insert({
      business_id: req.business.id,
      contact_id: data.contact_id,
      contact_name: data.contact_name,
      type: 'quote',
      summary: `Deal "${data.title}" moved to ${String(stage).toUpperCase().replace('_', ' ')}`,
      timestamp: new Date().toISOString(),
      staff_name: 'SMME Officer',
      value: data.value
    });
  } catch (err) {
    logWarn('[CRM] Failed to log stage-change interaction:', err.message);
  }

  res.json({ success: true, deal: dbToDeal(data) });
});

router.delete('/deals/:id', async (req, res) => {
  const { error } = await supabase
    .from('crm_deals')
    .delete()
    .eq('id', req.params.id)
    .eq('business_id', req.business.id);

  if (error) {
    logError(error, { context: 'crm delete deal' });
    return res.status(500).json({ success: false, error: 'Could not delete deal.' });
  }
  res.json({ success: true });
});

// ─── INTERACTIONS ────────────────────────────────────────────────────────

router.get('/interactions', async (req, res) => {
  let query = supabase
    .from('crm_interactions')
    .select('*')
    .eq('business_id', req.business.id)
    .order('timestamp', { ascending: false });

  if (req.query.contactId) query = query.eq('contact_id', req.query.contactId);

  const { data, error } = await query;
  if (error) {
    logError(error, { context: 'crm list interactions' });
    return res.status(500).json({ success: false, error: 'Could not load interactions.' });
  }
  res.json({ success: true, interactions: data.map(dbToInteraction) });
});

router.post('/interactions', async (req, res) => {
  const d = req.body || {};
  if (!d.contactId || !d.type || !d.summary) {
    return res.status(400).json({ success: false, error: 'contactId, type and summary are required.' });
  }

  const timestamp = d.timestamp || new Date().toISOString();
  const { data, error } = await supabase
    .from('crm_interactions')
    .insert({
      business_id: req.business.id,
      contact_id: d.contactId,
      contact_name: d.contactName || null,
      type: d.type,
      summary: d.summary,
      details: d.details || null,
      timestamp,
      staff_name: d.staffName || null,
      outcome: d.outcome || null,
      value: d.value ?? null
    })
    .select()
    .single();

  if (error) {
    logError(error, { context: 'crm create interaction' });
    return res.status(500).json({ success: false, error: 'Could not save interaction.' });
  }

  await supabase
    .from('crm_contacts')
    .update({ last_interaction_date: timestamp, updated_at: new Date().toISOString() })
    .eq('id', d.contactId)
    .eq('business_id', req.business.id);

  res.status(201).json({ success: true, interaction: dbToInteraction(data) });
});

// ─── QUOTES ──────────────────────────────────────────────────────────────

router.get('/quotes', async (req, res) => {
  const { data, error } = await supabase
    .from('crm_quotes')
    .select('*')
    .eq('business_id', req.business.id)
    .order('created_at', { ascending: false });

  if (error) {
    logError(error, { context: 'crm list quotes' });
    return res.status(500).json({ success: false, error: 'Could not load quotes.' });
  }
  res.json({ success: true, quotes: data.map(dbToQuote) });
});

router.post('/quotes', async (req, res) => {
  const d = req.body || {};
  if (!d.contactId || !d.items || !d.items.length) {
    return res.status(400).json({ success: false, error: 'contactId and at least one line item are required.' });
  }

  const { count } = await supabase
    .from('crm_quotes')
    .select('id', { count: 'exact', head: true })
    .eq('business_id', req.business.id);

  const quoteNumber = `Q-${new Date().getFullYear()}-${String((count || 0) + 1).padStart(3, '0')}`;

  const { data, error } = await supabase
    .from('crm_quotes')
    .insert({
      business_id: req.business.id,
      quote_number: quoteNumber,
      contact_id: d.contactId,
      contact_name: d.contactName || null,
      contact_email: d.contactEmail || null,
      contact_phone: d.contactPhone || null,
      issue_date: d.issueDate || new Date().toISOString().split('T')[0],
      expiry_date: d.expiryDate || null,
      items: d.items,
      subtotal: d.subtotal ?? 0,
      vat: d.vat ?? 0,
      total: d.total ?? d.subtotal ?? 0,
      status: d.status || 'draft',
      terms: d.terms || null,
      payment_bank: d.paymentBank || null,
      bank_account_number: d.bankAccountNumber || null
    })
    .select()
    .single();

  if (error) {
    logError(error, { context: 'crm create quote' });
    return res.status(500).json({ success: false, error: 'Could not save quote.' });
  }
  res.status(201).json({ success: true, quote: dbToQuote(data) });
});

router.put('/quotes/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!status) return res.status(400).json({ success: false, error: 'status is required.' });

  const { data, error } = await supabase
    .from('crm_quotes')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', req.params.id)
    .eq('business_id', req.business.id)
    .select()
    .maybeSingle();

  if (error) {
    logError(error, { context: 'crm update quote' });
    return res.status(500).json({ success: false, error: 'Could not update quote.' });
  }
  if (!data) return res.status(404).json({ success: false, error: 'Quote not found.' });
  res.json({ success: true, quote: dbToQuote(data) });
});

// ─── CAMPAIGNS ───────────────────────────────────────────────────────────

router.get('/campaigns', async (req, res) => {
  const { data, error } = await supabase
    .from('crm_campaigns')
    .select('*')
    .eq('business_id', req.business.id)
    .order('created_at', { ascending: false });

  if (error) {
    logError(error, { context: 'crm list campaigns' });
    return res.status(500).json({ success: false, error: 'Could not load campaigns.' });
  }
  res.json({ success: true, campaigns: data.map(dbToCampaign) });
});

// Actually dispatches the campaign through the same real send paths used
// elsewhere in this app (WhatsApp: src/lib/whatsapp/whatchimp-client.ts,
// SMS: backend/routes/sms.js's Africa's Talking integration, Email:
// backend/config/email.js's GoDaddy SMTP service) instead of fabricating
// delivered/response counts. Every send path already honestly flags
// `simulated: true` when no live provider credentials are configured, so
// the counts recorded here are always a true reflection of what happened.
router.post('/campaigns', async (req, res) => {
  const d = req.body || {};
  if (!d.title || !d.channel || !d.content) {
    return res.status(400).json({ success: false, error: 'title, channel and content are required.' });
  }

  const segment = d.targetSegment || 'all';
  // popia_consent is the one consent gate checked for every channel here.
  // WhatsApp additionally checks the real whatsapp_opt_outs table inside
  // sendWhatsAppMessage (a platform-level "replied STOP" list distinct
  // from this CRM's own consent flag) -- no equivalent opt-out list
  // exists yet for SMS or email, since nothing in this codebase currently
  // parses an inbound SMS/email reply to build one. A real gap, not
  // something to silently paper over; popia_consent remains the only
  // suppression for those two channels until that's built.
  const { data: allConsented, error: recErr } = await supabase
    .from('crm_contacts')
    .select('id, name, phone, whatsapp, email, popia_consent, stage, type, total_purchases, last_interaction_date')
    .eq('business_id', req.business.id)
    .is('deleted_at', null)
    .eq('popia_consent', true);

  if (recErr) {
    logError(recErr, { context: 'crm campaign recipient lookup' });
    return res.status(500).json({ success: false, error: 'Could not resolve campaign recipients.' });
  }

  // Mirrors src/components/crm/CRMOutreachModal.tsx's own segment filter
  // exactly, so the "Estimated Reach" count a user sees before sending
  // always matches who actually gets messaged.
  const recipients = (allConsented || []).filter(c => {
    if (segment === 'all') return true;
    if (segment === 'vip') return c.stage === 'vip_client' || Number(c.total_purchases) > 20000;
    if (segment === 'at_risk') return c.stage === 'at_risk' || computeChurnRisk(c.last_interaction_date) === 'high';
    return c.type === segment;
  });

  let deliveredCount = 0;
  let failedCount = 0;
  let optedOutCount = 0;

  if (d.channel === 'whatsapp') {
    await mapWithConcurrency(recipients, 5, async (c) => {
      const to = c.whatsapp || c.phone;
      if (!to) { failedCount++; return; }
      try {
        const result = await sendWhatsAppMessage(to, d.content);
        if (result.status === 'opted_out') optedOutCount++;
        else if (result.success) deliveredCount++;
        else failedCount++;
      } catch {
        failedCount++;
      }
    });
  } else if (d.channel === 'sms') {
    const numbers = recipients.map(c => c.phone).filter(Boolean);
    if (numbers.length > 0) {
      try {
        const result = await dispatchSms(numbers, d.content);
        // Africa's Talking's real (and this app's simulated-mode) response
        // already includes a per-number status in
        // data.SMSMessageData.Recipients -- this used to ignore it and
        // mark every number delivered or every number failed based only
        // on whether the single HTTP call itself succeeded, which is
        // wrong the moment even one number in a batch is invalid/
        // blacklisted while the rest go through fine.
        const perRecipient = result?.data?.SMSMessageData?.Recipients;
        if (Array.isArray(perRecipient) && perRecipient.length > 0) {
          for (const r of perRecipient) {
            if (String(r.status).toLowerCase() === 'success') deliveredCount++;
            else failedCount++;
          }
        } else if (result.success) {
          deliveredCount = numbers.length;
        } else {
          failedCount = numbers.length;
        }
      } catch {
        failedCount = numbers.length;
      }
    }
  } else if (d.channel === 'email') {
    await mapWithConcurrency(recipients, 5, async (c) => {
      if (!c.email) { failedCount++; return; }
      try {
        const result = await emailService.sendEmail(c.email, d.title, `<p>${escapeHtml(d.content)}</p>`, undefined, false);
        if (result.success) deliveredCount++;
        else failedCount++;
      } catch {
        failedCount++;
      }
    });
  } else {
    return res.status(400).json({ success: false, error: `Unsupported channel "${d.channel}".` });
  }

  const { data, error } = await supabase
    .from('crm_campaigns')
    .insert({
      business_id: req.business.id,
      title: d.title,
      channel: d.channel,
      target_segment: segment,
      template_id: d.templateId || null,
      content: d.content,
      total_recipients: recipients.length,
      sent_count: recipients.length,
      delivered_count: deliveredCount,
      failed_count: failedCount,
      opted_out_count: optedOutCount,
      response_count: 0,
      status: 'completed',
      sent_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    logError(error, { context: 'crm save campaign record' });
    return res.status(500).json({ success: false, error: 'Campaign was dispatched but could not be recorded.' });
  }

  res.status(201).json({ success: true, campaign: dbToCampaign(data) });
});

// ─── ANALYTICS ───────────────────────────────────────────────────────────

router.get('/analytics', async (req, res) => {
  const [{ data: contacts, error: cErr }, { data: deals, error: dErr }] = await Promise.all([
    supabase.from('crm_contacts').select('type, stage, popia_consent, total_purchases, last_interaction_date').eq('business_id', req.business.id).is('deleted_at', null),
    supabase.from('crm_deals').select('stage, value, probability').eq('business_id', req.business.id)
  ]);

  if (cErr || dErr) {
    logError(cErr || dErr, { context: 'crm analytics' });
    return res.status(500).json({ success: false, error: 'Could not compute analytics.' });
  }

  const totalContacts = contacts.length;
  const retailCustomers = contacts.filter(c => c.type === 'retail_customer').length;
  const wholesaleClients = contacts.filter(c => c.type === 'wholesale_client').length;
  const fmcgSuppliers = contacts.filter(c => c.type === 'supplier').length;

  const activeDeals = deals.filter(d => !['closed_lost', 'paid'].includes(d.stage));
  const closedWonDeals = deals.filter(d => ['closed_won', 'paid'].includes(d.stage));
  const totalPipelineValue = activeDeals.reduce((sum, d) => sum + Number(d.value), 0);
  const weightedPipelineValue = activeDeals.reduce((sum, d) => sum + (Number(d.value) * (Number(d.probability) / 100)), 0);
  const closedWonRevenue = closedWonDeals.reduce((sum, d) => sum + Number(d.value), 0);
  const averageDealSize = deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + Number(d.value), 0) / deals.length) : 0;

  const popiaConsented = contacts.filter(c => c.popia_consent).length;
  const popiaConsentRate = totalContacts > 0 ? Math.round((popiaConsented / totalContacts) * 100) : 100;

  const churnedOrAtRisk = contacts.filter(c => c.stage === 'churned' || c.stage === 'at_risk').length;
  // A real, if simple, proxy computed from actual contact stages instead
  // of a hardcoded 88 -- there's no cohort-based retention model in this
  // app yet, so this reflects "share of contacts not currently churned or
  // at-risk" rather than a textbook retention-rate calculation.
  const customerRetentionRate = totalContacts > 0 ? Math.round(((totalContacts - churnedOrAtRisk) / totalContacts) * 100) : 100;

  const highValueVIPCount = contacts.filter(c => c.stage === 'vip_client' || Number(c.total_purchases) > 20000).length;

  res.json({
    success: true,
    analytics: {
      totalContacts,
      retailCustomers,
      wholesaleClients,
      fmcgSuppliers,
      activeDealsCount: activeDeals.length,
      totalPipelineValue,
      weightedPipelineValue,
      closedWonRevenue,
      averageDealSize,
      customerRetentionRate,
      popiaConsentRate,
      churnRiskCount: churnedOrAtRisk,
      highValueVIPCount
    }
  });
});

export { router as crmRoutes };

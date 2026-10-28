// backend/routes/investors.js
//
// GET / is admin-gated: investor rows carry name/email/phone, and this
// schema has no real investor-user identity mapping to scope a
// self-service list by -- the same "known gap" posture already applied
// to agency_partners (see backend/routes/partners.js). POST / stays
// public as a self-service "register as an investor" lead form, the
// same pattern already used for smmes.js/sponsors.js self-service forms.
import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { logInfo, logError } from '../../src/lib/logger.js';
import { allSql, runSql, getSql } from '../db/sqlite.js';
import { isDocuSignConfigured, createNdaEnvelope, getEnvelopeStatus } from '../lib/docusign.js';

const router = Router();

function mapRowToInvestor(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name || row.business_name || 'Investor Fund',
    fundType: row.fund_type || row.fundType || 'Enterprise Development',
    email: row.email || '',
    phone: row.phone || '',
    ticketSize: row.ticket_size || row.ticketSize || 'R100,000 - R1,000,000',
    assetAllocation: row.asset_allocation || row.assetAllocation || 'R25,000,000',
    activeDeals: row.active_deals !== undefined ? Number(row.active_deals) : (row.activeDeals || 10),
    minTicket: row.min_ticket || row.minTicket || 'R100,000',
    status: row.status || 'active',
    created_at: row.created_at || new Date().toISOString()
  };
}

// GET /api/investors or /api/investor - List investors
router.get('/', requireAdminRole, async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('investors')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return res.json({ success: true, investors: data.map(mapRowToInvestor) });
    }
  } catch (err) {
    logError(err, { context: 'Fetching investors from Supabase, falling back to SQLite' });
  }

  // In-memory fallback retrieval (not persistent -- see backend/db/sqlite.js)
  try {
    const rows = await allSql('SELECT * FROM investors');
    if (rows && rows.length > 0) {
      return res.json({ success: true, investors: rows.map(mapRowToInvestor) });
    }
  } catch (sqErr) {
    logError(sqErr, { context: 'Fetching investors from SQLite' });
  }

  // No investors in either store yet -- this used to fall back to three
  // invented institutions with real-sounding brand names (Standard Bank,
  // Absa, SEDA), indistinguishable from real registered investors. An
  // empty list is the honest state when none have registered.
  res.json({ success: true, investors: [] });
});

// POST /api/investors or /api/investor - Register investor
router.post('/', async (req, res) => {
  const { name, fundType, email, phone, ticketSize } = req.body;
  if (!name || !email) {
    return res.status(400).json({ success: false, message: 'Missing investor name or email' });
  }

  const id = `inv-${Date.now()}`;
  const now = new Date().toISOString();
  const investorRecord = {
    id,
    name,
    email,
    phone: phone || '',
    fundType: fundType || 'Venture & Growth',
    ticketSize: ticketSize || 'R100,000 - R1,000,000',
    status: 'active',
    created_at: now
  };

  // Mirror to the in-memory fallback store (not persistent -- see
  // backend/db/sqlite.js); the Supabase write below is the durable copy.
  try {
    await runSql(
      `INSERT INTO investors (id, name, fund_type, email, phone, ticket_size, asset_allocation, active_deals, min_ticket, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, fundType || 'Venture & Growth', email, phone || '', ticketSize || 'R100,000 - R1,000,000', 'R10,000,000', 1, 'R50,000', now]
    );
  } catch (sqErr) {
    logError(sqErr, { context: 'Inserting investor into SQLite' });
  }

  try {
    await supabase.from('investors').insert({
      id,
      name,
      email,
      phone: phone || '',
      fund_type: fundType || 'Venture & Growth',
      ticket_size: ticketSize || 'R100,000 - R1,000,000',
      status: 'active',
      created_at: now
    });
  } catch (err) {
    logError(err, { context: 'Creating investor in Supabase' });
  }

  logInfo('Investor registered successfully in Supabase (and the in-memory fallback store)', { id, name });
  res.json({ success: true, investor: investorRecord });
});

// POST /api/investor/nda
//
// Real DocuSign eSignature integration (backend/lib/docusign.js), real
// "remote" signing -- DocuSign emails the signer an actual signing link.
// Without real credentials configured, this used to fabricate a
// plausible-looking envelope ID and claim "DocuSign envelope created
// successfully" even in production; now it only ever simulates outside
// production, and fails closed (503) in production when unconfigured,
// never a fabricated envelope.
router.post('/nda', async (req, res) => {
  const { name, email, company } = req.body;
  if (!name || !email) {
    return res.status(400).json({ success: false, message: 'Missing signer name or corporate email.' });
  }

  if (!isDocuSignConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({ success: false, message: 'NDA e-signature is not configured for production.' });
    }
    const envelopeId = `SIMULATED-ENV-${Math.floor(Math.random() * 9000000) + 1000000}`;
    logInfo('Investor NDA simulated envelope created (no real DocuSign credentials configured)', { name, email, envelopeId });
    return res.json({
      success: true,
      simulated: true,
      message: 'Simulated NDA envelope created. No real e-signature request was sent.',
      envelopeId,
      signer: { name, email, company: company || 'Capital Fund Member' },
      status: 'sent',
      completed: false,
      timestamp: new Date().toISOString()
    });
  }

  try {
    const { envelopeId, status } = await createNdaEnvelope({
      signerName: name,
      signerEmail: email,
      company: company || 'Capital Fund Member'
    });
    logInfo('Investor NDA real DocuSign envelope created and emailed to signer', { name, email, envelopeId });
    res.json({
      success: true,
      simulated: false,
      message: `A real DocuSign signing request has been emailed to ${email}.`,
      envelopeId,
      signer: { name, email, company: company || 'Capital Fund Member' },
      status,
      completed: false,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    logError('[DocuSign] Failed to create NDA envelope:', err);
    res.status(502).json({ success: false, message: 'Could not create the DocuSign NDA envelope right now. Please try again shortly.' });
  }
});

// GET /api/investor/nda/:envelopeId/status
//
// Real envelope status check -- the frontend polls this after the signer
// says they've completed signing in their email, and only unlocks the
// NDA-gated dashboard when DocuSign itself reports status: 'completed'.
// Never trust a client-supplied "I signed it" flag for something gating
// access to institutional trader data.
router.get('/nda/:envelopeId/status', async (req, res) => {
  const { envelopeId } = req.params;
  if (!isDocuSignConfigured()) {
    return res.status(503).json({ success: false, message: 'DocuSign is not configured.' });
  }
  try {
    const { status, completedAt } = await getEnvelopeStatus(envelopeId);
    res.json({ success: true, simulated: false, status, completedAt });
  } catch (err) {
    logError('[DocuSign] Failed to check envelope status:', err);
    res.status(502).json({ success: false, message: 'Could not check the DocuSign envelope status right now. Please try again shortly.' });
  }
});

// GET /api/investor/cohorts
//
// No real cohort-retention analytics pipeline exists (no data model tracks
// which onboarding quarter a business belongs to or its month-over-month
// retention). This used to hand back two invented cohorts with specific
// fabricated retention percentages, indistinguishable from real computed
// analytics, to a live dashboard (CohortMetrics.tsx) presented to
// investors. Returning an empty list plus an explicit `demo` flag so the
// frontend's illustrative fallback (openly a fallback in its own source)
// is used instead of the backend pretending to have real numbers.
router.get('/cohorts', (_req, res) => {
  res.json({ cohorts: [], demo: true, message: 'Cohort analytics are not yet available.' });
});

// GET /api/investor/:id - Get single investor. Admin-gated for the same
// reason as GET / above (name/email/phone PII) -- ids are generated as
// `inv-${Date.now()}` (sequential, guessable), so leaving this open would
// let anyone enumerate recent signups and harvest other investors' PII.
router.get('/:id', requireAdminRole, async (req, res) => {
  const { id } = req.params;
  try {
    const { data } = await supabase.from('investors').select('*').eq('id', id).single();
    if (data) return res.json({ success: true, investor: mapRowToInvestor(data) });
  } catch (err) {
    logError(err, { context: 'Fetching investor by ID from Supabase' });
  }

  try {
    const row = await getSql('SELECT * FROM investors WHERE id = ?', [id]);
    if (row) return res.json({ success: true, investor: mapRowToInvestor(row) });
  } catch (sqErr) {
    logError(sqErr, { context: 'Fetching investor by ID from SQLite' });
  }

  // No matching investor in either store -- this used to fabricate a fake
  // "Township Growth Capital" record for any unknown id instead of 404ing.
  res.status(404).json({ success: false, error: 'Investor not found' });
});

export { router as investorRoutes };
export default router;

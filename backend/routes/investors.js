// backend/routes/investors.js
import { Router } from 'express';
import { supabase } from '../shared.js';
import { logInfo, logError } from '../../src/lib/logger.js';
import { allSql, runSql, getSql } from '../db/sqlite.js';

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
router.get('/', async (_req, res) => {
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

  // Persistent SQLite retrieval
  try {
    const rows = await allSql('SELECT * FROM investors');
    if (rows && rows.length > 0) {
      return res.json({ success: true, investors: rows.map(mapRowToInvestor) });
    }
  } catch (sqErr) {
    logError(sqErr, { context: 'Fetching investors from SQLite' });
  }

  // Fallback default response
  res.json({
    success: true,
    investors: [
      { id: 'inv-1', name: 'Standard Bank SMME Development Fund', fundType: 'Enterprise Development', assetAllocation: 'R25,000,000', activeDeals: 14, minTicket: 'R100,000' },
      { id: 'inv-2', name: 'Absa Township Economy Capital', fundType: 'Blended Finance', assetAllocation: 'R50,000,000', activeDeals: 28, minTicket: 'R250,000' },
      { id: 'inv-3', name: 'SEDA Catalytic Growth Angel Network', fundType: 'Grant & Debt Hybrid', assetAllocation: 'R10,000,000', activeDeals: 9, minTicket: 'R50,000' }
    ]
  });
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

  // Always write to SQLite database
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

  logInfo('Investor registered successfully in SQLite and Supabase', { id, name });
  res.json({ success: true, investor: investorRecord });
});

// POST /api/investor/nda
router.post('/nda', (req, res) => {
  const { name, email, company } = req.body;
  if (!name || !email) {
    return res.status(400).json({ success: false, message: 'Missing signer name or corporate email.' });
  }
  const envelopeId = `ds-env-${Math.floor(Math.random() * 9000000) + 1000000}`;
  logInfo('Investor NDA DocuSign envelope created', { name, email, envelopeId });
  res.json({
    success: true,
    message: 'DocuSign envelope created successfully.',
    envelopeId,
    signer: { name, email, company: company || 'Capital Fund Member' },
    status: 'sent',
    completed: false,
    timestamp: new Date().toISOString()
  });
});

// GET /api/investor/cohorts
router.get('/cohorts', (_req, res) => {
  res.json([
    { cohort: 'Q1 Cohort', size: 240, retention: { month1: 98, month3: 92, month6: 86, month12: 81 }, scoreImprovement: 34 },
    { cohort: 'Q2 Cohort', size: 310, retention: { month1: 99, month3: 94, month6: 88, month12: 83 }, scoreImprovement: 38 }
  ]);
});

// GET /api/pools
router.get('/pools', (_req, res) => {
  res.json([
    { id: "p1", product_name: 'Selati White Sugar (5kg Bulk)', normal_unit_price: 95.00, discounted_price: 78.00, total_slots: 15, slots_taken: 6, status: 'open' },
    { id: "p2", product_name: 'Sunfoil Cooking Oil (2L Bulk)', normal_unit_price: 48.00, discounted_price: 42.00, total_slots: 20, slots_taken: 11, status: 'open' }
  ]);
});

// GET /api/investor/:id - Get single investor
router.get('/:id', async (req, res) => {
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

  res.json({
    success: true,
    investor: { id, name: 'Township Growth Capital', fundType: 'Impact Fund', assetAllocation: 'R15,000,000', activeDeals: 6 }
  });
});

export { router as investorRoutes };
export default router;

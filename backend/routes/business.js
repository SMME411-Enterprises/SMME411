// backend/routes/business.js
import { Router } from 'express';
import { supabase } from '../shared.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { logInfo, logWarn } from '../../src/lib/logger.js';
import { calculateRanking, getRankingTier } from '../../src/lib/directory/ranking-engine.js';
import { businessHealthEngine } from '../../src/lib/health/BusinessHealthEngine.js';
import { requireAuthenticatedUser, requireFieldAgentRole } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { TrustScoreEngine } from '../../src/lib/trust/TrustScoreEngine.js';
import { RulesEngine } from '../../src/lib/rules/rules-engine.ts';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { maybeSendTrustScoreUpdateEmail } from '../lib/trust-score-notifications.js';
import { logWarn as logWarnRules } from '../../src/lib/logger.js';

const router = Router();
const trustScoreEngine = new TrustScoreEngine();
const rulesEngine = new RulesEngine(supabase);

// Strips fields that have no business being handed back from the
// directory/list/search/lookup routes below -- these routes used to
// return the full Supabase row (full_record = { ...global.businessStore[id] })
// verbatim to ANY caller, which included every business's tax_number,
// vat_number, sars_number, id_number, bbbee_level, monthly_turnover, raw
// bank fields, and the internal user_id/phone/email -- a full compliance
// and financial record for any business on the platform, not just the
// caller's own. These routes genuinely need to stay broadly readable by
// any signed-in user (investors browsing opportunities, field agents
// listing businesses to visit, the public trade directory, the QR
// compliance scanner), so the fix is a field whitelist, not full
// ownership-gating.
const SENSITIVE_BUSINESS_FIELDS = [
  'user_id', 'tax_number', 'vat_number', 'sars_number', 'id_number',
  'owner_id_number', 'bbbee_level', 'monthly_turnover', 'revenue_monthly',
  'phone', 'email', 'bank_account_number', 'bank_name', 'account_number',
  'bank_account_opened', 'bankAccountOpened'
];
function sanitizeBusinessRecord(biz) {
  if (!biz || typeof biz !== 'object') return biz;
  const clean = { ...biz };
  for (const field of SENSITIVE_BUSINESS_FIELDS) delete clean[field];
  return clean;
}

// The real trigger point for src/lib/rules/rules-engine.ts: whenever a
// real trust-score update lands (this route and the void route below),
// evaluate the 'trust_score_updates' ruleset against the business's
// current real record. Wrapped so a rules-engine failure can never break
// the real ledger action it's attached to (same defensive pattern as
// backend/lib/business-graph.js).
async function runTrustScoreRules(businessId) {
  try {
    const { data: biz } = await supabase.from('businesses').select('*').eq('id', businessId).single();
    if (biz) await rulesEngine.evaluateRules(biz, 'trust_score_updates');
  } catch (err) {
    logWarnRules('[RulesEngine] evaluateRules failed:', err.message);
  }
}

// File persistence paths
const DATA_DIR = path.join(process.cwd(), 'data');
const BIZ_FILE = path.join(DATA_DIR, 'business_store.json');
const LEDGER_FILE = path.join(DATA_DIR, 'ledger_store.json');

// Ensure data directory exists
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  logInfo('Data dir creation notice:', err.message);
}

// Load initial stores from file if exists
const loadPersistedData = () => {
  if (!global.businessStore) {
    let loadedBiz = null;
    try {
      if (fs.existsSync(BIZ_FILE)) {
        loadedBiz = JSON.parse(fs.readFileSync(BIZ_FILE, 'utf8'));
      }
    } catch (e) {
      logWarn('Could not read business_store.json:', e.message);
    }

    global.businessStore = loadedBiz || {
      'b-gugulethu-trader': {
        id: 'b-gugulethu-trader',
        name: 'Gugulethu Spaza Traders',
        business_name: 'Gugulethu Spaza Traders (Pty) Ltd',
        registration_number: '2023/485938/07',
        location: '1423 NY 1, Gugulethu, Cape Town, ZA',
        city: 'Cape Town',
        province: 'Western Cape',
        trust_score: 785,
        trust_level: 'SILVER',
        industry: 'Retail / Spaza Shop',
        sector: 'Retail',
        owner_name: 'Thokozani Nkwanyana',
        phone: '+27 82 123 4567',
        email: 'thokozani@gugulethutraders.co.za',
        revenue_monthly: 24500,
        employee_count: 3,
        is_verified: true,
        created_at: '2023-05-10T00:00:00.000Z'
      },
      'b-soweto-mart': {
        id: 'b-soweto-mart',
        name: 'Dube Grocery Mart',
        business_name: 'Dube Grocery Mart CC',
        registration_number: '2021/104928/08',
        location: 'Zone 4, Soweto, Johannesburg, ZA',
        city: 'Johannesburg',
        province: 'Gauteng',
        trust_score: 840,
        trust_level: 'GOLD',
        industry: 'Retail Grocery',
        sector: 'Retail',
        owner_name: 'Sipho Dube',
        phone: '+27 83 987 6543',
        email: 'sipho@dubemart.co.za',
        revenue_monthly: 48000,
        employee_count: 6,
        is_verified: true,
        created_at: '2021-08-15T00:00:00.000Z'
      }
    };
  }

  if (!global.ledgerEntries) {
    let loadedLedger = null;
    try {
      if (fs.existsSync(LEDGER_FILE)) {
        loadedLedger = JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8'));
      }
    } catch (e) {
      logWarn('Could not read ledger_store.json:', e.message);
    }

    global.ledgerEntries = loadedLedger || {
      'b-gugulethu-trader': [
        {
          id: 'ledg-001',
          business_id: 'b-gugulethu-trader',
          amount: 3450,
          type: 'SALE',
          description: 'Bulk Maize Meal & Oil Supply Sale',
          category: 'Sales',
          payment_method: 'OZOW_EFT',
          date: new Date(Date.now() - 86400000 * 2).toISOString(),
          trust_points_gained: 5
        },
        {
          id: 'ledg-002',
          business_id: 'b-gugulethu-trader',
          amount: 1200,
          type: 'EXPENSE',
          description: 'Stock Inventory Purchase - Komani FMCG',
          category: 'Cost of Goods',
          payment_method: 'DEBIT_CARD',
          date: new Date(Date.now() - 86400000 * 4).toISOString(),
          trust_points_gained: 2
        }
      ]
    };
  }
};

loadPersistedData();

// Save state to file disk
const savePersistedData = () => {
  try {
    fs.writeFileSync(BIZ_FILE, JSON.stringify(global.businessStore, null, 2), 'utf8');
    fs.writeFileSync(LEDGER_FILE, JSON.stringify(global.ledgerEntries, null, 2), 'utf8');
  } catch (err) {
    logWarn('Error saving data to disk persistence:', err.message);
  }
};

// Sync active state from Supabase to prevent write-only disconnects
const syncFromSupabase = async () => {
  try {
    const { data: dbBusinesses, error: bizErr } = await supabase.from('businesses').select('*');
    if (!bizErr && Array.isArray(dbBusinesses) && dbBusinesses.length > 0) {
      dbBusinesses.forEach(b => {
        if (b && b.id) {
          global.businessStore[b.id] = { ...global.businessStore[b.id], ...b };
        }
      });
      savePersistedData();
    }
  } catch (e) {
    // ignore
  }

  try {
    const { data: dbLedger, error: ledgErr } = await supabase.from('ledger_entries').select('*');
    if (!ledgErr && Array.isArray(dbLedger) && dbLedger.length > 0) {
      dbLedger.forEach(entry => {
        if (entry && entry.business_id) {
          if (!global.ledgerEntries[entry.business_id]) {
            global.ledgerEntries[entry.business_id] = [];
          }
          const existingIdx = global.ledgerEntries[entry.business_id].findIndex(e => e.id === entry.id);
          if (existingIdx >= 0) {
            global.ledgerEntries[entry.business_id][existingIdx] = entry;
          } else {
            global.ledgerEntries[entry.business_id].push(entry);
          }
        }
      });
      savePersistedData();
    }
  } catch (e) {
    // ignore
  }
};

// Initial background sync from Supabase
syncFromSupabase().catch(() => {});

// GET /public/:id
//
// Used to fall back to a fabricated "Verified SMME Enterprise" record
// (fake 750 trust score, fake "SILVER" level) for ANY id that wasn't in
// the in-memory cache -- any caller querying a mistyped, deleted, or not-
// yet-synced business id silently got a fictitious business back with no
// indication it wasn't real. Now honestly 404s instead.
//
// Requires a signed-in caller -- this route, /search, /:id and / (list)
// used to have no auth at all, so anyone on the internet could enumerate
// every business's full Supabase row (see SENSITIVE_BUSINESS_FIELDS above
// for exactly what that leaked). Real callers (InvestorDashboard,
// FieldAgentApp, the onboarding duplicate-name check, the field-agent QR
// compliance scanner) are all already-authenticated screens.
router.get('/public/:id', requireAuthenticatedUser, async (req, res) => {
  await syncFromSupabase().catch(() => {});
  const { id } = req.params;
  const biz = global.businessStore[id];
  if (!biz) {
    return res.status(404).json({ success: false, error: `No business found with id "${id}"` });
  }
  res.json(sanitizeBusinessRecord(biz));
});

// GET /search & POST /search -- see the auth/sanitization comment on
// GET /public/:id above; same reasoning applies here.
const handleSearch = async (req, res) => {
  await syncFromSupabase().catch(() => {});
  const query = (req.query?.q || req.query?.query || req.body?.query || '').toLowerCase();
  const sector = (req.query?.sector || req.body?.sector || '').toLowerCase();
  const province = (req.query?.province || req.body?.province || '').toLowerCase();

  const allBiz = Object.values(global.businessStore);
  let results = allBiz;

  if (query) {
    results = results.filter(b => 
      b.name.toLowerCase().includes(query) ||
      b.business_name.toLowerCase().includes(query) ||
      b.industry.toLowerCase().includes(query) ||
      (b.registration_number && b.registration_number.toLowerCase().includes(query)) ||
      (b.owner_name && b.owner_name.toLowerCase().includes(query))
    );
  }

  if (sector) {
    results = results.filter(b => (b.sector || '').toLowerCase().includes(sector) || b.industry.toLowerCase().includes(sector));
  }

  if (province) {
    results = results.filter(b => (b.province || '').toLowerCase().includes(province));
  }

  const sortBy = (req.query?.sortBy || req.body?.sortBy || '').toLowerCase();
  if (sortBy === 'ranking' || sortBy === 'trust_score') {
    results = results.map(b => {
      const ranking = calculateRanking({
        verificationLevel: b.registered ? 100 : (b.trust_score ? Math.min(100, b.trust_score / 10) : 0),
        dnaCompletion: b.dna_score || 50,
        fundingReadiness: b.funding_readiness || 50,
        reviewScore: b.review_score || 3,
        communityParticipation: b.community_score || 50
      });
      return { ...b, ranking, rankingTier: getRankingTier(ranking) };
    }).sort((a, b) => b.ranking - a.ranking);
  }

  res.json({
    success: true,
    count: results.length,
    businesses: results.map(sanitizeBusinessRecord)
  });
};

router.get('/search', requireAuthenticatedUser, handleSearch);
router.post('/search', requireAuthenticatedUser, handleSearch);

// GET /api/business/cashflow/today -- real cash-in/cash-out for the
// caller's own business today, read from financial_transactions (the
// same authoritative table bank-linked transactions and
// FinancialTrustCentreService already populate/read elsewhere). This
// backs the Command Centre's Daily Operations tab, which previously
// showed a fixed R12,500/R8,400 figure for every business regardless of
// any real data.
router.get('/cashflow/today', requireAuthenticatedUser, async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const { data, error } = await supabase
      .from('financial_transactions')
      .select('amount, transaction_type')
      .eq('business_id', own.id)
      .gte('transaction_date', startOfDay.toISOString())
      .lt('transaction_date', endOfDay.toISOString());

    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }

    const transactions = data || [];
    const inTypes = new Set(['credit', 'deposit']);
    const outTypes = new Set(['debit', 'withdrawal', 'payment']);
    let cashIn = 0;
    let cashOut = 0;
    for (const t of transactions) {
      const amount = Math.abs(Number(t.amount) || 0);
      if (inTypes.has(t.transaction_type)) cashIn += amount;
      else if (outTypes.has(t.transaction_type)) cashOut += amount;
    }

    res.json({
      success: true,
      hasData: transactions.length > 0,
      cashIn,
      cashOut,
      net: cashIn - cashOut,
      entriesToday: transactions.length
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /ledger -- used to take `businessId` straight from an unauthenticated
// client query param (defaulting to a hardcoded demo id), so anyone could
// read any business's ledger entries by guessing/enumerating ids. Scoped
// server-side to the caller's own business now, matching POST /ledger
// below.
router.get('/ledger', requireAuthenticatedUser, async (req, res) => {
  await syncFromSupabase().catch(() => {});
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;
  const entries = global.ledgerEntries[businessId] || [];
  res.json({
    success: true,
    businessId,
    ledger: entries,
    summary: {
      totalEntries: entries.length,
      totalIncome: entries.filter(e => e.type === 'SALE' || e.amount > 0).reduce((sum, e) => sum + Math.abs(e.amount), 0),
      totalExpense: entries.filter(e => e.type === 'EXPENSE').reduce((sum, e) => sum + Math.abs(e.amount), 0)
    }
  });
});

// POST /ledger -- requires auth and always writes to the caller's own
// business, resolved server-side via getOrCreateOwnBusiness. This used to
// take `businessId` straight from the client body with no auth at all, so
// anyone could log a ledger entry (and the trust-score bump it grants) for
// any business id they chose, or repeatedly self-award points on their own
// by just posting a bigger `amount`.
router.post('/ledger', requireAuthenticatedUser, async (req, res) => {
  const { amount, type = 'SALE', description = 'Transaction Log', category = 'General', payment_method = 'CASH', date } = req.body;

  if (!amount) {
    return res.status(400).json({ success: false, error: 'Transaction amount is required' });
  }

  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;

  const newEntry = {
    id: `ledg-${Date.now()}`,
    business_id: businessId,
    amount: Number(amount),
    type: type.toUpperCase(),
    description,
    category,
    payment_method,
    date: date || new Date().toISOString(),
    trust_points_gained: Math.min(10, Math.ceil(Math.abs(Number(amount)) / 500))
  };

  // Supabase is the durable store of record for the ledger -- a trader's
  // real sales/expense history, and the trust-score points it grants, must
  // never be lost on a restart or diverge between instances just because
  // the in-memory/local-file cache below accepted the write. This used to
  // insert into Supabase as a best-effort secondary (swallowed try/catch)
  // AFTER already committing to the in-memory store and responding
  // success -- a genuine DB failure (permissions, network, outage) was
  // invisible to the trader, who saw "recorded" for an entry that could
  // vanish on the next restart (ephemeral filesystem) or never appear on a
  // second instance (global.ledgerEntries is per-process). Writing to
  // Supabase first, and failing the request honestly if it errors, makes
  // the in-memory/file cache a pure read-performance layer rather than a
  // second, unreconciled source of truth.
  const { error: ledgerInsertErr } = await supabase.from('ledger_entries').insert(newEntry);
  if (ledgerInsertErr) {
    logWarn('Supabase ledger insert failed:', ledgerInsertErr.message);
    return res.status(503).json({
      success: false,
      error: 'Could not record this ledger entry -- the database is temporarily unavailable. Nothing was saved; please try again.'
    });
  }

  if (!global.ledgerEntries[businessId]) {
    global.ledgerEntries[businessId] = [];
  }
  global.ledgerEntries[businessId].unshift(newEntry);
  savePersistedData();

  // Award real trust-score points via the same TrustScoreEngine every
  // other real verification route uses (platformActivity component --
  // same bucket backend/routes/kazang.js's sales-volume bonus already
  // uses), instead of bumping a separate global.businessStore.trust_score
  // field that only ever existed for the two hardcoded demo businesses
  // seeded at server startup: getOrCreateOwnBusiness always resolves to a
  // real Supabase businesses.id for a real signed-in user, which
  // global.businessStore is never keyed by, so that bump was silently a
  // no-op for every real user. This used to also be a second, unreconciled
  // "trust score" shown only in local optimistic UI state (HomePortal.tsx)
  // that reverted to the stale businesses.trust_score column on next
  // reload, since nothing ever persisted the bump anywhere durable for a
  // real business.
  let newTrustScore;
  try {
    const result = await trustScoreEngine.addPoints(
      businessId,
      'platformActivity',
      newEntry.trust_points_gained,
      `${newEntry.type === 'EXPENSE' ? 'Expense' : 'Sales'} ledger entry logged: R${newEntry.amount}`,
      { entryId: newEntry.id, amount: newEntry.amount }
    );
    newTrustScore = result.overall;
    maybeSendTrustScoreUpdateEmail(businessId, result).catch((err) => logWarn('Trust score email notice:', err.message));
    runTrustScoreRules(businessId);
  } catch (trustErr) {
    logWarn('Could not award trust points for ledger entry:', trustErr.message);
  }

  res.json({
    success: true,
    message: 'Ledger transaction recorded',
    entry: newEntry,
    trustScoreBonus: newEntry.trust_points_gained,
    newTrustScore
  });
});

// DELETE /ledger/:id -- voids a ledger entry, scoped to the caller's own
// business and reversing the trust_points_gained bump that POST /ledger
// granted, so a user can't inflate their score by posting and re-posting.
router.delete('/ledger/:id', requireAuthenticatedUser, async (req, res) => {
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;
  const entries = global.ledgerEntries[businessId] || [];
  const idx = entries.findIndex(e => e.id === req.params.id);

  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'Ledger entry not found' });
  }

  // Same durable-store-first fix as POST /ledger above -- a void must
  // actually remove the entry from Supabase, not just from this process's
  // in-memory cache, or the entry reappears on the next syncFromSupabase()
  // pull or on a second instance.
  const { error: ledgerDeleteErr } = await supabase.from('ledger_entries').delete().eq('id', req.params.id);
  if (ledgerDeleteErr) {
    logWarn('Supabase ledger delete failed:', ledgerDeleteErr.message);
    return res.status(503).json({ success: false, error: 'Could not void this ledger entry -- the database is temporarily unavailable. Please try again.' });
  }

  const [removed] = entries.splice(idx, 1);
  savePersistedData();

  // Reverse the real trust-score points POST /ledger awarded above (same
  // TrustScoreEngine, negative delta) instead of the dead
  // global.businessStore bump this used to reverse.
  let newTrustScore;
  if (removed.trust_points_gained) {
    try {
      const result = await trustScoreEngine.addPoints(
        businessId,
        'platformActivity',
        -removed.trust_points_gained,
        `${removed.type === 'EXPENSE' ? 'Expense' : 'Sales'} ledger entry voided: R${removed.amount}`,
        { entryId: removed.id }
      );
      newTrustScore = result.overall;
      maybeSendTrustScoreUpdateEmail(businessId, result).catch((err) => logWarn('Trust score email notice:', err.message));
    } catch (trustErr) {
      logWarn('Could not reverse trust points for voided ledger entry:', trustErr.message);
    }
  }

  res.json({ success: true, message: 'Ledger entry voided', id: removed.id, newTrustScore });
});

// POST /register -- creates a business record on behalf of SOMEONE ELSE
// (the new trader has no account of their own yet), so this is gated to
// field agents/admins rather than any signed-in user -- otherwise any
// trader could call this to spam-create arbitrary phantom businesses
// unrelated to their own account. Runs through the service-role client
// (backend/shared.js), which is what makes this legal at all: businesses'
// real RLS insert policy (402_fix_business_ownership.sql) requires
// auth.uid() = user_id, which a field agent registering someone else's
// business can never satisfy directly from the client.
router.post('/register', requireFieldAgentRole, async (req, res) => {
  const { name, owner_name, email, phone, sector, province, registration_number } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, error: 'Business name is required' });
  }

  // Real UUID -- `businesses.id` is `UUID PRIMARY KEY` (001_initial_schema.sql).
  // The previous `b-${name}-${timestamp}` string is not valid UUID syntax,
  // so the Supabase insert below would always be rejected by Postgres.
  const newId = crypto.randomUUID();
  const newBiz = {
    id: newId,
    name,
    business_name: `${name} (Pty) Ltd`,
    registration_number: registration_number || null,
    location: `${province || 'Gauteng'}, South Africa`,
    city: 'Johannesburg',
    province: province || 'Gauteng',
    trust_score: 0,
    trust_level: 'UNRANKED',
    industry: sector || 'General Services',
    sector: sector || 'General',
    owner_name: owner_name || 'Business Owner',
    phone: phone || '+27 82 000 0000',
    email: email || 'contact@smme.co.za',
    revenue_monthly: 0,
    employee_count: 1,
    is_verified: false,
    onboarded_by_agent_id: req.agentUser.id,
    created_at: new Date().toISOString()
  };

  // Supabase is the durable store of record here, same reasoning as
  // POST /ledger above: write it first and fail the request honestly if
  // it errors, instead of committing to the in-memory/file cache and
  // reporting success regardless. `newBiz` above intentionally carries
  // several fields (`name`, `city`, `province`, `sector`, `owner_name`,
  // `phone`, `email`, `revenue_monthly`, `is_verified`) that are NOT real
  // columns on `businesses` (confirmed against every supabase/migrations/
  // *.sql -- only `business_name`, `location`, `industry`,
  // `employee_count`, `monthly_turnover`, `trust_score`, `trust_level` and
  // `onboarded_by_agent_id` are real) -- that shape stays as the
  // legacy response/in-memory-cache object (existing callers already
  // depend on it), but the real Supabase write below uses only real
  // columns, mapped onto their actual names (`sector`->`industry`,
  // `revenue_monthly`->`monthly_turnover`, `city`/`province` folded into
  // the single real `location` column).
  //
  // `user_id` is `NOT NULL` with a FK to `auth.users` -- the new trader
  // has no account yet at this point in the flow, so there's no real
  // owner id to put here. Attributing the row to the registering agent
  // (who does have a real auth.users id) is a deliberate, documented
  // stand-in so this write can actually succeed rather than fail on a
  // NOT NULL violation; it means the agent's own businesses_owner_*
  // RLS policies apply to this row until a real ownership-transfer/claim
  // flow exists for a trader to take over a business a field agent
  // registered on their behalf (no such flow exists yet anywhere in this
  // codebase).
  const dbPayload = {
    id: newId,
    user_id: req.agentUser.id,
    business_name: newBiz.business_name,
    registration_number: newBiz.registration_number,
    location: newBiz.location,
    industry: newBiz.industry,
    employee_count: newBiz.employee_count,
    monthly_turnover: newBiz.revenue_monthly,
    trust_score: newBiz.trust_score,
    trust_level: newBiz.trust_level,
    onboarded_by_agent_id: req.agentUser.id,
    created_at: newBiz.created_at
  };

  const { error: insertErr } = await supabase.from('businesses').insert(dbPayload);
  if (insertErr) {
    logWarn('Supabase business register insert failed:', insertErr.message);
    return res.status(502).json({
      success: false,
      error: 'Could not register this business -- the database write failed. Nothing was saved; please try again.'
    });
  }

  global.businessStore[newId] = newBiz;

  // Save to disk persistence
  savePersistedData();

  // welcomeBusiness was built (backend/config/email-templates.js) but never
  // called by a real trigger -- see docs/email_plan.md Phase 5.1. This is
  // that trigger: only fires when the field agent captured a real email,
  // never the 'contact@smme.co.za' placeholder above. Queued rather than
  // awaited so a slow/failed send never blocks or fails the registration
  // response -- EmailQueue already owns retry/rate-limit/logging.
  if (email && email !== 'contact@smme.co.za') {
    emailQueue.enqueue({
      to: email,
      subject: `Welcome to SMME411, ${name}!`,
      html: emailTemplates.welcomeBusiness(name),
      from: defaultFrom
    }).catch((err) => logWarn('Welcome email enqueue notice:', err.message));
  }

  res.json({
    success: true,
    message: 'Business successfully onboarded to SMME411 Ecosystem',
    business: newBiz
  });
});

// POST /field-visits -- records a real, durable check-in against a
// business, attributed to the real signed-in field agent (see
// 431_field_visit_logs.sql). Logs one row per toggle rather than upserting
// so "visited" and "undo" both leave an auditable trail; the most recent
// row for a given business on a given day is what the UI treats as current.
router.post('/field-visits', requireFieldAgentRole, async (req, res) => {
  const { businessId, visited } = req.body;
  if (!businessId) {
    return res.status(400).json({ success: false, error: 'businessId is required' });
  }

  const row = {
    id: `fv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    business_id: businessId,
    agent_id: req.agentUser.id,
    visited: visited !== false,
    created_at: new Date().toISOString()
  };

  try {
    const { error } = await supabase.from('field_visit_logs').insert(row);
    if (error) throw error;
  } catch (err) {
    logWarn('Field visit log insert failed:', err.message);
    return res.status(500).json({ success: false, error: 'Could not save the field visit record.' });
  }

  res.json({ success: true, log: row });
});

// GET /field-visits -- the signed-in agent's own check-in history (RLS
// would allow the same read directly from the client, but routing it
// through the authenticated API keeps the agent identity resolution in
// one place).
router.get('/field-visits', requireFieldAgentRole, async (req, res) => {
  const days = Math.min(30, Math.max(1, parseInt(req.query.days, 10) || 7));
  const since = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();

  try {
    const { data, error } = await supabase
      .from('field_visit_logs')
      .select('*')
      .eq('agent_id', req.agentUser.id)
      .gte('created_at', since)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, logs: data || [] });
  } catch (err) {
    logWarn('Field visit log fetch failed:', err.message);
    res.json({ success: true, logs: [] });
  }
});

// POST /success-stories -- lets an authenticated business owner publish a
// real success story for their own business (see
// supabase/migrations/418_success_stories.sql). src/components/stories/
// PublicSuccessStories.tsx used to only save submissions to localStorage
// while telling the submitter it was "now live on the SMME411 platform" --
// it never was, since nothing else could ever read that browser's
// localStorage. This actually persists it, visible to every visitor.
router.post('/success-stories', requireAuthenticatedUser, async (req, res) => {
  const { storyType, title, description, founderName, beforeScore, afterScore, employeeCount, fundingAmount, challenges, assistanceReceived, statusText } = req.body || {};
  if (!title || !description) {
    return res.status(400).json({ success: false, error: 'title and description are required' });
  }

  const own = await getOrCreateOwnBusiness(req.user.id);

  try {
    const { data, error } = await supabase
      .from('success_stories')
      .insert({
        business_id: own.id,
        story_type: storyType || 'milestone',
        title,
        description,
        founder_name: founderName || null,
        before_score: beforeScore ?? null,
        after_score: afterScore ?? null,
        employee_count: employeeCount ?? null,
        funding_amount: fundingAmount || null,
        challenges: challenges || null,
        assistance_received: assistanceReceived || null,
        status_text: statusText || 'Active',
      })
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, story: data });
  } catch (err) {
    logWarn('[Business] success-stories insert failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /health-check/:id -- derives every field from this specific business's
// own record instead of returning the same static literals (and silently
// falling back to the demo business's data) for whichever id is requested.
router.get('/health-check/:id', async (req, res) => {
  await syncFromSupabase().catch(() => {});
  const { id } = req.params;
  const biz = global.businessStore[id];

  if (!biz) {
    return res.status(404).json({ success: false, message: `No business found with id "${id}"` });
  }

  const trustScore = typeof biz.trust_score === 'number' ? biz.trust_score : 0;
  const trustLevel = trustScore >= 700 ? 'SILVER' : trustScore >= 400 ? 'BRONZE' : 'UNRANKED';

  const complianceChecks = [
    { label: 'CIPC Registration', done: !!biz.cipc_active },
    { label: 'SARS Tax Clearance', done: !!biz.sars_active },
    { label: 'Owner ID Verification', done: !!biz.id_verified },
    { label: 'Bank Account Verified', done: !!(biz.bank_account_opened || biz.bankAccountOpened) },
    { label: 'Onboarding Completed', done: !!biz.onboarding_completed }
  ];
  const completedCount = complianceChecks.filter(c => c.done).length;
  const missingDocuments = complianceChecks.filter(c => !c.done).map(c => c.label);
  const complianceScore = Math.round((completedCount / complianceChecks.length) * 100);

  // Funding readiness is not separately modeled anywhere yet -- deriving it
  // from the same compliance/trust signals funders actually care about,
  // rather than returning a fixed number for every business.
  const fundingScore = Math.round((trustScore / 10) * 0.5 + complianceScore * 0.5);
  const fundingStatus = fundingScore >= 70
    ? 'Eligible for Micro-Debt & SEDA Enterprise Grants'
    : fundingScore >= 40
      ? 'Building eligibility -- complete remaining compliance items to qualify'
      : 'Not yet eligible for funding matching';

  res.json({
    success: true,
    health: {
      trustScore,
      trustLevel,
      fundingScore,
      fundingStatus,
      complianceScore,
      complianceItems: `${completedCount} / ${complianceChecks.length} completed`,
      opportunities: missingDocuments.length,
      actions: missingDocuments.length > 0
        ? `${missingDocuments.length} outstanding compliance item${missingDocuments.length === 1 ? '' : 's'}`
        : 'No outstanding compliance items',
      missingDocuments,
      // No historical revenue/sales time series is tracked per business yet,
      // so an actual month-on-month growth rate can't be computed honestly.
      growthVelocity: 'Not enough historical data yet',
      bankStatementStatus: (biz.bank_account_opened || biz.bankAccountOpened) ? 'VERIFIED' : 'NOT CONNECTED'
    }
  });
});

// GET /health-check/:id/detailed -- full multi-factor health engine, alongside the
// simpler /health-check/:id above (kept as-is so BusinessHealthCheck.tsx's existing
// response shape doesn't change).
router.get('/health-check/:id/detailed', async (req, res) => {
  try {
    const health = await businessHealthEngine.calculateHealth(req.params.id);
    res.json({ success: true, health });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /me -- resolves the signed-in caller's own business id, server-side,
// via getOrCreateOwnBusiness (the same resolution banking.js and
// verification.js already use). Added so standalone frontend routes
// outside HomePortal's prop-drilled businessInfo (e.g. LegalHub's POPIA/
// data-subject-rights tabs) have a real way to learn "my own business id"
// instead of hardcoding a demo id like 'b-gugulethu-trader' for every
// signed-in user. Registered before the /:id param route below so a
// literal request to /me is never swallowed by it.
router.get('/me', requireAuthenticatedUser, async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    res.json({
      success: true,
      id: business.id,
      name: business.name,
      trust_score: business.trust_score ?? null,
      monthly_turnover: business.monthly_turnover ?? null
    });
  } catch (err) {
    logWarn('[Business] /me lookup failed:', err.message);
    res.status(500).json({ success: false, error: 'Could not resolve your business.' });
  }
});

// POST /welcome-email -- the self-service trader sign-up counterpart to
// POST /register's welcome email above. Supabase Auth's signUp() happens
// straight from the browser (src/lib/AuthContext.tsx), with no backend
// route in that request path to hook into directly, so this is instead
// called from AuthContext's onAuthStateChange listener on every SIGNED_IN
// event -- the only client-side signal that reliably covers both
// "confirmations disabled, session appears right after signUp()" and
// "confirmations enabled, session only appears once the user clicks the
// email link". welcome_email_sent_at (449_profile_welcome_email_tracking.sql)
// makes every call after the first a no-op rather than a resend on every
// future login, and the UPDATE ... WHERE welcome_email_sent_at IS NULL
// below claims it atomically so two concurrent calls (e.g. two open tabs)
// can never both send.
router.post('/welcome-email', requireAuthenticatedUser, async (req, res) => {
  try {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, full_name, business_name, welcome_email_sent_at')
      .eq('id', req.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return res.status(404).json({ success: false, error: 'Profile not found' });
    }

    // welcomeBusiness's copy ("your business profile has been initialized")
    // is trader-facing; an account later promoted to investor/municipal/
    // admin (role elevation is always out-of-band, see
    // 007_auth_profiles.sql) never wants it.
    if (profile.role !== 'trader') {
      return res.json({ success: true, sent: false, reason: 'not a trader account' });
    }

    if (profile.welcome_email_sent_at || !req.user.email) {
      return res.json({
        success: true,
        sent: false,
        reason: profile.welcome_email_sent_at ? 'already sent' : 'no email on file'
      });
    }

    const { data: claimed, error: claimError } = await supabase
      .from('profiles')
      .update({ welcome_email_sent_at: new Date().toISOString() })
      .eq('id', req.user.id)
      .is('welcome_email_sent_at', null)
      .select('id');

    if (claimError) {
      logWarn('[Business] welcome-email claim failed:', claimError.message);
      return res.status(500).json({ success: false, error: 'Could not record welcome email state' });
    }

    if (!claimed || claimed.length === 0) {
      // Lost the race to another concurrent request -- already sent.
      return res.json({ success: true, sent: false, reason: 'already sent' });
    }

    const displayName = profile.business_name || profile.full_name || 'your SMME411 account';
    emailQueue.enqueue({
      to: req.user.email,
      subject: `Welcome to SMME411, ${displayName}!`,
      html: emailTemplates.welcomeBusiness(displayName),
      from: defaultFrom
    }).catch((err) => logWarn('Welcome email enqueue notice:', err.message));

    res.json({ success: true, sent: true });
  } catch (err) {
    logWarn('[Business] welcome-email failed:', err.message);
    res.status(500).json({ success: false, error: 'Could not send welcome email' });
  }
});

// GET /:id
//
// Used to silently fall back to global.businessStore['b-gugulethu-trader']
// -- a completely different, real business's full record -- for ANY
// unmatched id. A caller looking up a mistyped, deleted, or not-yet-synced
// business id got back someone else's real name, owner, revenue and trust
// score with no indication it wasn't the business they asked for. This is
// reachable from live code (src/lib/reports/beautiful-reports.ts,
// src/lib/ai/forecasting.ts, src/components/agent/QrComplianceScannerModal.tsx
// call GET /api/business/:id). Now honestly 404s instead, and -- per the
// auth/sanitization comment on GET /public/:id above -- requires a signed-in
// caller and strips the sensitive fields before responding.
router.get('/:id', requireAuthenticatedUser, async (req, res) => {
  await syncFromSupabase().catch(() => {});
  const { id } = req.params;
  const biz = global.businessStore[id];
  if (!biz) {
    return res.status(404).json({ success: false, error: `No business found with id "${id}"` });
  }
  res.json({ success: true, business: sanitizeBusinessRecord(biz) });
});

// GET / (list all) -- see the auth/sanitization comment on GET /public/:id
// above; same reasoning applies here (real callers: InvestorDashboard.tsx,
// FieldAgentApp.tsx, both already-authenticated screens using the `api`
// client, which attaches the caller's real bearer token).
router.get('/', requireAuthenticatedUser, async (req, res) => {
  await syncFromSupabase().catch(() => {});
  res.json({
    success: true,
    count: Object.keys(global.businessStore).length,
    businesses: Object.values(global.businessStore).map(sanitizeBusinessRecord)
  });
});

export { router as businessRoutes };
export default router;

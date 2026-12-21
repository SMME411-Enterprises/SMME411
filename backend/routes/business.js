// backend/routes/business.js
import { Router } from 'express';
import { supabase } from '../shared.js';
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

// This file used to cache every business/ledger read in a process-local
// object (global.businessStore/global.ledgerEntries), seeded from -- and
// periodically written back to -- two local JSON files (data/
// business_store.json, data/ledger_store.json). That cache was never
// gated behind a "Supabase not configured" check, so every read-heavy
// route below (GET /public/:id, /search, /:id, / (list), /ledger) served
// exclusively from the file-backed cache, never a live Supabase query --
// real writes (POST/DELETE /ledger, POST /register) already went to
// Supabase first, but reads could silently drift from it: the
// best-effort syncFromSupabase() below only ever merged rows in, never
// removed one deleted from Supabase, and its errors were silently
// swallowed. A live check of this project found 0 real rows in
// `businesses` -- every business/ledger read this file served was
// coming entirely from the stale file cache. Removed; every route below
// now queries Supabase directly.
//
// Maps a real `businesses` row onto the response shape these routes have
// always returned (several fields here -- `name`, `sector`, `owner_name`,
// `revenue_monthly` -- are not real column names; see POST /register's
// own comment below for the real/legacy column mapping). `owner_name` has
// no real column on `businesses` at all (a business's owner metadata
// lives on `profiles`/`auth.users`, not here) -- left absent rather than
// guessed; both real callers of this field (beautiful-reports.ts,
// QrComplianceScannerModal.tsx) already fall back to "Not on file" for a
// missing value.
function mapBusinessRow(row) {
  return {
    id: row.id,
    name: row.business_name,
    business_name: row.business_name,
    registration_number: row.registration_number,
    location: row.location,
    industry: row.industry,
    sector: row.industry,
    trust_score: row.trust_score,
    trust_level: row.trust_level,
    employee_count: row.employee_count,
    revenue_monthly: row.monthly_turnover,
    monthly_turnover: row.monthly_turnover,
    owner_name: null,
    cipc_active: row.cipc_active,
    sars_active: row.sars_active,
    id_verified: row.id_verified,
    is_verified: !!(row.cipc_active && row.sars_active),
    onboarding_completed: row.onboarding_completed,
    created_at: row.created_at,
    user_id: row.user_id
  };
}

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
  const { id } = req.params;
  const { data: biz, error } = await supabase.from('businesses').select('*').eq('id', id).is('deleted_at', null).maybeSingle();
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
  if (!biz) {
    return res.status(404).json({ success: false, error: `No business found with id "${id}"` });
  }
  res.json(sanitizeBusinessRecord(mapBusinessRow(biz)));
});

// GET /search & POST /search -- see the auth/sanitization comment on
// GET /public/:id above; same reasoning applies here.
const handleSearch = async (req, res) => {
  const query = (req.query?.q || req.query?.query || req.body?.query || '').trim();
  const sector = (req.query?.sector || req.body?.sector || '').trim();
  const province = (req.query?.province || req.body?.province || '').trim();

  let dbQuery = supabase.from('businesses').select('*').is('deleted_at', null);

  if (query) {
    const escaped = query.replace(/[%_]/g, (c) => `\\${c}`);
    dbQuery = dbQuery.or(`business_name.ilike.%${escaped}%,industry.ilike.%${escaped}%,registration_number.ilike.%${escaped}%`);
  }
  if (sector) {
    dbQuery = dbQuery.ilike('industry', `%${sector.replace(/[%_]/g, (c) => `\\${c}`)}%`);
  }
  if (province) {
    dbQuery = dbQuery.ilike('location', `%${province.replace(/[%_]/g, (c) => `\\${c}`)}%`);
  }

  const { data, error } = await dbQuery;
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  let results = (data || []).map(mapBusinessRow);

  const sortBy = (req.query?.sortBy || req.body?.sortBy || '').toLowerCase();
  if (sortBy === 'ranking' || sortBy === 'trust_score') {
    results = results.map(b => {
      const ranking = calculateRanking({
        verificationLevel: b.cipc_active ? 100 : (b.trust_score ? Math.min(100, b.trust_score / 10) : 0),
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
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;
  const { data, error } = await supabase
    .from('ledger_entries')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
  const entries = data || [];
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
  // never be lost on a restart or diverge between instances. This used to
  // insert into Supabase as a best-effort secondary (swallowed try/catch)
  // AFTER already committing to a process-local/file cache and responding
  // success -- a genuine DB failure (permissions, network, outage) was
  // invisible to the trader, who saw "recorded" for an entry that could
  // vanish on the next restart (ephemeral filesystem) or never appear on a
  // second instance. Writing to Supabase first, and failing the request
  // honestly if it errors, makes Supabase the single, real source of truth
  // (GET /ledger above reads directly from it too -- no cache to drift
  // from it).
  const { error: ledgerInsertErr } = await supabase.from('ledger_entries').insert(newEntry);
  if (ledgerInsertErr) {
    logWarn('Supabase ledger insert failed:', ledgerInsertErr.message);
    return res.status(503).json({
      success: false,
      error: 'Could not record this ledger entry -- the database is temporarily unavailable. Nothing was saved; please try again.'
    });
  }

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

  // Scoped to business_id as well as id -- this used to validate ownership
  // only via a process-local cache already pre-scoped to the caller's
  // business, then delete from Supabase by bare id alone with no
  // business_id check in that query itself. Querying Supabase directly
  // for both id and business_id here closes that gap: a caller can only
  // ever look up (and therefore void) an entry that is actually theirs.
  const { data: entry, error: lookupErr } = await supabase
    .from('ledger_entries')
    .select('*')
    .eq('id', req.params.id)
    .eq('business_id', businessId)
    .maybeSingle();

  if (lookupErr) {
    return res.status(500).json({ success: false, error: lookupErr.message });
  }
  if (!entry) {
    return res.status(404).json({ success: false, error: 'Ledger entry not found' });
  }

  const { error: ledgerDeleteErr } = await supabase.from('ledger_entries').delete().eq('id', entry.id).eq('business_id', businessId);
  if (ledgerDeleteErr) {
    logWarn('Supabase ledger delete failed:', ledgerDeleteErr.message);
    return res.status(503).json({ success: false, error: 'Could not void this ledger entry -- the database is temporarily unavailable. Please try again.' });
  }

  const removed = entry;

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

// GET /notifications -- the caller's own real in-app notifications
// (004_tenant_isolation.sql's `notifications` table; QuietAIEngine,
// src/lib/ai/quiet-ai-engine.ts, is the real writer for the critical-
// urgency tier). The table's own RLS policy only ever matches a dead
// `app.current_tenant` session setting nothing in this app actually sets,
// so a browser client can never read a single row from it directly --
// this route goes through the service-role client instead, scoped to the
// caller's own business the same way GET /ledger above is.
router.get('/notifications', requireAuthenticatedUser, async (req, res) => {
  const own = await getOrCreateOwnBusiness(req.user.id);
  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, message, read, created_at')
    .eq('business_id', own.id)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
  res.json({ success: true, notifications: data || [] });
});

// PUT /notifications/:id/read -- marks one of the caller's own
// notifications read. Scoped to business_id as well as id, same reasoning
// as DELETE /ledger/:id above: a caller can only ever touch a notification
// that is actually theirs. PUT rather than PATCH -- the shared frontend
// api client (src/lib/api/APIClient.ts) only has get/post/put/delete.
router.put('/notifications/:id/read', requireAuthenticatedUser, async (req, res) => {
  const own = await getOrCreateOwnBusiness(req.user.id);
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', req.params.id)
    .eq('business_id', own.id);
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
  res.json({ success: true });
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
  // it errors. `newBiz` above intentionally carries several fields
  // (`name`, `city`, `province`, `sector`, `owner_name`, `phone`, `email`,
  // `revenue_monthly`, `is_verified`) that are NOT real columns on
  // `businesses` (confirmed against every supabase/migrations/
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

// GET /business/agent/performance-summary -- a real count of businesses
// THIS agent has onboarded (businesses.onboarded_by_agent_id, migration
// 414), for FieldAgentApp.tsx's progressive-disclosure tier (see
// src/lib/journey/roleProgress.ts). RLS on `businesses` is owner-scoped, so
// the agent's own client session can't read this directly -- needs the
// service-role query here, same honest real-count pattern as
// backend/routes/investors.js's /platform-stats.
router.get('/agent/performance-summary', requireFieldAgentRole, async (req, res) => {
  try {
    const { count, error } = await supabase
      .from('businesses')
      .select('*', { count: 'exact', head: true })
      .eq('onboarded_by_agent_id', req.agentUser.id);
    if (error) throw error;
    res.json({ success: true, onboardedCount: count || 0 });
  } catch (err) {
    logWarn('Agent performance summary fetch failed:', err.message);
    res.json({ success: true, onboardedCount: 0 });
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
  const { id } = req.params;
  const { data: row, error } = await supabase.from('businesses').select('*').eq('id', id).is('deleted_at', null).maybeSingle();
  if (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
  if (!row) {
    return res.status(404).json({ success: false, message: `No business found with id "${id}"` });
  }
  const biz = mapBusinessRow(row);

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
  const { id } = req.params;
  const { data: biz, error } = await supabase.from('businesses').select('*').eq('id', id).is('deleted_at', null).maybeSingle();
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
  if (!biz) {
    return res.status(404).json({ success: false, error: `No business found with id "${id}"` });
  }
  res.json({ success: true, business: sanitizeBusinessRecord(mapBusinessRow(biz)) });
});

// GET / (list all) -- see the auth/sanitization comment on GET /public/:id
// above; same reasoning applies here (real callers: InvestorDashboard.tsx,
// FieldAgentApp.tsx, both already-authenticated screens using the `api`
// client, which attaches the caller's real bearer token). Bounded to 500
// rows -- this used to return the whole process-local cache unbounded,
// which was fine for a handful of demo businesses but would be an
// unbounded payload against the real table as it grows.
router.get('/', requireAuthenticatedUser, async (req, res) => {
  const { data, error } = await supabase.from('businesses').select('*').is('deleted_at', null).limit(500);
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
  const businesses = (data || []).map(mapBusinessRow);
  res.json({
    success: true,
    count: businesses.length,
    businesses: businesses.map(sanitizeBusinessRecord)
  });
});

export { router as businessRoutes };
export default router;

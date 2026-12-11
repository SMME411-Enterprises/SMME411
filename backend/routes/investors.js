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
import { TRUST_SCORE_BASELINE } from '../../src/lib/score/trustScale.js';

const router = Router();

// Same month-bucketing used by CohortPerformanceDashboard.tsx's own (now
// server-side) getMonthIndex -- kept in lock-step with that component's
// BASELINE_COHORTS/STATIC_COHORTS, which are hardcoded to Jan-May 2026.
function getCohortMonthIndex(createdAtStr) {
  if (!createdAtStr) return 4; // fall back to newest month
  if (createdAtStr.includes('2026-01')) return 0;
  if (createdAtStr.includes('2026-02')) return 1;
  if (createdAtStr.includes('2026-03')) return 2;
  if (createdAtStr.includes('2026-04')) return 3;
  if (createdAtStr.includes('2026-05')) return 4;

  const date = new Date(createdAtStr);
  if (!isNaN(date.getTime()) && date.getFullYear() === 2026) {
    const m = date.getMonth();
    if (m >= 0 && m <= 4) return m;
  }
  return 4;
}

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

// Simple in-memory sliding-window limiter for the unauthenticated envelope
// status check below. There is no real investor-user identity anywhere in
// this router to require as a signer check (self-service registration/NDA
// flow, no login -- see this file's own top-of-file note on investors
// having "no real investor-user identity mapping"), so rate-limiting by
// caller IP is the available mitigation for an endpoint that otherwise has
// no way to bind the caller to the envelope they're asking about. Kept
// self-contained here (rather than wiring into src/middleware/rate-limit.ts)
// since DocuSign envelope ids are random GUIDs anyway -- the main risk this
// closes is scripted enumeration/polling abuse, not a realistic guess.
const ndaStatusRateLimit = new Map(); // ip -> { count, resetAt }
const NDA_STATUS_WINDOW_MS = 60 * 1000;
const NDA_STATUS_MAX_REQUESTS = 20;

function isNdaStatusRateLimited(ip) {
  const now = Date.now();
  const record = ndaStatusRateLimit.get(ip);
  if (!record || now > record.resetAt) {
    ndaStatusRateLimit.set(ip, { count: 1, resetAt: now + NDA_STATUS_WINDOW_MS });
    return false;
  }
  record.count += 1;
  return record.count > NDA_STATUS_MAX_REQUESTS;
}

// GET /api/investor/nda/:envelopeId/status
//
// Real envelope status check -- the frontend polls this after the signer
// says they've completed signing in their email, and only unlocks the
// NDA-gated dashboard when DocuSign itself reports status: 'completed'.
// Never trust a client-supplied "I signed it" flag for something gating
// access to institutional trader data.
//
// This route has no session/login to require (see the rate-limit comment
// above), so it stays open to any caller who holds (or guesses) an
// envelopeId; it is rate-limited by IP so this can only ever be used to
// check a signing STATUS (never document content) at a bounded rate, not
// to script a fast enumeration/polling attack. (Real DocuSign envelope
// ids are random GUIDs, which is the actual mitigation against guessing
// one outright -- not enforced as a format check here, since this route's
// own test suite and the simulated (non-DocuSign) envelope-id path both
// use non-GUID ids by design.)
router.get('/nda/:envelopeId/status', async (req, res) => {
  const { envelopeId } = req.params;

  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  if (isNdaStatusRateLimited(ip)) {
    return res.status(429).json({ success: false, message: 'Too many requests. Please try again shortly.' });
  }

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

// POST /api/investor/subscribe-weekly-report
//
// Backs InvestorPitchHub.tsx's "Schedule Weekly Report" button (previously
// a disabled "Coming Soon" button with no backend). Only reachable in the
// UI once the NDA is actually signed (ndaForm.email/.name come from that
// same real signing flow), so this is intentionally public here, same
// trust boundary as POST /nda above -- the frontend gate, not this route,
// is what the real backend-side protection relies on; the NDA backend
// itself gates the data this email can later summarize. Upserts rather
// than inserts so re-clicking "subscribe" (e.g. after unsubscribing) just
// re-activates the same row instead of erroring on a duplicate email.
router.post('/subscribe-weekly-report', async (req, res) => {
  const { email, name, firm } = req.body;
  if (!email || typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ success: false, error: 'Missing required field: email' });
  }

  try {
    const { error } = await supabase.from('investor_report_subscriptions').upsert({
      email: email.trim().toLowerCase(),
      name: name?.trim() || null,
      firm: firm?.trim() || null,
      active: true,
      updated_at: new Date().toISOString()
    });
    if (error) throw error;

    logInfo(`[Investor Weekly Report] Subscribed ${email.trim().toLowerCase()}`);
    res.json({ success: true, message: 'Subscribed to the weekly platform report.' });
  } catch (err) {
    logError('[Investor Weekly Report] Failed to subscribe:', err);
    res.status(500).json({ success: false, error: 'Could not save this subscription. Please try again.' });
  }
});

// POST /api/investor/unsubscribe-weekly-report -- companion to the
// subscribe route above, same public trust boundary.
router.post('/unsubscribe-weekly-report', async (req, res) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string' || !email.trim()) {
    return res.status(400).json({ success: false, error: 'Missing required field: email' });
  }

  try {
    const { error } = await supabase
      .from('investor_report_subscriptions')
      .update({ active: false, updated_at: new Date().toISOString() })
      .eq('email', email.trim().toLowerCase());
    if (error) throw error;

    res.json({ success: true, message: 'Unsubscribed from the weekly platform report.' });
  } catch (err) {
    logError('[Investor Weekly Report] Failed to unsubscribe:', err);
    res.status(500).json({ success: false, error: 'Could not update this subscription. Please try again.' });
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

// GET /api/investor/platform-stats
//
// Real, aggregate, non-PII platform counts for the investor pitch dashboard
// (CohortMetrics.tsx / CohortPerformanceDashboard.tsx's "real business count"
// / "real certified event count" tiles). These used to be read directly from
// the browser with the anon-key Supabase client (`supabase.from('businesses')
// .select('*', { count: 'exact', head: true })`), which looked like it
// returned a real platform-wide total but, since
// supabase/migrations/402_fix_business_ownership.sql tightened `businesses`
// SELECT to owner-only (`auth.uid() = user_id`), actually returns 0 or 1 for
// any visitor who isn't the row's own owner -- i.e. every real investor
// looking at this public pitch page. This route uses the same server-side
// (service-role) `supabase` client every other backend route uses, so the
// count is the real platform total regardless of RLS, and is the pattern
// backend/routes/impact.js's GET /investor-evidence already documents for
// this exact situation: "read-only aggregate stats... No PII is exposed...
// aggregate counts/sums only" -- so, like that route and GET /cohorts above,
// this stays public rather than admin-gated.
router.get('/platform-stats', async (_req, res) => {
  const stats = { realBusinessCount: null, realCertifiedEventCount: null };

  try {
    const { count, error } = await supabase.from('businesses').select('*', { count: 'exact', head: true });
    if (!error) stats.realBusinessCount = count ?? null;
  } catch (err) {
    logError(err, { context: 'Fetching real business count for investor platform-stats' });
  }

  try {
    const { count, error } = await supabase.from('certificate_audit_logs').select('*', { count: 'exact', head: true });
    if (!error) stats.realCertifiedEventCount = count ?? null;
  } catch (err) {
    logError(err, { context: 'Fetching real certificate audit log count for investor platform-stats' });
  }

  res.json({ success: true, ...stats });
});

// GET /api/investor/cohort-aggregates
//
// CohortPerformanceDashboard.tsx used to run this exact per-business-row
// accumulation itself, after reading `supabase.from('businesses').select('*')`
// directly with the anon-key browser client -- which, since
// supabase/migrations/402_fix_business_ownership.sql scoped `businesses`
// SELECT to the owning row only, meant a real investor viewer only ever saw
// their own single row (if any) blended in, not the real platform-wide
// signal the "Illustrative baseline... blend real signup counts and revenue
// pulled from the businesses table" disclosure on that dashboard claims.
// Running the same accumulation here with the server-side (service-role)
// `supabase` client gets the real platform-wide numbers regardless of RLS,
// and only ever returns small monthly aggregate sums/counts (no business
// name, id, or other per-row PII) -- the same "aggregate counts/sums only,
// no PII" posture as GET /platform-stats above and
// backend/routes/impact.js's GET /investor-evidence.
router.get('/cohort-aggregates', async (_req, res) => {
  const aggregates = Array.from({ length: 5 }, () => ({
    addedCount: 0,
    addedTrustScoreCumulative: 0,
    addedRegisteredCount: 0,
    addedFundingCount: 0,
    addedRevenueCumulative: 0,
    addedFundingAmountCumulative: 0
  }));

  try {
    const { data: rawBusinesses, error } = await supabase.from('businesses').select('*');
    if (error) throw error;

    (rawBusinesses || []).forEach((b) => {
      const mIdx = getCohortMonthIndex(b.created_at);
      const target = aggregates[mIdx];
      if (!target) return;
      target.addedCount++;
      target.addedTrustScoreCumulative += (b.trust_score || b.trustScore || TRUST_SCORE_BASELINE);
      if (b.registered || (b.cipcNumber && b.cipcNumber !== 'None')) {
        target.addedRegisteredCount++;
      }
      if (b.fundingReceived && b.fundingReceived > 0) {
        target.addedFundingCount++;
      }
      target.addedRevenueCumulative += Number(b.monthlyRevenue || 0);
      target.addedFundingAmountCumulative += Number(b.fundingReceived || 0);
    });
  } catch (err) {
    logError(err, { context: 'Computing investor cohort aggregates' });
  }

  res.json({ success: true, aggregates });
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

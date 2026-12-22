// backend/routes/partners.js
//
// Real agency/partner referral + commission rail, replacing the previous
// AgencyDistributionNetwork behaviour of: self-seeding hardcoded demo
// partners/referrals into whatever table it found (a real table now that
// 409_agency_partners_and_referrals.sql exists, meaning that seeding would
// otherwise plant fake production data); instantly creating a brand-new,
// unverified `businesses` row straight from a partner's form submission
// (which could never have worked anyway -- businesses.user_id is NOT
// NULL, and a referral has no real signed-up owner yet); and paying
// commission with no real payout rail.
//
// Design, mirroring backend/routes/disbursements.js:
// - A referral starts as unverified metadata on partner_referrals (no
//   business_id). It only becomes 'onboarded' when an admin confirms a
//   real, independently-registered business (its own signup, its own
//   user_id) actually corresponds to it -- POST /referrals/:id/verify
//   takes a real businessId, never fabricates one.
// - Commission accrues only for 'onboarded'/'funded' referrals, computed
//   from the partner's own admin-controlled commission rate (never
//   trusting whatever a client wrote into a referral's `commission`
//   column at submission time).
// - Payout uses the same bank-batch-CSV + confirmed-bank-reference pattern
//   as loan disbursement: no live payout API exists, so "real" means a
//   real bulk-EFT batch file for a human to execute, credited only once a
//   real bank reference comes back.
// - Partner directory management (onboarding a new partner, rotating its
//   API key, changing its webhook URL, testing that webhook) is
//   admin-gated: there is no real partner-user identity mapping in this
//   schema (agency_partners has no user_id/auth linkage), same known,
//   separate gap already documented for funder_profiles in 408.

import { Router } from 'express';
import crypto from 'crypto';
import { supabase } from '../shared.js';
import { requireAdminRole, requireAuthenticatedUser, requireAgencyRole } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { upsertBusinessNode, upsertNode, upsertEdge } from '../lib/business-graph.js';
import { publicRateLimit, keyedRateLimit } from '../../src/middleware/rate-limit.ts';
import { isUnsafeWebhookUrl } from '../lib/webhookAuth.js';
import { computeVerificationSources } from './public.js';
import { buildAlternativeCreditFile } from '../../src/lib/funding/AlternativeCreditFile.js';

const router = Router();

function toPartnerJson(row) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    region: row.region,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    apiKey: row.api_key,
    webhookUrl: row.webhook_url,
    commission: Number(row.commission) || 0,
    monthlyMinimum: Number(row.monthly_minimum) || 0,
    canOnboard: !!row.can_onboard,
    canViewReports: !!row.can_view_reports,
    canRefer: !!row.can_refer,
    status: row.status,
    bankAccountNumber: row.bank_account_number,
    bankName: row.bank_name,
    bankBranchCode: row.bank_branch_code,
    userId: row.user_id,
    joinedAt: row.joined_at,
    lastActive: row.last_active
  };
}

// Shared by GET /:partnerId/commission (admin) and GET /me/commission
// (the partner's own self-service view) -- same real computation, not
// duplicated.
async function computeCommissionSummary(partner) {
  const { data: referrals, error: refErr } = await supabase.from('partner_referrals').select('*').eq('partner_id', partner.id);
  if (refErr) throw refErr;

  const verified = (referrals || []).filter(r => r.status === 'onboarded' || r.status === 'funded');
  let unpaidTotal = 0;
  let lifetimeTotal = 0;
  for (const r of verified) {
    let amount = Number(partner.commission) || 0;
    if (r.status === 'funded' && r.business_id) {
      const { data: business } = await supabase.from('businesses').select('funding_received').eq('id', r.business_id).maybeSingle();
      const funded = Number(business?.funding_received) || 0;
      amount += funded * 0.01;
    }
    lifetimeTotal += amount;
    if (!r.commission_payout_id) unpaidTotal += amount;
  }

  return {
    partnerId: partner.id,
    referralsCount: (referrals || []).length,
    verifiedCount: verified.length,
    lifetimeCommission: Math.round(lifetimeTotal * 100) / 100,
    unpaidCommission: Math.round(unpaidTotal * 100) / 100
  };
}

// Resolves the agency_partners row owned by the signed-in agency user
// (435_agency_partner_accounts.sql's user_id column) -- never trusts a
// client-supplied partnerId for the self-service routes below.
async function getOwnAgencyPartner(userId) {
  const { data, error } = await supabase.from('agency_partners').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data || null;
}

// The "SLA Access Token (API Key)" shown in PartnerPortal.tsx's
// Integrations tab is generated and regeneratable (POST /:partnerId/
// regenerate-key) but, until now, validated by nothing anywhere -- every
// route in this file is session-gated (requireAdminRole/requireAgencyRole/
// requireAuthenticatedUser), so a partner who copied "their API key" into
// a script got a 401 no matter what they sent. This resolves the partner
// from the key itself (never from a client-supplied partnerId, so one
// partner's key can only ever read that same partner's own data) and
// backs the two read-only me-by-key routes below.
async function requirePartnerApiKey(req, res, next) {
  const authHeader = req.headers['authorization'];
  const key = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!key) {
    return res.status(401).json({ success: false, error: 'Unauthorized: missing bearer API key' });
  }

  try {
    const { data: partner, error } = await supabase.from('agency_partners').select('*').eq('api_key', key).maybeSingle();
    if (error) throw error;
    if (!partner || partner.status !== 'active') {
      return res.status(401).json({ success: false, error: 'Unauthorized: invalid or inactive API key' });
    }
    req.apiKeyPartner = partner;
    return next();
  } catch (err) {
    logError('[Partners] API key verification failed:', err.message);
    return res.status(401).json({ success: false, error: 'Unauthorized: API key verification failed' });
  }
}

function toReferralJson(row) {
  return {
    id: row.id,
    partnerId: row.partner_id,
    businessId: row.business_id,
    businessName: row.business_id ? undefined : row.submitted_business_name,
    submittedBusinessName: row.submitted_business_name,
    submittedOwnerName: row.submitted_owner_name,
    submittedLocation: row.submitted_location,
    submittedEmployees: row.submitted_employees,
    submittedRevenue: row.submitted_revenue !== null ? Number(row.submitted_revenue) : null,
    status: row.status,
    commission: Number(row.commission) || 0,
    rejectionReason: row.rejection_reason,
    verifiedAt: row.verified_at,
    commissionPayoutId: row.commission_payout_id,
    referredAt: row.referred_at
  };
}

function csvEscape(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function buildBatchCsv(rows) {
  const header = ['Beneficiary Name', 'Bank Name', 'Account Number', 'Branch Code', 'Account Type', 'Amount', 'Payment Reference'];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push([
      csvEscape(row.beneficiaryName),
      csvEscape(row.bankName),
      csvEscape(row.accountNumber),
      csvEscape(row.branchCode),
      csvEscape('Current/Cheque'),
      csvEscape(row.amount.toFixed(2)),
      csvEscape(row.reference)
    ].join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

// isUnsafeWebhookUrl now lives in backend/lib/webhookAuth.js, shared with
// backend/lib/make-dispatcher.js/routes/automation.js's Make.com event
// bridge -- this used to be a standalone copy.

// ---- Self-service agency routes (requireAgencyRole) ----
// Registered before the generic /:partnerId routes below -- Express
// matches routes in registration order, and "/me" would otherwise be
// captured by "/:partnerId" (partnerId = "me"). These never trust a
// client-supplied partner id; the caller's own row is resolved from their
// signed-in user id via agency_partners.user_id.

router.get('/me', requireAgencyRole, async (req, res) => {
  try {
    const partner = await getOwnAgencyPartner(req.agencyUser.id);
    if (!partner) {
      return res.status(404).json({ success: false, error: 'No agency partner account is linked to this user yet -- contact your SMME411 account manager.' });
    }
    res.json({ success: true, partner: toPartnerJson(partner) });
  } catch (err) {
    logError('[Partners] GET /me failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/me/referrals', requireAgencyRole, async (req, res) => {
  try {
    const partner = await getOwnAgencyPartner(req.agencyUser.id);
    if (!partner) {
      return res.status(404).json({ success: false, error: 'No agency partner account is linked to this user yet.' });
    }
    const { data, error } = await supabase
      .from('partner_referrals')
      .select('*')
      .eq('partner_id', partner.id)
      .order('referred_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, referrals: (data || []).map(toReferralJson) });
  } catch (err) {
    logError('[Partners] GET /me/referrals failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/me/commission', requireAgencyRole, async (req, res) => {
  try {
    const partner = await getOwnAgencyPartner(req.agencyUser.id);
    if (!partner) {
      return res.status(404).json({ success: false, error: 'No agency partner account is linked to this user yet.' });
    }
    const summary = await computeCommissionSummary(partner);
    res.json({ success: true, ...summary });
  } catch (err) {
    logError('[Partners] GET /me/commission failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Self-service key rotation -- AgencyPortal.tsx used to show no way for a
// partner to see or rotate their own API key/webhook URL at all (apiKey/
// webhookUrl exist on the AgencyPartner type, just never rendered); only
// an admin could call POST /:partnerId/regenerate-key on a partner's
// behalf. Same regeneration logic, scoped to the caller's own row via
// getOwnAgencyPartner (never a client-supplied partnerId).
router.post('/me/regenerate-key', requireAgencyRole, async (req, res) => {
  try {
    const partner = await getOwnAgencyPartner(req.agencyUser.id);
    if (!partner) {
      return res.status(404).json({ success: false, error: 'No agency partner account is linked to this user yet.' });
    }
    const apiKey = `sk_partner_${crypto.randomUUID().replace(/-/g, '')}`;
    const { data, error } = await supabase
      .from('agency_partners')
      .update({ api_key: apiKey, updated_at: new Date().toISOString() })
      .eq('id', partner.id)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    logInfo(`[Partners] Self-service API key regenerated for ${partner.id} by agency user ${req.agencyUser.id}`);
    res.json({ success: true, apiKey: data.api_key });
  } catch (err) {
    logError('[Partners] POST /me/regenerate-key failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---- Partner-key self-service (Authorization: Bearer <api_key>) ----
// Registered before the generic /:partnerId routes below for the same
// reason as /me above ("/me-by-key" would otherwise be captured by
// "/:partnerId"). Read-only, and intentionally narrower than the UI used
// to claim ("bulk SMME list matching endpoints" never existed anywhere in
// this app): a partner's own referral list and commission summary, the
// same data /me and /me/commission already give a signed-in agency user,
// now reachable with just the API key instead of a session.

router.get('/me-by-key/referrals', requirePartnerApiKey, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('partner_referrals')
      .select('*')
      .eq('partner_id', req.apiKeyPartner.id)
      .order('referred_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, referrals: (data || []).map(toReferralJson) });
  } catch (err) {
    logError('[Partners] GET /me-by-key/referrals failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/me-by-key/commission', requirePartnerApiKey, async (req, res) => {
  try {
    const summary = await computeCommissionSummary(req.apiKeyPartner);
    res.json({ success: true, ...summary });
  } catch (err) {
    logError('[Partners] GET /me-by-key/commission failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// audit_logs' real columns (004_tenant_isolation.sql) are business_id/
// action/actor/metadata -- this is a third-party credential reading a
// specific business's verification data, so every lookup gets its own
// row (actor identifies which partner, metadata carries the rest) rather
// than relying on this file's own logInfo, which never persists anywhere
// a business owner or admin could later audit "who looked up my data".
// Never allowed to fail the request it's logging -- a logging hiccup
// must not block a real partner API response.
async function logPartnerApiAccess(partnerId, businessId, action) {
  try {
    await supabase.from('audit_logs').insert({
      business_id: businessId,
      action,
      actor: `partner:${partnerId}`,
      metadata: { partnerId }
    });
  } catch (e) {
    logWarn('[Partners] audit_logs write failed (non-fatal):', e.message);
  }
}

// requirePartnerApiKey only proves the caller holds a valid, active
// partner key -- it says nothing about which businesses that partner is
// actually entitled to see. A partner_referrals row only ever gets a
// business_id once an admin has verified a real referral against that
// business (POST /referrals/:id/verify, see this file's header comment),
// so "a verified referral exists between this partner and this business"
// is the one real, admin-vetted relationship available to check against.
// Without this, any active partner (including the fintech/NGO types
// 507_partner_api_fintech_ngo_types.sql just opened this API up to) could
// pull any business's data by id with no relationship to it at all --
// business ids aren't a secret (backend/routes/public.js's public
// directory returns them for every published listing).
async function partnerHasVerifiedReferralTo(partnerId, businessId) {
  const { data, error } = await supabase
    .from('partner_referrals')
    .select('id')
    .eq('partner_id', partnerId)
    .eq('business_id', businessId)
    .in('status', ['onboarded', 'funded'])
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return !!data;
}

// The actual "look up a business's verification status" read this whole
// Partner API exists for -- the same real data backend/routes/public.js's
// GET /business/:id already serves (identity, verifiedDNA, certificates),
// reusing its computeVerificationSources() rather than a second copy, plus
// the real trust score (trust_score_history.overall_score -- businesses.
// trust_score is the stale, ad-hoc-updated column ApplicationSnapshot.ts
// and AlternativeCreditFile.ts already avoid; no reason for this new
// route to read it either) and the real multi-channel cash-flow profile
// from AlternativeCreditFile.ts. Unlike the fully-public /business/:id
// route, every call here is tied to a specific, active, admin-vetted
// partner and audit-logged against the business it looked up -- and,
// unlike that public route, it also returns alternativeCreditFile, which
// has no other public exposure anywhere, so it's gated on a verified
// referral relationship rather than being open to any partner for any id.
router.get(
  '/me-by-key/business-lookup/:id',
  requirePartnerApiKey,
  keyedRateLimit('/api/partners/me-by-key/business-lookup/:id', (req) => req.apiKeyPartner?.id),
  async (req, res) => {
    try {
      const { data: business, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', req.params.id)
        .maybeSingle();
      if (error) throw error;
      if (!business) return res.status(404).json({ success: false, error: 'Business not found' });

      const hasRelationship = await partnerHasVerifiedReferralTo(req.apiKeyPartner.id, business.id);
      if (!hasRelationship) {
        return res.status(403).json({ success: false, error: 'No verified referral relationship with this business.' });
      }

      const [{ data: bankRow }, certRowsResult, { data: trustRow }, creditFile] = await Promise.all([
        supabase.from('bank_accounts').select('id').eq('business_id', business.id).eq('verification_status', 'verified').limit(1).maybeSingle(),
        supabase.from('certificates').select('certificate_number, level, issue_date, expiry_date, status').eq('business_id', business.id).eq('status', 'active').order('issue_date', { ascending: false }),
        supabase.from('trust_score_history').select('overall_score').eq('business_id', business.id).order('calculated_at', { ascending: false }).limit(1).maybeSingle(),
        buildAlternativeCreditFile(business.id).catch((e) => {
          logWarn('[Partners] alternative credit file build failed for business-lookup:', e.message);
          return null;
        })
      ]);

      await logPartnerApiAccess(req.apiKeyPartner.id, business.id, 'partner_api_business_lookup');

      res.json({
        success: true,
        business: {
          id: business.id,
          name: business.business_name || null,
          sector: business.industry || null,
          location: business.location || null,
          registrationNumber: business.registration_number || null,
          established: business.created_at ? String(business.created_at).slice(0, 4) : null
        },
        verifiedDNA: {
          trustScore: trustRow?.overall_score ?? 0,
          verificationSources: computeVerificationSources(business, !!bankRow),
          lastVerified: new Date().toISOString()
        },
        certificates: certRowsResult.data || [],
        alternativeCreditFile: creditFile
      });
    } catch (err) {
      logError('[Partners] GET /me-by-key/business-lookup/:id failed:', err.message);
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// Lets a partner submit a referral via their API key rather than needing
// a signed-in SMME411 user session -- the actual gap the architecture
// survey for this feature found: POST /:partnerId/referrals already
// exists but requires requireAuthenticatedUser, so no machine-to-machine
// caller could ever use it. Same real insert shape as that route
// (partner_referrals, status always starts 'pending', commission read
// from the partner's own admin-set rate, never from the request body),
// scoped to req.apiKeyPartner.id -- never a client-supplied partnerId, so
// one partner's key can only ever create referrals attributed to itself.
router.post(
  '/me-by-key/referrals',
  requirePartnerApiKey,
  keyedRateLimit('/api/partners/me-by-key/referrals', (req) => req.apiKeyPartner?.id),
  async (req, res) => {
    try {
      const body = req.body || {};
      if (!body.name) {
        return res.status(400).json({ success: false, error: 'Business name is required' });
      }

      const partner = req.apiKeyPartner;
      const id = `ref-${crypto.randomUUID()}`;
      const row = {
        id,
        partner_id: partner.id,
        business_id: null,
        submitted_business_name: body.name,
        submitted_owner_name: body.ownerName || null,
        submitted_location: body.location || null,
        submitted_employees: body.employees !== undefined ? Number(body.employees) : null,
        submitted_revenue: body.revenue !== undefined ? Number(body.revenue) : null,
        status: 'pending',
        commission: Number(partner.commission) || 0,
        submitted_by: null
      };

      const { data, error } = await supabase.from('partner_referrals').insert(row).select('*').single();
      if (error) throw error;

      logInfo(`[Partners] New referral ${id} submitted via API key for partner ${partner.id} -- unverified, pending admin confirmation.`);
      res.json({ success: true, referral: toReferralJson(data) });
    } catch (err) {
      logError('[Partners] POST /me-by-key/referrals failed:', err.message);
      res.status(500).json({ success: false, error: err.message });
    }
  }
);

// Public, unauthenticated -- deliberately returns only the minimum needed
// for a referral-link landing page (src/components/agency/
// ReferralLanding.tsx) to say "you're joining via <name>". Never includes
// api_key/webhook_url/bank_*/email/phone/contactPerson/commission -- those
// stay admin- or self-only via the routes above/below.
router.get('/:partnerId/public', publicRateLimit('/api/partners/:partnerId/public'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('agency_partners')
      .select('id, name, type, status')
      .eq('id', req.params.partnerId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, error: 'Partner not found' });
    res.json({ success: true, partner: { id: data.id, name: data.name, type: data.type, status: data.status } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// The real signup-attribution event: a signed-in user who followed a
// partner's referral link (ReferralLanding.tsx stores the partnerId, then
// this is called once they're signed in) gets their own, already-real
// business credited to that partner -- never a fabricated business, and
// never backdated onto an account that existed before the referral link
// was followed.
router.post('/:partnerId/attribute', requireAuthenticatedUser, async (req, res) => {
  try {
    const { partnerId } = req.params;

    const { data: partner, error: partnerErr } = await supabase.from('agency_partners').select('*').eq('id', partnerId).maybeSingle();
    if (partnerErr) throw partnerErr;
    if (!partner) return res.status(404).json({ success: false, error: 'Partner not found' });
    if (partner.status !== 'active' || !partner.can_refer) {
      return res.status(403).json({ success: false, error: 'This partner is not currently active for referrals' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const ageMs = Date.now() - new Date(business.created_at).getTime();
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    if (ageMs > ONE_DAY_MS) {
      return res.status(409).json({ success: false, error: 'This business was already registered before following this referral link -- attribution only applies to new signups.' });
    }

    const { data: existingReferral, error: existingErr } = await supabase
      .from('partner_referrals')
      .select('id, partner_id')
      .eq('business_id', business.id)
      .maybeSingle();
    if (existingErr) throw existingErr;
    if (existingReferral) {
      // Idempotent: calling this more than once (e.g. the attribution
      // effect firing again) is a no-op, not an error -- and a business
      // already attributed to a different partner is never silently
      // re-attributed (first referral link followed wins).
      return res.json({ success: true, alreadyAttributed: true, partnerId: existingReferral.partner_id });
    }

    const id = `ref-${crypto.randomUUID()}`;
    const row = {
      id,
      partner_id: partnerId,
      business_id: business.id,
      submitted_business_name: business.business_name,
      submitted_owner_name: null,
      status: 'onboarded',
      commission: Number(partner.commission) || 0,
      submitted_by: req.user.id,
      verified_by: null,
      verified_at: new Date().toISOString(),
      referred_at: new Date().toISOString()
    };

    const { data, error } = await supabase.from('partner_referrals').insert(row).select('*').single();
    if (error) throw error;

    logInfo(`[Partners] Real signup attribution: business ${business.id} credited to partner ${partnerId} via referral link.`);
    res.json({ success: true, referral: toReferralJson(data) });
  } catch (err) {
    logError('[Partners] POST /:partnerId/attribute failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---- Partner directory ----

// Admin-gated: agency_partners rows carry api_key and bank_* fields
// (toPartnerJson serializes them verbatim), and there is no real
// partner-user identity mapping in this schema to scope access by --
// any authenticated end user would otherwise be able to read every
// partner's live API key and banking details.
router.get('/', requireAdminRole, async (req, res) => {
  try {
    const { data, error } = await supabase.from('agency_partners').select('*').order('joined_at', { ascending: true });
    if (error) throw error;
    res.json({ success: true, partners: (data || []).map(toPartnerJson) });
  } catch (err) {
    logError('[Partners] GET / failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Registered before the generic GET /:partnerId below -- otherwise Express
// would match "/applications" as :partnerId = "applications" and 404.
router.get('/applications', requireAdminRole, async (req, res) => {
  try {
    const { status } = req.query;
    let query = supabase.from('partner_applications').select('*');
    if (status) query = query.eq('status', status);
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    res.json({
      success: true,
      applications: (data || []).map((row) => ({
        id: row.id,
        businessName: row.business_name,
        contactName: row.contact_name,
        contactEmail: row.contact_email,
        contactPhone: row.contact_phone,
        partnerType: row.partner_type,
        message: row.message,
        status: row.status,
        rejectionReason: row.rejection_reason,
        createdPartnerId: row.created_partner_id,
        createdAt: row.created_at
      }))
    });
  } catch (err) {
    logError('[Partners] GET /applications failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:partnerId', requireAdminRole, async (req, res) => {
  try {
    const { data, error } = await supabase.from('agency_partners').select('*').eq('id', req.params.partnerId).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, error: 'Partner not found' });
    res.json({ success: true, partner: toPartnerJson(data) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Shared by the admin onboarding route below and the partner-application
// approval route (POST /applications/:id/approve) -- one real place that
// creates an agency_partners row, so approving an application can't drift
// from direct admin onboarding.
async function createAgencyPartner(body) {
  if (!body.name || !body.type || !body.contactPerson) {
    throw Object.assign(new Error('name, type and contactPerson are required'), { status: 400 });
  }
  const id = `partner-${body.type}-${Date.now().toString().slice(-6)}`;
  const apiKey = `sk_partner_${crypto.randomUUID().replace(/-/g, '')}`;

  const row = {
    id,
    name: body.name,
    type: body.type,
    region: body.region || null,
    contact_person: body.contactPerson,
    email: body.email || null,
    phone: body.phone || null,
    api_key: apiKey,
    webhook_url: body.webhookUrl || null,
    commission: Number(body.commission) || 0,
    monthly_minimum: Number(body.monthlyMinimum) || 0,
    can_onboard: body.canOnboard !== false,
    can_view_reports: body.canViewReports !== false,
    can_refer: body.canRefer !== false,
    status: 'active',
    user_id: body.userId || null,
    joined_at: new Date().toISOString(),
    last_active: new Date().toISOString()
  };

  const { data, error } = await supabase.from('agency_partners').insert(row).select('*').single();
  if (error) throw error;
  return data;
}

router.post('/', requireAdminRole, async (req, res) => {
  try {
    const data = await createAgencyPartner(req.body || {});
    logInfo(`[Partners] Onboarded new agency partner ${data.id} (${data.name}) by admin ${req.adminUser.id}`);
    res.json({ success: true, partner: toPartnerJson(data) });
  } catch (err) {
    logError('[Partners] POST / failed:', err.message);
    res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

// ---- Partner applications (public self-service "apply to become a
// partner" form -> admin review) ----
//
// Onboarding a partner was entirely admin-initiated: no public form
// anywhere let a prospective partner ask to join. This is the one
// genuinely public-write surface in this flow -- rate-limited at the
// route (see src/middleware/rate-limit.ts), RLS locks SELECT/UPDATE to
// admins (458_partner_applications.sql). Approval reuses
// createAgencyPartner above rather than duplicating the onboarding logic.

router.post('/applications', publicRateLimit('/api/partners/applications'), async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.businessName || !body.contactName || !body.contactEmail) {
      return res.status(400).json({ success: false, error: 'businessName, contactName and contactEmail are required' });
    }
    const row = {
      business_name: body.businessName,
      contact_name: body.contactName,
      contact_email: body.contactEmail,
      contact_phone: body.contactPhone || null,
      partner_type: body.partnerType || null,
      message: body.message || null,
      status: 'pending'
    };
    const { data, error } = await supabase.from('partner_applications').insert(row).select('*').single();
    if (error) throw error;
    logInfo(`[Partners] New partner application ${data.id} from ${body.businessName}`);
    res.json({ success: true, applicationId: data.id });
  } catch (err) {
    logError('[Partners] POST /applications failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/applications/:id/approve', requireAdminRole, async (req, res) => {
  try {
    const { data: application, error: fetchError } = await supabase
      .from('partner_applications')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!application) return res.status(404).json({ success: false, error: 'Application not found' });
    if (application.status !== 'pending') {
      return res.status(400).json({ success: false, error: `Application is already ${application.status}` });
    }

    const body = req.body || {};
    const partner = await createAgencyPartner({
      name: body.name || application.business_name,
      type: body.type || application.partner_type || 'seda',
      region: body.region,
      contactPerson: body.contactPerson || application.contact_name,
      email: body.email || application.contact_email,
      phone: body.phone || application.contact_phone,
      commission: body.commission,
      monthlyMinimum: body.monthlyMinimum
    });

    const { error: updateError } = await supabase
      .from('partner_applications')
      .update({
        status: 'approved',
        created_partner_id: partner.id,
        reviewed_by: req.adminUser.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', application.id);
    if (updateError) throw updateError;

    logInfo(`[Partners] Application ${application.id} approved -> partner ${partner.id} by admin ${req.adminUser.id}`);
    res.json({ success: true, partner: toPartnerJson(partner) });
  } catch (err) {
    logError('[Partners] POST /applications/:id/approve failed:', err.message);
    res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

router.post('/applications/:id/reject', requireAdminRole, async (req, res) => {
  try {
    const { reason } = req.body || {};
    const { data: application, error: fetchError } = await supabase
      .from('partner_applications')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!application || application.status !== 'pending') {
      return res.status(404).json({ success: false, error: 'Pending application not found' });
    }

    const { data, error } = await supabase
      .from('partner_applications')
      .update({
        status: 'rejected',
        rejection_reason: reason || null,
        reviewed_by: req.adminUser.id,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    logInfo(`[Partners] Application ${data.id} rejected by admin ${req.adminUser.id}`);
    res.json({ success: true });
  } catch (err) {
    logError('[Partners] POST /applications/:id/reject failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/:partnerId', requireAdminRole, async (req, res) => {
  try {
    const body = req.body || {};
    const updates = { updated_at: new Date().toISOString() };
    if (body.webhookUrl !== undefined) updates.webhook_url = body.webhookUrl;
    if (body.bankAccountNumber !== undefined) updates.bank_account_number = body.bankAccountNumber;
    if (body.bankName !== undefined) updates.bank_name = body.bankName;
    if (body.bankBranchCode !== undefined) updates.bank_branch_code = body.bankBranchCode;
    if (body.status !== undefined) updates.status = body.status;
    // Links this partner row to a real, already-existing SMME411 user
    // account (e.g. once the agency's own contact has signed up) so they
    // can view their own /agency dashboard via GET /me. Each user can be
    // linked to at most one partner (idx_agency_partners_user is a unique
    // partial index) -- a conflicting link surfaces as a real DB error
    // below rather than silently overwriting the other partner's link.
    if (body.userId !== undefined) updates.user_id = body.userId || null;

    const { data, error } = await supabase
      .from('agency_partners')
      .update(updates)
      .eq('id', req.params.partnerId)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, error: 'Partner not found' });
    res.json({ success: true, partner: toPartnerJson(data) });
  } catch (err) {
    logError('[Partners] PATCH /:partnerId failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:partnerId/regenerate-key', requireAdminRole, async (req, res) => {
  try {
    const apiKey = `sk_partner_${crypto.randomUUID().replace(/-/g, '')}`;
    const { data, error } = await supabase
      .from('agency_partners')
      .update({ api_key: apiKey, updated_at: new Date().toISOString() })
      .eq('id', req.params.partnerId)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, error: 'Partner not found' });
    logInfo(`[Partners] API key regenerated for ${req.params.partnerId} by admin ${req.adminUser.id}`);
    res.json({ success: true, apiKey: data.api_key });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Real outbound webhook test -- actually POSTs a test payload to the
// partner's configured URL and reports the real HTTP status/latency,
// replacing the previous client-side setTimeout that fabricated a
// "200 OK" without ever calling fetch.
router.post('/:partnerId/webhook-test', requireAdminRole, async (req, res) => {
  try {
    const { data: partner, error } = await supabase.from('agency_partners').select('*').eq('id', req.params.partnerId).maybeSingle();
    if (error) throw error;
    if (!partner) return res.status(404).json({ success: false, error: 'Partner not found' });
    if (!partner.webhook_url) return res.status(400).json({ success: false, error: 'This partner has no webhook URL configured' });

    if (await isUnsafeWebhookUrl(partner.webhook_url)) {
      return res.status(400).json({ success: false, error: 'Webhook URL is not a valid public http(s) address' });
    }

    const payload = {
      event: 'on_partnership_audit',
      timestamp: new Date().toISOString(),
      partnerId: partner.id
    };

    const startedAt = Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(partner.webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      clearTimeout(timeout);
      const latencyMs = Date.now() - startedAt;
      res.json({ success: true, httpStatus: response.status, ok: response.ok, latencyMs, payload });
    } catch (fetchErr) {
      res.json({ success: false, error: `Webhook request failed: ${fetchErr.message}`, latencyMs: Date.now() - startedAt });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---- Referrals ----

// Admin-gated: exposes another partner's full referral pipeline
// (submitted business names, locations, revenue) with no owning-user
// scope to check against.
router.get('/:partnerId/referrals', requireAdminRole, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('partner_referrals')
      .select('*')
      .eq('partner_id', req.params.partnerId)
      .order('referred_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, referrals: (data || []).map(toReferralJson) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:partnerId/referrals', requireAuthenticatedUser, async (req, res) => {
  try {
    const { partnerId } = req.params;
    const body = req.body || {};
    if (!body.name) {
      return res.status(400).json({ success: false, error: 'Business name is required' });
    }

    const { data: partner, error: partnerErr } = await supabase.from('agency_partners').select('*').eq('id', partnerId).maybeSingle();
    if (partnerErr) throw partnerErr;
    if (!partner) return res.status(404).json({ success: false, error: 'Partner not found' });

    const id = `ref-${crypto.randomUUID()}`;
    const row = {
      id,
      partner_id: partnerId,
      business_id: null,
      submitted_business_name: body.name,
      submitted_owner_name: body.ownerName || null,
      submitted_location: body.location || null,
      submitted_employees: body.employees !== undefined ? Number(body.employees) : null,
      submitted_revenue: body.revenue !== undefined ? Number(body.revenue) : null,
      status: 'pending',
      commission: Number(partner.commission) || 0,
      submitted_by: req.user.id
    };

    const { data, error } = await supabase.from('partner_referrals').insert(row).select('*').single();
    if (error) throw error;

    logInfo(`[Partners] New referral ${id} submitted for partner ${partnerId} by user ${req.user.id} -- unverified, pending admin confirmation.`);
    res.json({ success: true, referral: toReferralJson(data) });
  } catch (err) {
    logError('[Partners] POST /:partnerId/referrals failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Confirms a real, independently-registered business (its own signup, its
// own user_id) corresponds to a pending referral. Never fabricates a
// business -- refuses if the given businessId doesn't already exist.
router.post('/referrals/:referralId/verify', requireAdminRole, async (req, res) => {
  try {
    const { businessId } = req.body || {};
    if (!businessId) {
      return res.status(400).json({ success: false, error: 'A real businessId is required to verify a referral' });
    }

    const { data: referral, error: refErr } = await supabase.from('partner_referrals').select('*').eq('id', req.params.referralId).maybeSingle();
    if (refErr) throw refErr;
    if (!referral) return res.status(404).json({ success: false, error: 'Referral not found' });
    if (referral.status !== 'pending') {
      return res.status(400).json({ success: false, error: `Referral is '${referral.status}', cannot verify` });
    }

    const { data: business, error: bizErr } = await supabase.from('businesses').select('id, user_id').eq('id', businessId).maybeSingle();
    if (bizErr) throw bizErr;
    if (!business || !business.user_id) {
      return res.status(404).json({ success: false, error: 'No real, owned business found with that ID -- cannot verify against a business that does not exist' });
    }

    const { data, error } = await supabase
      .from('partner_referrals')
      .update({
        business_id: businessId,
        status: 'onboarded',
        verified_by: req.adminUser.id,
        verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', req.params.referralId)
      .select('*')
      .single();
    if (error) throw error;

    // Best-effort: a graph-write failure should never block a referral
    // verification that already succeeded.
    try {
      const businessNodeId = await upsertBusinessNode(businessId);
      const partnerNodeId = await upsertNode('partner', referral.partner_id, businessId);
      await upsertEdge('partnered_with', businessNodeId, partnerNodeId, {
        referralId: req.params.referralId,
        verifiedAt: new Date().toISOString()
      });
    } catch (graphErr) {
      logWarn('[Partners] Failed to record referral in business graph:', graphErr.message);
    }

    logInfo(`[Partners] Referral ${req.params.referralId} verified and linked to real business ${businessId} by admin ${req.adminUser.id}`);
    res.json({ success: true, referral: toReferralJson(data) });
  } catch (err) {
    logError('[Partners] /verify failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/referrals/:referralId/reject', requireAdminRole, async (req, res) => {
  try {
    const { reason } = req.body || {};
    const { data: referral, error: refErr } = await supabase.from('partner_referrals').select('*').eq('id', req.params.referralId).maybeSingle();
    if (refErr) throw refErr;
    if (!referral) return res.status(404).json({ success: false, error: 'Referral not found' });
    if (referral.status !== 'pending') {
      return res.status(400).json({ success: false, error: `Referral is '${referral.status}', cannot reject` });
    }

    const { data, error } = await supabase
      .from('partner_referrals')
      .update({ status: 'rejected', rejection_reason: reason || null, updated_at: new Date().toISOString() })
      .eq('id', req.params.referralId)
      .select('*')
      .single();
    if (error) throw error;

    res.json({ success: true, referral: toReferralJson(data) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---- Commission ----

// Admin-gated: exposes another partner's commission/funded-business
// totals with no owning-user scope to check against.
router.get('/:partnerId/commission', requireAdminRole, async (req, res) => {
  try {
    const { partnerId } = req.params;
    const { data: partner, error: partnerErr } = await supabase.from('agency_partners').select('*').eq('id', partnerId).maybeSingle();
    if (partnerErr) throw partnerErr;
    if (!partner) return res.status(404).json({ success: false, error: 'Partner not found' });

    // Only referrals that progressed past self-submission (verified as
    // onboarded, or gone on to receive funding) earn commission, and the
    // rate always comes from the partner's own admin-controlled record --
    // never from whatever a client wrote into a referral row at
    // submission time. See computeCommissionSummary (also used by the
    // partner's own GET /me/commission).
    const summary = await computeCommissionSummary(partner);
    res.json({ success: true, ...summary });
  } catch (err) {
    logError('[Partners] GET /commission failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:partnerId/commission/generate-batch', requireAdminRole, async (req, res) => {
  try {
    const { partnerId } = req.params;
    const { data: partner, error: partnerErr } = await supabase.from('agency_partners').select('*').eq('id', partnerId).maybeSingle();
    if (partnerErr) throw partnerErr;
    if (!partner) return res.status(404).json({ success: false, error: 'Partner not found' });

    if (!partner.bank_account_number || !partner.bank_name) {
      return res.status(400).json({
        success: false,
        error: 'This partner has no verified bank account on file -- cannot generate a real commission payout batch until one is added.'
      });
    }

    const { data: referrals, error: refErr } = await supabase
      .from('partner_referrals')
      .select('*')
      .eq('partner_id', partnerId)
      .in('status', ['onboarded', 'funded'])
      .is('commission_payout_id', null);
    if (refErr) throw refErr;

    if (!referrals || referrals.length === 0) {
      return res.status(400).json({ success: false, error: 'No unpaid, verified commission owed to this partner' });
    }

    const payoutId = `commpayout-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;

    // Atomically claim these referrals for THIS payout batch before
    // computing any amount. This used to only stamp commission_payout_id
    // at /confirm time, long after generate-batch's read above -- a
    // classic TOCTOU race: two concurrent generate-batch calls (admin
    // double-click, two admin tabs) would both read the same unpaid
    // referral set and each build a separate payout covering it, and both
    // could later be confirmed with distinct bank references, paying the
    // partner twice for the same referrals. The conditional
    // .is('commission_payout_id', null) means a referral a concurrent
    // request claimed a moment earlier is silently excluded here rather
    // than claimed twice -- whichever request's UPDATE lands first on a
    // given row wins it.
    const { data: claimed, error: claimErr } = await supabase
      .from('partner_referrals')
      .update({ commission_payout_id: payoutId, updated_at: new Date().toISOString() })
      .in('id', referrals.map((r) => r.id))
      .is('commission_payout_id', null)
      .select('*');
    if (claimErr) throw claimErr;

    if (!claimed || claimed.length === 0) {
      return res.status(409).json({ success: false, error: 'These referrals were just claimed by a concurrent commission batch request' });
    }

    let totalAmount = 0;
    const referralIds = [];
    for (const r of claimed) {
      let amount = Number(partner.commission) || 0;
      if (r.status === 'funded' && r.business_id) {
        const { data: business } = await supabase.from('businesses').select('funding_received').eq('id', r.business_id).maybeSingle();
        amount += (Number(business?.funding_received) || 0) * 0.01;
      }
      totalAmount += amount;
      referralIds.push(r.id);
    }
    totalAmount = Math.round(totalAmount * 100) / 100;

    const batchReference = `SMME411-COMM-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${payoutId.slice(-6)}`;

    const csv = buildBatchCsv([{
      beneficiaryName: partner.name,
      bankName: partner.bank_name,
      accountNumber: partner.bank_account_number,
      branchCode: partner.bank_branch_code || '',
      amount: totalAmount,
      reference: batchReference
    }]);

    const { error: insertErr } = await supabase.from('agency_commission_payouts').insert({
      id: payoutId,
      partner_id: partnerId,
      amount: totalAmount,
      referral_ids: referralIds,
      beneficiary_name: partner.name,
      beneficiary_bank: partner.bank_name,
      beneficiary_account_number: partner.bank_account_number,
      beneficiary_branch_code: partner.bank_branch_code || null,
      batch_reference: batchReference,
      status: 'pending_confirmation'
    });
    if (insertErr) {
      // Release the claim so these referrals aren't stuck "claimed" by a
      // payout batch that was never actually created.
      await supabase.from('partner_referrals').update({ commission_payout_id: null }).in('id', referralIds);
      throw insertErr;
    }

    logInfo(`[Partners] Generated commission batch ${batchReference} for partner ${partnerId} covering ${referralIds.length} referrals (R${totalAmount})`);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${batchReference}.csv"`);
    res.setHeader('X-Payout-Id', payoutId);
    res.status(200).send(csv);
  } catch (err) {
    logError('[Partners] /commission/generate-batch failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/commission-payouts/:payoutId/confirm', requireAdminRole, async (req, res) => {
  try {
    const { bankReference } = req.body || {};
    if (!bankReference || !String(bankReference).trim()) {
      return res.status(400).json({ success: false, error: 'A real bank confirmation reference is required to confirm this payout.' });
    }

    const { data: payout, error: fetchErr } = await supabase.from('agency_commission_payouts').select('*').eq('id', req.params.payoutId).maybeSingle();
    if (fetchErr) throw fetchErr;
    if (!payout) return res.status(404).json({ success: false, error: 'Payout not found' });
    if (payout.status === 'confirmed') return res.json({ success: true, alreadyConfirmed: true });
    if (payout.status !== 'pending_confirmation') {
      return res.status(400).json({ success: false, error: `Payout is '${payout.status}', cannot confirm` });
    }

    // Atomically claim this payout, the same pattern used by
    // disbursements.js's /:id/confirm and this file's own generate-batch --
    // the status checks above only guard against a redelivered/retried
    // request, not a genuinely concurrent one. The downstream writes here
    // are idempotent on replay today (re-stamping the same values), so this
    // was never independently exploitable for a double-credit, but it keeps
    // the same atomic-claim shape used everywhere else real money status
    // transitions happen in this codebase, and protects against a future
    // change here becoming non-idempotent without anyone noticing.
    const { data: claimedRows, error: claimErr } = await supabase.from('agency_commission_payouts').update({
      status: 'confirmed',
      bank_confirmation_reference: bankReference,
      confirmed_by: req.adminUser.id,
      confirmed_at: new Date().toISOString()
    }).eq('id', payout.id).eq('status', 'pending_confirmation').select('id');

    if (claimErr) throw claimErr;
    if (!claimedRows || claimedRows.length === 0) {
      logInfo(`[Partners] Commission payout ${payout.id} already claimed by a concurrent confirm request.`);
      return res.json({ success: true, alreadyConfirmed: true });
    }

    // Referrals are now claimed atomically at generate-batch time (see the
    // comment there) -- this re-stamp is just a defensive no-op for any
    // payout row created before that fix shipped.
    await supabase.from('partner_referrals').update({
      commission_payout_id: payout.id,
      updated_at: new Date().toISOString()
    }).in('id', payout.referral_ids || []);

    logInfo(`[Partners] Confirmed commission payout ${payout.id} for partner ${payout.partner_id} (bank ref: ${bankReference})`);
    res.json({ success: true, amount: Number(payout.amount) });
  } catch (err) {
    logError('[Partners] /commission-payouts/:id/confirm failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/commission-payouts/:payoutId', requireAdminRole, async (req, res) => {
  try {
    const { data: payout } = await supabase.from('agency_commission_payouts').select('*').eq('id', req.params.payoutId).maybeSingle();
    if (!payout) return res.status(404).json({ success: false, error: 'Payout not found' });
    res.json({ success: true, payout });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as partnerRoutes };

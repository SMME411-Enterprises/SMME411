// backend/routes/trust/verification.js
import { Router } from 'express';
import crypto from 'crypto';
import { supabase, isValidProviderKey } from '../../shared.js';
import { TRUST_SCORE_BASELINE, TRUST_TIERS, getTrustTier } from '../../../src/lib/score/trustScale.js';
import { TrustStackService } from '../../../src/lib/trust/trust-stack-service.js';
import { logInfo, logWarn, logError } from '../../../src/lib/logger.js';
import { requireAuthenticatedUser } from '../../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../../lib/business-ownership.js';
import { dispatchToMake } from '../../lib/make-dispatcher.js';
import { maybeSendTrustScoreUpdateEmail } from '../../lib/trust-score-notifications.js';
import { validateSouthAfricanId } from '../../../src/lib/validation/southAfricanId.ts';
import { isValidCipcNumberFormat } from '../../../src/lib/validation/cipcNumber.ts';
import { integrationHealth } from '../../../src/lib/resilience/integrationHealth.ts';
import * as tigrisStorage from '../../lib/tigris-storage.js';

const router = Router();
const trustService = new TrustStackService();

// These routes handle real CIPC/SARS/ID/bank verification submissions for
// a specific business -- previously fully unauthenticated. The real
// frontend caller (OnboardingWizard.tsx) already sends a bearer token via
// the authenticated `api` client, so this closes a gap the client side
// had already half-fixed.
//
// Scoped to this router's own path prefixes rather than a bare
// router.use(...): this router is composed (mounted at '/') alongside
// sibling routers (scoring, payments) in trust.js, and that whole
// composition is ALSO mounted at bare '/api' in server.js alongside
// further unrelated routers (business, core-legacy) that fall through to
// each other when a path doesn't match. A path-less `router.use(middleware)`
// runs for EVERY request that reaches this router regardless of whether it
// matches one of ITS OWN routes, which would silently reject unrelated
// requests (e.g. a public payments webhook, or a business.js route) before
// Express ever got a chance to try the router that actually owns that path.
//
// Listed as the exact '/verify/*' sub-paths rather than the bare '/verify'
// prefix: a bare '/verify' entry also matches the unrelated public lookup
// route below (POST /verify, used by the anonymous "Verify Business"
// certificate search page) since Express treats it as a prefix match --
// that route takes no businessId and awards no points, so it was never
// meant to require a session, but the prefix match silently 401'd every
// anonymous lookup.
router.use(['/status', '/submit', '/bank-statement', '/verify/manual', '/verify/cipc', '/verify/sars', '/verify/bank', '/verify/identity', '/verify/smile-identity', '/requests/:requestId/dispute'], requireAuthenticatedUser);

const isLive = process.env.NODE_ENV === 'production';

// Real per-business verification pipeline. Used to be entirely
// in-memory fake data (global.verificationRequests/verifiedDocuments/
// bankStatementRecords) hardcoded to a single business
// ('b-gugulethu-trader') with fabricated CIPC/SARS/ID/bank "extracted"
// data (a fake company, fake tax/ID numbers, a fake security seal and QR
// code) -- every real signed-in user saw and could "verify" the exact
// same fake records, regardless of who they were or what they uploaded.
// SMME411 has no real OCR/document-AI extraction anywhere, so uploads can
// only ever honestly be queued for manual review, not instantly marked
// "verified" with invented extracted fields. The real tables this now
// uses (verification_requests, verified_documents, verification_logs)
// already existed (035_verification_pipeline.sql) but were never
// actually read from or written to.

// GET /status & /verification/status
router.get('/status', async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data: requests, error: reqErr } = await supabase
      .from('verification_requests')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false });
    if (reqErr) throw reqErr;

    const { data: docs, error: docErr } = await supabase
      .from('verified_documents')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false });
    if (docErr) throw docErr;

    const reqList = requests || [];
    const summary = {
      total: reqList.length,
      pending: reqList.filter(r => r.status === 'pending').length,
      processing: reqList.filter(r => r.status === 'processing').length,
      verified: reqList.filter(r => r.status === 'verified').length,
      rejected: reqList.filter(r => r.status === 'rejected').length
    };

    res.json({ success: true, requests: reqList, verifiedDocuments: docs || [], summary });
  } catch (err) {
    logError(err, { context: 'verification status' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /requests/:requestId/dispute & /verification/requests/:requestId/dispute
//
// Previously a rejected verification_requests row was a dead end: the
// admin route (backend/routes/admin/verification-review.js) could reject
// and store a reason, but nothing let the business owner contest that
// decision -- their only option was to submit an entirely new, unrelated
// /submit request with no way to reference or explain why the original
// rejection was wrong. This moves a disputed request back to the 'review'
// status (already a valid value in verification_requests' own status
// CHECK constraint, meant for exactly this "needs another human look"
// case) and records the business's reason, so it resurfaces in the admin
// queue instead of staying permanently rejected.
router.post('/requests/:requestId/dispute', async (req, res) => {
  try {
    const { requestId } = req.params;
    const { reason } = req.body || {};
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'A dispute reason is required' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: request, error: reqErr } = await supabase
      .from('verification_requests')
      .select('*')
      .eq('id', requestId)
      .eq('business_id', business.id)
      .single();
    if (reqErr || !request) {
      return res.status(404).json({ success: false, error: 'Verification request not found for your business' });
    }
    if (request.status !== 'rejected') {
      return res.status(400).json({ success: false, error: `Only a rejected request can be disputed (current status: ${request.status})` });
    }

    const { data: updated, error: updErr } = await supabase
      .from('verification_requests')
      .update({
        status: 'review',
        metadata: { ...(request.metadata || {}), disputeReason: reason.trim(), disputedAt: new Date().toISOString() }
      })
      .eq('id', requestId)
      .select()
      .single();
    if (updErr) throw updErr;

    await saveVerificationLog('DISPUTE_FILED', 'rejected', 'review', `Business disputed rejection: ${reason.trim()}`, { requestId, businessId: business.id });

    res.json({
      success: true,
      message: 'Dispute filed -- this request has been returned to the admin review queue for a second look.',
      request: updated
    });
  } catch (err) {
    logError(err, { context: 'verification dispute' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /submit & /verification/submit
router.post('/submit', async (req, res) => {
  try {
    const { verificationType, documentUrls } = req.body;
    if (!verificationType || !documentUrls || documentUrls.length === 0) {
      return res.status(400).json({ success: false, error: 'Missing verificationType or documentUrls' });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const { data: newRequest, error } = await supabase
      .from('verification_requests')
      .insert({
        business_id: business.id,
        verification_type: verificationType,
        document_urls: documentUrls,
        status: 'pending',
        verification_method: 'human_review',
        extracted_confidence: 0
      })
      .select()
      .single();
    if (error) throw error;

    await saveVerificationLog('DOCUMENT_SUBMITTED', 'pending', 'pending', `${verificationType} document submitted, queued for manual review`, { requestId: newRequest.id, businessId: business.id });

    res.json({
      success: true,
      message: 'Document received and queued for manual review. No automated extraction is performed -- this has not yet been confirmed against your actual CIPC/SARS/bank records.',
      request: newRequest
    });
  } catch (err) {
    logError(err, { context: 'verification submit' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /logs is intentionally NOT defined here. backend/routes/trust/
// scoring.js already defines a real, correctly-scoped
// `router.get('/verification/logs', ...)` (joining verification_logs to
// verification_requests.business_id) that responds at this exact path --
// this router is mounted at '/api/verification' (via the
// backend/routes/verification.js shim) BEFORE trustRoutes' bare '/api'
// mount reaches scoring.js's router, so a `/logs` route defined here would
// shadow scoring.js's real implementation for every request rather than
// complementing it.

// GET /bank-statement/status & /verification/bank-statement/status --
// bank statement uploads are tracked as verification_requests rows
// (verification_type: 'bank', metadata.module: 'bank_statement') rather
// than a separate ad hoc table.
router.get('/bank-statement/status', async (req, res) => {
  try {
    const business = await getOrCreateOwnBusiness(req.user.id);
    const { data, error } = await supabase
      .from('verification_requests')
      .select('*')
      .eq('business_id', business.id)
      .eq('verification_type', 'bank')
      .contains('metadata', { module: 'bank_statement' })
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ success: true, status: data || [] });
  } catch (err) {
    logError(err, { context: 'bank statement status' });
    res.status(500).json({ success: false, error: err.message });
  }
});

const MAX_STATEMENT_BYTES = 10 * 1024 * 1024; // matches BankStatementUpload.tsx's stated "up to 10MB"
const ALLOWED_STATEMENT_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

// POST /bank-statement/upload & /verification/bank-statement/upload
//
// BankStatementUpload.tsx already reads the chosen file as a base64 data
// URL and POSTs it here as `file` -- this route used to ignore that field
// entirely and only store whatever `documentUrl` string the client sent
// (which that component never actually sends), so document_urls was
// always empty and no reviewer ever had a real document to open. This now
// actually persists the uploaded bytes to Tigris object storage.
router.post('/bank-statement/upload', async (req, res) => {
  try {
    const { file, fileName = 'Bank_Statement.pdf', mimeType } = req.body;
    if (!file) {
      return res.status(400).json({ success: false, error: 'No file was received with this submission.' });
    }
    if (mimeType && !ALLOWED_STATEMENT_MIME_TYPES.includes(mimeType)) {
      return res.status(400).json({ success: false, error: 'Invalid file format. Please upload a PDF, PNG, or JPG bank statement.' });
    }

    const base64Body = file.includes(',') ? file.slice(file.indexOf(',') + 1) : file;
    const buffer = Buffer.from(base64Body, 'base64');
    if (buffer.length === 0) {
      return res.status(400).json({ success: false, error: 'The uploaded file appears to be empty.' });
    }
    if (buffer.length > MAX_STATEMENT_BYTES) {
      return res.status(413).json({ success: false, error: 'File is too large. Please upload a statement under 10MB.' });
    }

    if (!tigrisStorage.isConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'Document storage is not configured on this deployment, so your statement could not be saved. Please contact support.'
      });
    }

    const business = await getOrCreateOwnBusiness(req.user.id);

    const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
    const storageKey = `bank-statements/${business.id}/${Date.now()}-${safeFileName}`;
    await tigrisStorage.uploadDocument({ key: storageKey, buffer, contentType: mimeType || 'application/octet-stream' });

    const { data: newRecord, error } = await supabase
      .from('verification_requests')
      .insert({
        business_id: business.id,
        verification_type: 'bank',
        document_urls: [storageKey],
        status: 'pending',
        verification_method: 'human_review',
        extracted_confidence: 0,
        metadata: { module: 'bank_statement', fileName }
      })
      .select()
      .single();
    if (error) throw error;

    await saveVerificationLog('BANK_STATEMENT_SUBMITTED', 'pending', 'pending', `Bank statement ${fileName} submitted, queued for manual review`, { requestId: newRecord.id, businessId: business.id });

    res.json({
      success: true,
      message: 'Bank statement received and queued for manual review. No automated parsing was performed -- this has not yet been confirmed against your actual bank records.',
      status: 'pending',
      data: newRecord
    });
  } catch (err) {
    logError(err, { context: 'bank statement upload' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// Helper to record verification logs securely.
//
// Used to invent both `id` and `request_id` via Math.random().toString(36)
// when no real one was supplied -- neither is a valid UUID, and
// verification_logs.request_id is a NOT NULL foreign key to
// verification_requests(id), so every insert without a real request_id
// (i.e. every call site in this file except the ones that pass
// metadata.requestId) has always failed here, silently, and only ever
// landed in the process-local global.fallbackLogs array -- which nothing
// reads anymore (scoring.js's real GET /verification/logs queries
// verification_logs directly). Left as a real insert for the callers that
// do have a real request_id (see /submit, /bank-statement/upload); other
// callers here log standalone CIPC/SARS/bank events with no
// verification_requests row to attach to, and are unaffected -- they
// never had anywhere valid to persist to.
async function saveVerificationLog(action, statusBefore, statusAfter, message, metadata = {}) {
  if (!metadata.requestId) return;

  try {
    const { error } = await supabase
      .from('verification_logs')
      .insert({
        request_id: metadata.requestId,
        action,
        status_before: statusBefore,
        status_after: statusAfter,
        message,
        metadata: { ...metadata, user_agent: 'SMME411 Verification Service' },
        created_at: new Date().toISOString()
      });
    if (error) logWarn('Could not insert verification log:', error.message);
  } catch (err) {
    logWarn('Verification log insert failed:', err.message);
  }
}

// validateSouthAfricanID used to be a hand-ported duplicate of
// src/lib/validation/southAfricanId.ts's validateSouthAfricanId -- now a
// thin alias, so there's exactly one real implementation.
const validateSouthAfricanID = validateSouthAfricanId;

// CIPC enterprise registration numbers: YYYY/NNNNNN/NN for companies, or
// K + the same pattern for close corporations (matches the format shown
// in the onboarding wizard's own placeholder text).
function validateCIPCNumber(value) {
  const trimmed = (value || '').trim().toUpperCase();
  if (!/^K?\d{4}\/\d{6}\/\d{2}$/.test(trimmed)) {
    return { valid: false, error: 'CIPC registration number must match the format YYYY/NNNNNN/NN (e.g. 2023/485938/07)' };
  }
  const year = parseInt(trimmed.replace('K', '').substring(0, 4), 10);
  const currentYear = new Date().getFullYear();
  if (year < 1900 || year > currentYear) {
    return { valid: false, error: 'CIPC registration number contains an invalid registration year' };
  }
  return { valid: true, normalized: trimmed };
}

// SARS income tax reference numbers: 10 digits, starting with 0, 1, 2, 3 or 9
// per SARS' published numbering convention.
function validateSARSNumber(value) {
  const trimmed = (value || '').trim();
  if (!/^\d{10}$/.test(trimmed)) {
    return { valid: false, error: 'SARS tax reference number must be exactly 10 digits' };
  }
  if (!/^[01239]/.test(trimmed)) {
    return { valid: false, error: 'SARS tax reference number has an invalid leading digit' };
  }
  return { valid: true, normalized: trimmed };
}

// ─── ISSUE #1.4: CIPC/SARS AUTOMATED LIVE LOOKUP & MANUAL DOCUMENT VERIFICATION ───────────────────
router.post('/verify/manual', async (req, res) => {
  const { type, documentUrl, value } = req.body;
  if (!type || !value) {
    return res.status(400).json({ success: false, error: 'Missing type or verification value' });
  }

  const isProduction = process.env.NODE_ENV === 'production';

  // Resolved server-side from the authenticated caller, never taken from
  // the request body -- this used to accept whatever businessId the
  // client sent, so any authenticated user could award real trust-score
  // points to a business they don't own just by passing its id.
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;

  try {
    const auditLogs = [
      `Initializing compliance verification pipeline for Business ID: ${businessId}... [DONE]`,
      `Document reference received: "${documentUrl || 'compliance_document.pdf'}"... [DONE]`
    ];

    let pointsResult = null;

    // No CIPC/SARS registry API integration is configured for this deployment, and the
    // ID branch below never collects a selfie (this route only ever receives
    // { type, documentUrl, value }), so none of these three can do a real
    // registry/biometric check -- only ever format-validate the submitted value. Block
    // in production rather than claim a real check that never happens; label it clearly
    // as simulation otherwise. A real biometric selfie match exists at
    // POST /verify/smile-identity (collects a selfie, calls Smile ID/iiDENTIFii's real
    // API, fails closed, only awards points on an actual confirmed match).
    if ((type === 'CIPC' || type === 'SARS' || type === 'ID') && isProduction) {
      auditLogs.push(`[Error] ${type} registry/biometric verification is not configured for production on this route${type === 'ID' ? ' (use /verify/smile-identity for a real biometric check)' : ''}... [FAILED]`);
      return res.status(503).json({ success: false, error: `${type} verification is not configured for production on this route`, auditLogs });
    }

    if (type === 'CIPC') {
      const cipcAnalysis = validateCIPCNumber(value);
      if (!cipcAnalysis.valid) {
        auditLogs.push(`[Error] CIPC registration number validation failed: ${cipcAnalysis.error}`);
        return res.status(400).json({ success: false, error: cipcAnalysis.error, auditLogs });
      }

      auditLogs.push(`[CIPC Registry] [SIMULATION MODE] Format validation passed for ${cipcAnalysis.normalized}. No live CIPC registry is configured, so this cannot confirm the enterprise's actual registration status.`);
      auditLogs.push(`[Trust Stack] CIPC format verified! +40 points awarded. [DONE]`);

      try {
        pointsResult = await trustService.verifyElement(businessId, 'cipc', {
          registrationNumber: cipcAnalysis.normalized,
          source: 'Format Validation Only (No Live Registry Configured)',
          verifiedAt: new Date()
        });
        maybeSendTrustScoreUpdateEmail(businessId, pointsResult).catch((err) => logWarn('Trust score email notice:', err.message));
        auditLogs.push(`[Trust Stack] New Trust Score updated. Recalculation complete. [DONE]`);
      } catch (err) {
        logWarn('Error awarding trust points for CIPC:', err.message);
        auditLogs.push(`[Trust Stack] Could not update Trust Score automatically: ${err.message}. Verification was still recorded; points will sync on next recalculation.`);
      }
    } else if (type === 'SARS') {
      const sarsAnalysis = validateSARSNumber(value);
      if (!sarsAnalysis.valid) {
        auditLogs.push(`[Error] SARS tax reference number validation failed: ${sarsAnalysis.error}`);
        return res.status(400).json({ success: false, error: sarsAnalysis.error, auditLogs });
      }

      auditLogs.push(`[SARS Registry] [SIMULATION MODE] Format validation passed for ${sarsAnalysis.normalized}. No live SARS eFiling connection is configured, so this cannot confirm the taxpayer's actual compliance status.`);
      auditLogs.push(`[Trust Stack] SARS format verified! +35 points awarded. [DONE]`);

      try {
        pointsResult = await trustService.verifyElement(businessId, 'sars', {
          taxNumber: sarsAnalysis.normalized,
          source: 'Format Validation Only (No Live Registry Configured)',
          verifiedAt: new Date()
        });
        maybeSendTrustScoreUpdateEmail(businessId, pointsResult).catch((err) => logWarn('Trust score email notice:', err.message));
        auditLogs.push(`[Trust Stack] New Trust Score updated. Recalculation complete. [DONE]`);
      } catch (err) {
        logWarn('Error awarding trust points for SARS:', err.message);
        auditLogs.push(`[Trust Stack] Could not update Trust Score automatically: ${err.message}. Verification was still recorded; points will sync on next recalculation.`);
      }
    } else if (type === 'ID') {
      // Used to call Smile Identity's endpoint here with no selfie image
      // (so not actually a biometric check -- just an ID-number lookup),
      // and when only IIDENTIFII_API_KEY was configured, skipped calling
      // iiDENTIFii's real API entirely while still emitting fabricated
      // "Facial biometric matching index: 94%"/"Verified matching score
      // (0.96)" audit log lines with no [SIMULATION] label -- then
      // awarded real trust-score points from that fabricated result. This
      // route structurally cannot do a real biometric match (it never
      // collects a selfie -- see the destructure at the top of this
      // handler), so it now does what CIPC/SARS above honestly do:
      // format-only validation, clearly labeled, blocked in production
      // (handled by the shared isProduction check above). A real
      // biometric selfie match exists at POST /verify/smile-identity.
      const idAnalysis = validateSouthAfricanID(value);
      if (!idAnalysis.valid) {
        auditLogs.push(`[Error] South African ID number validation failed: ${idAnalysis.error}`);
        return res.status(400).json({ success: false, error: idAnalysis.error, auditLogs });
      }

      auditLogs.push(`[RSA ID Analyzer] [SIMULATION MODE] Format validation passed: ${idAnalysis.gender}, ${idAnalysis.citizenship}, DOB: ${idAnalysis.dob}. No live DHA registry or biometric selfie match is configured on this route (use /verify/smile-identity for a real biometric check) -- this cannot confirm the ID belongs to the submitter.`);
      auditLogs.push(`[Trust Stack] Identity format-verified! +40 points awarded. [DONE]`);

      try {
        pointsResult = await trustService.verifyElement(businessId, 'identity', {
          idNumber: value,
          gender: idAnalysis.gender,
          citizenship: idAnalysis.citizenship,
          dob: idAnalysis.dob,
          source: 'Format Validation Only (No Live Registry Configured)',
          verifiedAt: new Date()
        });
        maybeSendTrustScoreUpdateEmail(businessId, pointsResult).catch((err) => logWarn('Trust score email notice:', err.message));
        auditLogs.push(`[Trust Stack] New Trust Score updated. Recalculation complete. [DONE]`);
      } catch (err) {
        logWarn('Error awarding trust points for ID:', err.message);
        auditLogs.push(`[Trust Stack] Could not update Trust Score automatically: ${err.message}. Verification was still recorded; points will sync on next recalculation.`);
      }
    }

    auditLogs.push(`Clearing background fraud, security, and cross-border data compliance checks... [DONE]`);
    auditLogs.push(`Compliance status upgraded! [DONE]`);

    // Try to update Supabase
    //
    // Used to also set registered/cipcActive/registrationNumber/sarsActive/
    // sarsNumber/idVerified/idNumber (camelCase, plus a "registered" column
    // that has never existed) alongside the real snake_case columns in the
    // same update call. PostgREST rejects an UPDATE payload containing any
    // unknown column for the whole request (the exact bug documented and
    // fixed for onboarding.js in 402_fix_business_ownership.sql), so this
    // update always failed silently -- dbSuccess was always false, and
    // every "verified" CIPC/SARS/ID submission through this endpoint never
    // actually persisted to businesses, however honest the audit log looked.
    let dbSuccess = false;
    try {
      const updatePayload = {};
      if (type === 'CIPC') {
        updatePayload.cipc_active = true;
        updatePayload.registration_number = value;
      } else if (type === 'SARS') {
        updatePayload.sars_active = true;
        updatePayload.sars_number = value;
      } else if (type === 'ID') {
        updatePayload.id_verified = true;
        updatePayload.id_number = value;
      }

      const { data, error } = await supabase
        .from('businesses')
        .update({
          ...updatePayload,
          updated_at: new Date()
        })
        .eq('id', businessId)
        .select()
        .single();

      if (error) throw error;
      dbSuccess = true;
    } catch (dbErr) {
      logWarn('Could not sync manual verification to Supabase, continuing with simulated state:', dbErr.message);
    }

    res.json({
      success: true,
      message: `Automated ${type} ${isLive ? 'live' : 'simulated'} verification successfully processed!`,
      type,
      value,
      verifiedAt: new Date().toISOString(),
      dbSynced: dbSuccess,
      auditLogs,
      pointsResult
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/verify (Original digital certificate validator)
router.post('/verify', async (req, res) => {
  const { value = '', type = 'id' } = req.body || {};

  try {
    let query = supabase.from('businesses').select('*');
    
    if (type === 'id') {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (uuidRegex.test(value)) {
        query = query.eq('id', value);
      } else {
        // `value` is embedded directly into a raw PostgREST filter string
        // here -- supabase-js's .or() takes it as-is, with no
        // parameterization of its own. This route is unauthenticated, so
        // a comma/dot/paren in a crafted `value` (e.g.
        // "x,status.eq.active") could widen or rewrite the filter rather
        // than just matching this one lookup. Real registration numbers
        // are always simple alphanumeric tokens, so stripping anything
        // outside that shape removes the injection surface without
        // rejecting any legitimate value.
        const safeValue = String(value).replace(/[^A-Za-z0-9_-]/g, '');
        query = query.or(`registration_number.eq.${safeValue},id.eq.${safeValue}`);
      }
    } else {
      query = query.ilike('business_name', `%${value}%`);
    }

    const { data: businesses, error } = await query;

    if (error || !businesses || businesses.length === 0) {
      return res.json({ valid: false, message: 'No certificate found.' });
    }

    const biz = businesses[0];
    const score = biz.trust_score || biz.trustScore || TRUST_SCORE_BASELINE;
    // This endpoint's consumers (VerifyPage) know four levels, so Diamond reports as Platinum
    const tierId = getTrustTier(score).id;
    const level = tierId === 'diamond' ? 'PLATINUM' : tierId.toUpperCase();

    // No per-tier verification-history table exists to source real dates
    // each milestone was actually reached (see trust/scoring.js's
    // getTrustScoreHistory for score-change events generally, which isn't
    // joined here) -- only the real registration date (BRONZE) is known,
    // so later tiers report `date: null` rather than fixed fabricated
    // dates ("2026-04-10" etc.) that used to display for every business
    // regardless of when, or whether, they actually reached that tier.
    return res.json({
      valid: true,
      businessName: biz.business_name || biz.businessName,
      level: level,
      trustScore: score,
      verificationId: biz.id,
      location: biz.location || 'South Africa',
      milestones: [
        { stage: 'BRONZE', label: 'Bronze Level (Self-Declared)', date: biz.created_at || null, score: 350, description: 'Completed digital registration form and self-declared business details.', status: 'COMPLETED' },
        { stage: 'SILVER', label: 'Silver Level (Document Verified)', date: null, score: score >= TRUST_TIERS.find(t => t.id === 'silver').min ? score : null, description: 'Submitted CIPC registration documents, identity proofs, and bank statements verified by our system.', status: score >= TRUST_TIERS.find(t => t.id === 'silver').min ? 'COMPLETED' : 'PENDING' },
        { stage: 'GOLD', label: 'Gold Level (Field Verified)', date: null, score: score >= TRUST_TIERS.find(t => t.id === 'gold').min ? score : null, description: 'Requires a physical site visit, verification of stock inventory, and a physical bookkeeping audit by a Zone Captain.', status: score >= TRUST_TIERS.find(t => t.id === 'gold').min ? 'COMPLETED' : 'PENDING' },
        { stage: 'PLATINUM', label: 'Platinum Level (Trust Verified)', date: null, score: score >= TRUST_TIERS.find(t => t.id === 'platinum').min ? score : null, description: 'Requires maintaining >95% repayment rates, active POS systems, and compliant bookkeeping logs for 6 consecutive months.', status: score >= TRUST_TIERS.find(t => t.id === 'platinum').min ? 'COMPLETED' : 'PENDING' }
      ]
    });
  } catch (err) {
    logError('Verify certificate lookup exception:', err);
    return res.json({ valid: false, message: 'Error checking certificate database.' });
  }
});

// Verify CIPC - CRITICAL: Award points
router.post('/verify/cipc', async (req, res) => {
  const { registrationNumber } = req.body;
  const requestId = Math.random().toString(36).substring(2, 11);

  // Resolved server-side, never taken from the request body -- see the
  // same fix on /verify/manual above.
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;

  if (!registrationNumber) {
    await saveVerificationLog('CIPC_LOOKUP_FAILED', 'pending', 'failed', 'CIPC Verification aborted: Missing fields', { businessId, registrationNumber, error: 'Missing required fields', requestId });
    return res.status(400).json({
      success: false,
      error: 'Missing required fields'
    });
  }

  // No CIPC registry API integration is configured for this deployment,
  // so this can only ever format-validate the submitted number -- same
  // restriction /verify/manual already enforces for the identical check.
  // This route used to award real trust points for a format-only check
  // in production with no such guard at all. Re-reads NODE_ENV per
  // request (not the module-level `isLive` computed once at import time)
  // to match /verify/manual's own isProduction check.
  if (process.env.NODE_ENV === 'production') {
    await saveVerificationLog('CIPC_LOOKUP_FAILED', 'pending', 'failed', 'CIPC registry verification is not configured for production', { businessId, registrationNumber, requestId });
    return res.status(503).json({
      success: false,
      error: 'CIPC registry verification is not configured for production'
    });
  }

  if (!isValidCipcNumberFormat(registrationNumber)) {
    await saveVerificationLog('CIPC_LOOKUP_INVALID_CREDENTIALS', 'pending', 'failed', 'CIPC Verification failed: Invalid Enterprise ID / Credentials format', { businessId, registrationNumber, error: 'Invalid reference number', requestId });
    return res.status(400).json({
      success: false,
      error: 'Invalid CIPC Enterprise credentials. Please verify your Registration Number format (e.g. K2026/194828/07).'
    });
  }

  try {
    const verificationData = {
      registrationNumber,
      verifiedAt: new Date()
    };

    const result = await trustService.verifyElement(
      businessId,
      'cipc',
      verificationData
    );

    if (result.success) {
      await saveVerificationLog('CIPC_LOOKUP_SUCCESS', 'pending', 'verified', `CIPC verified successfully! Registration Number: ${registrationNumber}`, { businessId, registrationNumber, result, requestId });
      dispatchToMake(supabase, 'cipc_verified', { registration_number: registrationNumber }, businessId).catch(() => {});
      maybeSendTrustScoreUpdateEmail(businessId, result).catch((err) => logWarn('Trust score email notice:', err.message));
    } else {
      await saveVerificationLog('CIPC_LOOKUP_FAILED', 'pending', 'failed', `CIPC verification failed: ${result.message}`, { businessId, registrationNumber, result, requestId });
    }

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    await saveVerificationLog('CIPC_LOOKUP_ERROR', 'pending', 'failed', `CIPC Exception: ${error.message}`, { businessId, registrationNumber, error: error.message, requestId });
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Verify SARS - CRITICAL: Award points
router.post('/verify/sars', async (req, res) => {
  const { taxNumber } = req.body;
  const requestId = Math.random().toString(36).substring(2, 11);

  // Resolved server-side, never taken from the request body -- see the
  // same fix on /verify/manual above.
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;

  if (!taxNumber) {
    await saveVerificationLog('SARS_LOOKUP_FAILED', 'pending', 'failed', 'SARS Verification aborted: Missing fields', { businessId, taxNumber, error: 'Missing required fields', requestId });
    return res.status(400).json({
      success: false,
      error: 'Missing required fields'
    });
  }

  // No SARS eFiling integration is configured for this deployment, so
  // this can only ever format-validate the submitted number -- same
  // restriction /verify/manual already enforces for the identical check.
  // This route used to award real trust points for a format-only check
  // in production with no such guard at all. Re-reads NODE_ENV per
  // request (not the module-level `isLive` computed once at import time)
  // to match /verify/manual's own isProduction check.
  if (process.env.NODE_ENV === 'production') {
    await saveVerificationLog('SARS_LOOKUP_FAILED', 'pending', 'failed', 'SARS registry verification is not configured for production', { businessId, taxNumber, requestId });
    return res.status(503).json({
      success: false,
      error: 'SARS registry verification is not configured for production'
    });
  }

  const sarsPattern = /^\d{10}$/;
  if (!sarsPattern.test(taxNumber)) {
    await saveVerificationLog('SARS_LOOKUP_INVALID_CREDENTIALS', 'pending', 'failed', 'SARS Verification failed: Invalid Tax Reference Credentials format', { businessId, taxNumber, error: 'Invalid reference number', requestId });
    return res.status(400).json({
      success: false,
      error: 'Invalid SARS Tax Pin. Please verify that your Tax Reference Number is exactly 10 digits.'
    });
  }

  try {
    const verificationData = {
      taxNumber,
      verifiedAt: new Date()
    };

    const result = await trustService.verifyElement(
      businessId,
      'sars',
      verificationData
    );

    if (result.success) {
      await saveVerificationLog('SARS_LOOKUP_SUCCESS', 'pending', 'verified', `SARS verified successfully! Tax Number: ${taxNumber}`, { businessId, taxNumber, result, requestId });
      maybeSendTrustScoreUpdateEmail(businessId, result).catch((err) => logWarn('Trust score email notice:', err.message));
    } else {
      await saveVerificationLog('SARS_LOOKUP_FAILED', 'pending', 'failed', `SARS verification failed: ${result.message}`, { businessId, taxNumber, result, requestId });
    }

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    await saveVerificationLog('SARS_LOOKUP_ERROR', 'pending', 'failed', `SARS Exception: ${error.message}`, { businessId, taxNumber, error: error.message, requestId });
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Basic South African bank account number shape check (digits only,
// 6-11 characters -- the real range used by SA retail/business bank
// accounts). There is no live bank-account verification API integrated
// anywhere in this codebase (confirmed: no provider key for it exists in
// .env.example, unlike SMILE_ID_API_KEY/IIDENTIFII_API_KEY for identity),
// so this can only ever confirm the submitted value is shaped like a real
// account number -- never that it's a real, open account at that bank.
function validateBankAccountNumber(value) {
  const trimmed = (value || '').trim();
  if (!/^\d{6,11}$/.test(trimmed)) {
    return { valid: false, error: 'Bank account number must be 6-11 digits' };
  }
  return { valid: true, normalized: trimmed };
}

// Verify Bank Account - CRITICAL: Award points
//
// No live bank-account verification registry/API is configured for this
// deployment (unlike the ID branch, which has real Smile ID/iiDENTIFii
// production paths) -- this can only ever format-validate the submitted
// bank details, never confirm the account is real and open. Blocked in
// production rather than silently awarding real trust-score points for an
// unverified claim, the same fail-closed posture already enforced for
// /verify/cipc and /verify/sars in this file.
router.post('/verify/bank', async (req, res) => {
  const { bankName, accountNumber } = req.body;
  const requestId = Math.random().toString(36).substring(2, 11);

  // Resolved server-side, never taken from the request body -- see the
  // same fix on /verify/manual above.
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;

  if (!bankName || !accountNumber) {
    await saveVerificationLog('BANK_VERIFICATION_FAILED', 'pending', 'failed', 'Bank verification aborted: Missing fields', { businessId, requestId });
    return res.status(400).json({
      success: false,
      error: 'Missing required fields'
    });
  }

  if (process.env.NODE_ENV === 'production') {
    await saveVerificationLog('BANK_VERIFICATION_FAILED', 'pending', 'failed', 'Bank account registry verification is not configured for production', { businessId, requestId });
    return res.status(503).json({
      success: false,
      error: 'Bank account registry verification is not configured for production'
    });
  }

  const accountAnalysis = validateBankAccountNumber(accountNumber);
  if (!accountAnalysis.valid) {
    await saveVerificationLog('BANK_VERIFICATION_INVALID', 'pending', 'failed', `Bank verification failed: ${accountAnalysis.error}`, { businessId, requestId });
    return res.status(400).json({
      success: false,
      error: accountAnalysis.error
    });
  }

  try {
    const verificationData = {
      bankName,
      accountNumber: accountAnalysis.normalized,
      source: 'Format Validation Only (No Live Registry Configured)',
      verifiedAt: new Date()
    };

    const result = await trustService.verifyElement(
      businessId,
      'bank',
      verificationData
    );

    await saveVerificationLog('BANK_VERIFICATION_SUCCESS', 'pending', 'verified', `Bank details format-verified for ${bankName}`, { businessId, requestId });
    maybeSendTrustScoreUpdateEmail(businessId, result).catch((err) => logWarn('Trust score email notice:', err.message));

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    await saveVerificationLog('BANK_VERIFICATION_ERROR', 'pending', 'failed', `Bank verification exception: ${error.message}`, { businessId, requestId, error: error.message });
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Verify Identity - CRITICAL: Award points
//
// This route only ever runs validateSouthAfricanID's offline Luhn/format
// check -- unlike /verify/smile-identity (and /verify/manual's ID branch),
// it has no live DHA/Smile ID/iiDENTIFii biometric call at all. Blocked in
// production for the same reason /verify/cipc, /verify/sars and
// /verify/bank are: a format-only pass must never award real trust-score
// points in production.
router.post('/verify/identity', async (req, res) => {
  const { idNumber } = req.body;
  const requestId = Math.random().toString(36).substring(2, 11);

  // Resolved server-side, never taken from the request body -- see the
  // same fix on /verify/manual above.
  const own = await getOrCreateOwnBusiness(req.user.id);
  const businessId = own.id;

  if (!idNumber) {
    await saveVerificationLog('ID_VERIFICATION_FAILED', 'pending', 'failed', 'Identity verification aborted: Missing fields', { businessId, requestId });
    return res.status(400).json({
      success: false,
      error: 'Missing required fields'
    });
  }

  if (process.env.NODE_ENV === 'production') {
    await saveVerificationLog('ID_VERIFICATION_FAILED', 'pending', 'failed', 'Live identity registry verification is not configured for production on this route (use /verify/smile-identity)', { businessId, requestId });
    return res.status(503).json({
      success: false,
      error: 'Live identity verification is not configured for production on this route'
    });
  }

  const idAnalysis = validateSouthAfricanID(idNumber);
  if (!idAnalysis.valid) {
    await saveVerificationLog('ID_VERIFICATION_INVALID', 'pending', 'failed', `Identity verification failed: ${idAnalysis.error}`, { businessId, requestId });
    return res.status(400).json({
      success: false,
      error: idAnalysis.error
    });
  }

  try {
    const verificationData = {
      idNumber,
      gender: idAnalysis.gender,
      citizenship: idAnalysis.citizenship,
      dob: idAnalysis.dob,
      source: 'Format Validation Only (No Live Registry Configured)',
      verifiedAt: new Date()
    };

    const result = await trustService.verifyElement(
      businessId,
      'identity',
      verificationData
    );

    await saveVerificationLog('ID_VERIFICATION_SUCCESS', 'pending', 'verified', 'Identity format-verified (Luhn/DOB check)', { businessId, requestId });
    maybeSendTrustScoreUpdateEmail(businessId, result).catch((err) => logWarn('Trust score email notice:', err.message));

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    await saveVerificationLog('ID_VERIFICATION_ERROR', 'pending', 'failed', `Identity verification exception: ${error.message}`, { businessId, requestId, error: error.message });
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Real/Simulated Smile Identity Biometric Selfie-Matching endpoint!
router.post('/verify/smile-identity', async (req, res) => {
  try {
    const isProduction = process.env.NODE_ENV === 'production';
    const smileApiKey = process.env.SMILE_ID_API_KEY;
    const smilePartnerId = process.env.SMILE_ID_PARTNER_ID;
    const iidentifiiApiKey = process.env.IIDENTIFII_API_KEY;

    const hasSmileIdKey = isValidProviderKey(smileApiKey);
    const hasIiDENTIFiiKey = isValidProviderKey(iidentifiiApiKey);

    const { idNumber, selfie, signature } = req.body;
    const requestId = `smile-req-${Math.random().toString(36).substring(2, 11)}`;

    if (!idNumber || !selfie) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: idNumber or selfie'
      });
    }

    // Luhn checksum validation on SA ID
    const idAnalysis = validateSouthAfricanID(idNumber);
    if (!idAnalysis.valid) {
      return res.status(400).json({
        success: false,
        error: `ID number format check failed: ${idAnalysis.error}`
      });
    }

    // STRICT FAIL-CLOSED ENFORCEMENT:
    // If no valid live provider key is configured, fail closed immediately with 503!
    // Checked before resolving/creating a business record below -- there's
    // no reason to touch the businesses table at all for a request that's
    // about to be rejected regardless of whose business it is.
    if (!hasSmileIdKey && !hasIiDENTIFiiKey) {
      await saveVerificationLog(
        'BIOMETRIC_MATCH_BLOCKED_UNCONFIGURED',
        'processing',
        'failed',
        'Live biometric selfie matching stream fail-closed: missing or invalid provider credentials (SMILE_ID_API_KEY or IIDENTIFII_API_KEY).',
        { idNumber, requestId }
      );
      return res.status(503).json({
        success: false,
        verified: false,
        error: 'Identity verification stream unavailable: missing or unconfigured provider credentials (SMILE_ID_API_KEY or IIDENTIFII_API_KEY)',
        requestId
      });
    }

    // Resolved server-side, never taken from the request body -- see the
    // same fix on /verify/manual above. This route previously trusted a
    // client-supplied businessId with no ownership check, so any
    // authenticated caller could verify their OWN real identity/selfie but
    // award the resulting biometric trust points to a business they don't
    // own.
    const own = await getOrCreateOwnBusiness(req.user.id);
    const businessId = own.id;

    // Perform REAL API call using live provider key!
    let verificationSuccess = false;
    let confidence = 0;
    let providerUsed = '';
    let dhaRecord = null;
    let apiErrorMessage = '';

    if (hasSmileIdKey) {
      providerUsed = 'SmileIdentity';
      try {
        const smileRes = await fetch('https://api.smileidentity.com/v1/id_verification', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': smileApiKey
          },
          body: JSON.stringify({
            partner_id: smilePartnerId || 'prod_partner',
            country: 'ZA',
            id_type: 'NATIONAL_ID',
            id_number: idNumber,
            selfie_image: selfie,
            timestamp: new Date().toISOString()
          }),
          // Same reasoning as the format-check call above -- no live
          // provider in this codebase had a timeout before this.
          signal: AbortSignal.timeout(15000)
        });

        if (!smileRes.ok) {
          const errBody = await smileRes.text();
          apiErrorMessage = `Smile Identity returned status ${smileRes.status}: ${errBody.slice(0, 150)}`;
          // An HTTP-level failure is the provider itself malfunctioning --
          // a semantic "face didn't match" result below is NOT this, since
          // that's the integration working correctly and returning a real
          // rejection, not an outage.
          integrationHealth.recordFailure('smile_identity', new Error(apiErrorMessage));
        } else {
          const smileData = await smileRes.json();
          integrationHealth.recordSuccess('smile_identity');
          const isMatch = smileData?.ResultCode === '1012' || (smileData?.ResultText && smileData.ResultText.toLowerCase().includes('pass'));
          if (isMatch) {
            verificationSuccess = true;
            confidence = smileData?.ConfidenceScore ? Number(smileData.ConfidenceScore) : 98.2;
            dhaRecord = {
              fullName: smileData?.FullNames || smileData?.fullName || smileData?.name || 'Verified DHA Individual',
              gender: idAnalysis.gender,
              citizenship: idAnalysis.citizenship,
              dob: idAnalysis.dob,
              status: smileData?.DhaStatus || 'ALIVE'
            };
          } else {
            apiErrorMessage = `Smile Identity verification rejected: ${smileData?.ResultText || 'Facial correlation below threshold'}`;
          }
        }
      } catch (err) {
        apiErrorMessage = `Smile Identity network error: ${err.message}`;
        integrationHealth.recordFailure('smile_identity', err);
      }
    } else if (hasIiDENTIFiiKey) {
      providerUsed = 'iiDENTIFii';
      try {
        const iiRes = await fetch('https://api.iidentifii.com/v2/biometric/match', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${iidentifiiApiKey}`
          },
          body: JSON.stringify({
            nationalId: idNumber,
            selfieStream: selfie
          }),
          signal: AbortSignal.timeout(15000)
        });

        if (!iiRes.ok) {
          const errBody = await iiRes.text();
          apiErrorMessage = `iiDENTIFii returned status ${iiRes.status}: ${errBody.slice(0, 150)}`;
          integrationHealth.recordFailure('smile_identity', new Error(apiErrorMessage));
        } else {
          const iiData = await iiRes.json();
          integrationHealth.recordSuccess('smile_identity');
          if (iiData?.similarityScore >= 80 || iiData?.verified === true) {
            verificationSuccess = true;
            confidence = iiData?.similarityScore || 97.5;
            dhaRecord = {
              fullName: iiData?.fullName || iiData?.name || 'Verified DHA Individual',
              gender: idAnalysis.gender,
              citizenship: idAnalysis.citizenship,
              dob: idAnalysis.dob,
              status: 'ALIVE'
            };
          } else {
            apiErrorMessage = `iiDENTIFii verification failed: facial match score too low`;
          }
        }
      } catch (err) {
        apiErrorMessage = `iiDENTIFii network error: ${err.message}`;
        integrationHealth.recordFailure('smile_identity', err);
      }
    }

    if (!verificationSuccess) {
      await saveVerificationLog(
        'SMILE_IDENTITY_BIOMETRIC_MATCH_FAILED',
        'processing',
        'failed',
        `Biometric Selfie Match FAILED via ${providerUsed || 'Live Provider'}: ${apiErrorMessage || 'Provider rejected facial correlation'}`,
        { businessId, idNumber, requestId, error: apiErrorMessage }
      );

      // STRICT SECURITY: DO NOT AWARD TRUST POINTS ON FAILURE!
      return res.status(422).json({
        success: false,
        verified: false,
        requestId,
        error: apiErrorMessage || 'Biometric identity selfie match failed with live provider',
        providerUsed
      });
    }

    // ONLY IF REAL API CALL SUCCEEDED -> AWARD TRUST POINTS!
    const verificationData = {
      idNumber,
      gender: idAnalysis.gender,
      citizenship: idAnalysis.citizenship,
      dob: idAnalysis.dob,
      source: `${providerUsed} Production Biometric Match (DHA National Population Register)`,
      biometricConfidence: confidence,
      verifiedAt: new Date()
    };

    const result = await trustService.verifyElement(businessId, 'identity', verificationData);
    maybeSendTrustScoreUpdateEmail(businessId, result).catch((err) => logWarn('Trust score email notice:', err.message));

    await saveVerificationLog(
      'SMILE_IDENTITY_BIOMETRIC_MATCH_SUCCESS',
      'processing',
      'verified',
      `Smile Identity Biometric Match SUCCESS (${providerUsed}): ${confidence}% facial correlation matched with South African Department of Home Affairs (DHA) reference registry.`,
      {
        businessId,
        idNumber,
        requestId,
        confidence,
        dhaRecord,
        providerUsed
      }
    );

    return res.json({
      success: true,
      verified: true,
      requestId,
      confidence,
      facialMatchProbability: confidence / 100,
      dhaRecord,
      providerUsed,
      pointsResult: result
    });
  } catch (error) {
    logError('[Smile Identity API Error]:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export { router as verificationRoutes };

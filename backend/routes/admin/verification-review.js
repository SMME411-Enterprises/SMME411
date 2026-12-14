// backend/routes/admin/verification-review.js
import { Router } from 'express';
import { supabase } from '../../shared.js';
import { TrustStackService } from '../../../src/lib/trust/trust-stack-service.js';
import { logError, logWarn } from '../../../src/lib/logger.js';
import { requireAdminRole } from '../../middleware/adminAuth.js';
import { maybeSendTrustScoreUpdateEmail } from '../../lib/trust-score-notifications.js';

const router = Router();
const trustService = new TrustStackService();

// backend/routes/trust/verification.js's /submit and /bank-statement/upload
// routes were rewritten to honestly queue uploaded documents for manual
// review (status: 'pending', verification_method: 'human_review') instead
// of instantly fake-verifying them. That closed the fabrication, but left
// a new real gap: nothing anywhere could ever move a request out of
// 'pending' -- no admin route or UI existed to actually review a
// submission, so every real document uploaded through that honest
// pipeline was stuck in limbo forever with no way to be approved or
// rejected. This adds that missing review side, mirroring the existing
// trustService.verifyElement() points-award path already used by
// /verify/cipc, /verify/sars, /verify/bank, /verify/identity and
// /verify/manual, so a manually-approved document awards trust points the
// same way a "live" verification does.
router.use(requireAdminRole);

async function logReviewAction(requestId, action, statusBefore, statusAfter, message, metadata = {}) {
  try {
    const { error } = await supabase
      .from('verification_logs')
      .insert({
        request_id: requestId,
        action,
        status_before: statusBefore,
        status_after: statusAfter,
        message,
        metadata,
        created_at: new Date().toISOString()
      });
    if (error) logWarn('Could not insert verification log:', error.message);
  } catch (err) {
    logWarn('Verification log insert failed:', err.message);
  }
}

// GET /api/admin/verification/queue?status=pending,processing
router.get('/queue', async (req, res) => {
  try {
    // Includes 'review' by default so a business's disputed rejection
    // (backend/routes/trust/verification.js's POST /requests/:id/dispute,
    // which moves status 'rejected' -> 'review') actually resurfaces here
    // without an admin needing to know to ask for it explicitly.
    const statusParam = (req.query.status || 'pending,processing,review').trim();
    const statuses = statusParam === 'all' ? null : statusParam.split(',').map(s => s.trim()).filter(Boolean);

    let query = supabase
      .from('verification_requests')
      .select('*, businesses(id, business_name, location, industry)')
      .order('created_at', { ascending: true })
      .limit(100);

    if (statuses && statuses.length > 0) {
      query = query.in('status', statuses);
    }

    const { data, error } = await query;
    if (error) throw error;

    res.json({ success: true, requests: data || [] });
  } catch (err) {
    logError(err, { context: 'admin verification queue' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/verification/:requestId/approve
router.post('/:requestId/approve', async (req, res) => {
  try {
    const { requestId } = req.params;
    const { notes } = req.body || {};

    const { data: request, error: reqErr } = await supabase
      .from('verification_requests')
      .select('*')
      .eq('id', requestId)
      .single();
    if (reqErr || !request) {
      return res.status(404).json({ success: false, error: 'Verification request not found' });
    }
    if (request.status === 'verified') {
      return res.status(400).json({ success: false, error: 'This request has already been verified' });
    }

    const pointsResult = await trustService.verifyElement(request.business_id, request.verification_type, {
      source: 'Manual document review',
      reviewedBy: req.adminUser.email,
      documentUrls: request.document_urls,
      verifiedAt: new Date()
    });
    maybeSendTrustScoreUpdateEmail(request.business_id, pointsResult).catch((err) => logWarn('Trust score email notice:', err.message));

    // Mirrors the field this same verification_type sets in
    // POST /verify/manual, so a document approved here shows up as
    // registered/compliant/verified the same way a "live" lookup does.
    const bizUpdate = { updated_at: new Date().toISOString() };
    if (request.verification_type === 'cipc') bizUpdate.cipc_active = true;
    else if (request.verification_type === 'sars') bizUpdate.sars_active = true;
    else if (request.verification_type === 'identity') bizUpdate.id_verified = true;
    else if (request.verification_type === 'bank') bizUpdate.bank_account_opened = true;
    const { error: bizErr } = await supabase.from('businesses').update(bizUpdate).eq('id', request.business_id);
    if (bizErr) logWarn('Could not sync approved verification to businesses table:', bizErr.message);

    const { data: updatedRequest, error: updErr } = await supabase
      .from('verification_requests')
      .update({
        status: 'verified',
        reviewed_by: req.adminUser.id,
        reviewed_at: new Date().toISOString(),
        review_notes: notes || null,
        verified_at: new Date().toISOString()
      })
      .eq('id', requestId)
      .select()
      .single();
    if (updErr) throw updErr;

    const { error: docErr } = await supabase.from('verified_documents').insert({
      business_id: request.business_id,
      verification_request_id: request.id,
      document_type: request.verification_type,
      document_url: request.document_urls?.[0] || null,
      verification_status: 'active'
    });
    if (docErr) logWarn('Could not insert verified_documents row:', docErr.message);

    await logReviewAction(
      requestId,
      'MANUAL_REVIEW_APPROVED',
      request.status,
      'verified',
      `Approved by admin ${req.adminUser.email}${notes ? `: ${notes}` : ''}`,
      { reviewedBy: req.adminUser.id }
    );

    res.json({ success: true, request: updatedRequest, pointsResult });
  } catch (err) {
    logError(err, { context: 'admin verification approve' });
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/admin/verification/:requestId/reject
router.post('/:requestId/reject', async (req, res) => {
  try {
    const { requestId } = req.params;
    const { reason } = req.body || {};
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, error: 'A rejection reason is required' });
    }

    const { data: request, error: reqErr } = await supabase
      .from('verification_requests')
      .select('*')
      .eq('id', requestId)
      .single();
    if (reqErr || !request) {
      return res.status(404).json({ success: false, error: 'Verification request not found' });
    }

    const { data: updatedRequest, error: updErr } = await supabase
      .from('verification_requests')
      .update({
        status: 'rejected',
        reviewed_by: req.adminUser.id,
        reviewed_at: new Date().toISOString(),
        review_notes: reason.trim()
      })
      .eq('id', requestId)
      .select()
      .single();
    if (updErr) throw updErr;

    await logReviewAction(
      requestId,
      'MANUAL_REVIEW_REJECTED',
      request.status,
      'rejected',
      `Rejected by admin ${req.adminUser.email}: ${reason.trim()}`,
      { reviewedBy: req.adminUser.id }
    );

    res.json({ success: true, request: updatedRequest });
  } catch (err) {
    logError(err, { context: 'admin verification reject' });
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as adminVerificationReviewRoutes };

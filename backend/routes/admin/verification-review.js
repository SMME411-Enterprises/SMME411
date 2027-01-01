// backend/routes/admin/verification-review.js
import { Router } from 'express';
import { supabase } from '../../shared.js';
import { TrustStackService } from '../../../src/lib/trust/trust-stack-service.js';
import { logError, logWarn } from '../../../src/lib/logger.js';
import { requireAdminRole } from '../../middleware/adminAuth.js';
import { maybeSendTrustScoreUpdateEmail } from '../../lib/trust-score-notifications.js';
import * as tigrisStorage from '../../lib/tigris-storage.js';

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

    // document_urls stores Tigris object keys, not public URLs (bank
    // statements are sensitive, so nothing is made permanently public --
    // see backend/lib/tigris-storage.js). Swap each key for a short-lived
    // presigned GET link here, at read time, so the queue's document
    // links actually open; a stored key never goes stale even though any
    // individual presigned link does. Anything already a full http(s) URL
    // (older rows, from before document_urls held real file storage) is
    // left untouched.
    const requests = await Promise.all((data || []).map(async (request) => {
      if (!request.document_urls || request.document_urls.length === 0) return request;
      const resolvedUrls = await Promise.all(request.document_urls.map(async (entry) => {
        if (!entry || /^https?:\/\//i.test(entry)) return entry;
        try {
          return (await tigrisStorage.getPresignedDownloadUrl(entry)) || entry;
        } catch (err) {
          logWarn('Could not presign document URL:', err.message);
          return entry;
        }
      }));
      return { ...request, document_urls: resolvedUrls };
    }));

    res.json({ success: true, requests });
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

    // trustService.verifyElement() above already syncs the matching
    // businesses.cipc_active/sars_active/id_verified/bank_account_opened
    // column itself now (TrustStackService.updateVerificationStatus) --
    // this used to duplicate that same write here, which risked silently
    // drifting out of sync with every other real caller of verifyElement()
    // (POST /verify/cipc, /verify/sars, /verify/identity, /verify/bank,
    // /verify/smile-identity) if either copy were ever changed alone.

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

// backend/routes/funders.js
//
// Funder-authoritative writes used to go straight from the browser
// (src/components/funding/FunderHub.tsx / src/lib/funders/ApplicationProcessor.ts)
// to Supabase using the signed-in user's own anon-scoped client. Against a
// real project that fails outright: funder_profiles and funder_transactions
// both carry only a service-role ALL policy (no authenticated INSERT/UPDATE
// policy at all -- see supabase/migrations/408_funding_real_tables_and_disbursement.sql),
// and funding_applications only grants authenticated INSERT to the
// business that owns the application, never UPDATE, so a funder could
// never actually record a review decision either.
//
// That migration's own comments document why: there is no real
// funder-user identity mapping yet (funder_profiles has no user_id/auth
// link), the same reason backend/routes/disbursements.js already gates
// disbursement confirmation to admins instead of self-service funders.
// These three endpoints apply the same interim rule to the rest of the
// funder-side write surface -- onboarding, transaction logging, and
// application review all go through here now, admin-gated, using the
// service role, rather than being silently rejected by RLS in production.
import { Router } from 'express';
import { supabase } from '../shared.js';
import { requireAdminRole } from '../middleware/adminAuth.js';
import { logError } from '../../src/lib/logger.js';
import { upsertBusinessNode, upsertNode, upsertEdge } from '../lib/business-graph.js';
import * as exaResearch from '../lib/exa-research.js';

const router = Router();

router.use(requireAdminRole);

function toFunderProfileRow(p) {
  return {
    id: p.id,
    name: p.name,
    tier: p.tier,
    registration_number: p.registrationNumber,
    ncr_registration: p.ncrRegistration,
    contact_person: p.contactPerson,
    email: p.email,
    phone: p.phone,
    min_loan: p.minLoan,
    max_loan: p.maxLoan,
    interest_rate_min: p.interestRateRange?.min,
    interest_rate_max: p.interestRateRange?.max,
    term_min: p.termRange?.min,
    term_max: p.termRange?.max,
    preferred_sectors: p.preferredSectors,
    preferred_locations: p.preferredLocations,
    kyc_status: p.kycStatus,
    agreement_signed: p.agreementSigned,
    subscription_active: p.subscriptionActive,
    subscription_end_date: p.subscriptionEndDate,
    applications_received: p.applicationsReceived,
    applications_approved: p.applicationsApproved,
    total_disbursed: p.totalDisbursed,
    default_rate: p.defaultRate,
    avg_response_time: p.avgResponseTime
  };
}

router.post('/profile', async (req, res) => {
  try {
    const profile = req.body;
    if (!profile || !profile.id || !profile.name) {
      return res.status(400).json({ success: false, error: 'A funder profile with at least id and name is required' });
    }

    const { error } = await supabase.from('funder_profiles').upsert(toFunderProfileRow(profile));
    if (error) {
      logError('[Funders] Failed to save funder profile:', error.message);
      return res.status(500).json({ success: false, error: 'Could not save funder profile' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/transactions', async (req, res) => {
  try {
    const { id, funderId, amount, type, description } = req.body || {};
    if (!funderId || typeof amount !== 'number' || !type) {
      return res.status(400).json({ success: false, error: 'funderId, amount and type are required' });
    }

    const { error } = await supabase.from('funder_transactions').insert({
      id: id || `tx-${Date.now()}`,
      funder_id: funderId,
      amount,
      type,
      description: description || null
    });
    if (error) {
      logError('[Funders] Failed to log funder transaction:', error.message);
      return res.status(500).json({ success: false, error: 'Could not log transaction' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/applications/:applicationId/review', async (req, res) => {
  try {
    const { applicationId } = req.params;
    const decision = req.body || {};

    const { data: appRow, error: fetchErr } = await supabase
      .from('funding_applications')
      .select('*')
      .eq('id', applicationId)
      .maybeSingle();

    if (fetchErr || !appRow) {
      return res.status(404).json({ success: false, error: 'Application not found' });
    }

    // Once this application has left 'pending' (an earlier review already
    // approved/rejected it, or backend/routes/disbursements.js has since
    // disbursed it), the outcome is final -- re-running this must never
    // overwrite the DB row again. Without this guard, calling /review a
    // second time (or on an already-'disbursed' application) reset its
    // status back to 'approved'/'rejected', re-incremented
    // funder_profiles.applications_approved a second time for the same
    // decision, and re-inserted a duplicate "Funding Approved" business_events
    // row -- the exact same bug class already fixed, with this same comment,
    // in src/lib/funding/ApplicationSnapshot.ts's reviewApplication() for
    // the automated SEFA decisioning flow, but never applied to this
    // funder-side manual review route.
    if (appRow.status !== 'pending') {
      return res.status(409).json({
        success: false,
        error: `Application is already '${appRow.status}' -- a decision has already been recorded and cannot be re-applied.`,
        status: appRow.status
      });
    }

    if (decision.approved) {
      const approvedAmount = decision.approvedAmount || Number(appRow.amount);
      const approvedRate = decision.approvedRate || Number(appRow.interest_rate);
      const approvedTerm = decision.approvedTerm || Number(appRow.term_months);

      const { error } = await supabase
        .from('funding_applications')
        .update({
          status: 'approved',
          funder_decision: {
            approvedAmount,
            approvedRate,
            approvedTerm,
            decisionDate: new Date().toISOString()
          }
        })
        .eq('id', applicationId);

      if (error) {
        logError('[Funders] Failed to approve application:', error.message);
        return res.status(500).json({ success: false, error: 'Could not approve application' });
      }

      // Underwriting approval only -- does not touch
      // business.funding_received or funder_profiles.total_disbursed. Real
      // money movement is a separate, deliberate step through
      // backend/routes/disbursements.js, only ever credited once an admin
      // confirms a real bank reference.
      if (appRow.funder_id) {
        const { data: funder } = await supabase
          .from('funder_profiles')
          .select('applications_approved')
          .eq('id', appRow.funder_id)
          .maybeSingle();
        if (funder) {
          await supabase
            .from('funder_profiles')
            .update({ applications_approved: (Number(funder.applications_approved) || 0) + 1 })
            .eq('id', appRow.funder_id);
        }
      }

      // Business Timeline (src/components/intelligence/BusinessIntelligenceDashboard.tsx)
      // reads business_events, but nothing in the live app ever wrote to it --
      // its only prior writer (AutomatedJourneyEngine.ts) has no real caller.
      // This is a genuinely real, already-wired approval action, so it's one
      // of the actual event sources that table was built for. Inserted
      // directly (this route runs under the service role, which bypasses
      // business_events' RLS) rather than through the EventTracker class,
      // which posts to our own HTTP API and only makes sense called from a
      // browser.
      const { error: eventError } = await supabase.from('business_events').insert({
        business_id: appRow.business_id,
        event_name: 'Funding Approved',
        event_category: 'funding',
        event_data: { applicationId, approvedAmount, approvedRate, approvedTerm },
        source: 'system',
        importance_score: 20,
        is_noteworthy: true,
        occurred_at: new Date().toISOString()
      });
      if (eventError) {
        logError('[Funders] Failed to record funding-approved event:', eventError.message);
      }

      // Best-effort: a graph-write failure should never block an approval
      // that already succeeded.
      if (appRow.funder_id) {
        try {
          const businessNodeId = await upsertBusinessNode(appRow.business_id, { businessName: appRow.business_name || null });
          const funderNodeId = await upsertNode('funder', appRow.funder_id, appRow.business_id);
          await upsertEdge('funded_by', businessNodeId, funderNodeId, {
            applicationId,
            amount: approvedAmount,
            decisionDate: new Date().toISOString()
          });
        } catch (graphErr) {
          logError('[Funders] Failed to record approval in business graph:', graphErr.message);
        }
      }

      return res.json({ success: true, decided: true });
    }

    const { error } = await supabase
      .from('funding_applications')
      .update({
        status: 'rejected',
        funder_decision: {
          rejectionReason: decision.rejectionReason || 'Fails to meet customized underwriting yield curve parameters.',
          decisionDate: new Date().toISOString()
        }
      })
      .eq('id', applicationId);

    if (error) {
      logError('[Funders] Failed to reject application:', error.message);
      return res.status(500).json({ success: false, error: 'Could not reject application' });
    }

    res.json({ success: true, decided: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ApplicationReviewPanel.tsx previously had no external-research feature
// at all -- a reviewer saw only in-platform data. This surfaces real
// public web mentions of the business via Exa's search API, so it fails
// closed (503, honestly labeled "not configured") rather than fabricating
// results when EXA_API_KEY isn't set. Admin-gated (router.use above) and
// rate-limited (see server.js) since each real call is billed by Exa.
router.get('/business-research/:businessId', async (req, res) => {
  try {
    if (!exaResearch.isConfigured()) {
      return res.status(503).json({ success: false, error: 'External research is not configured on this server (EXA_API_KEY not set).' });
    }

    const { data: business, error } = await supabase
      .from('businesses')
      .select('id, business_name, location')
      .eq('id', req.params.businessId)
      .maybeSingle();

    if (error || !business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const research = await exaResearch.searchBusinessMentions({
      businessName: business.business_name,
      location: business.location
    });

    res.json({ success: true, businessName: business.business_name, ...research });
  } catch (err) {
    logError('[Funders] Business research lookup failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as fundersRoutes };

// backend/routes/funding.js
//
// FundingApplicationService (src/lib/funding/ApplicationSnapshot.ts) constructs a privileged
// (service-role) Supabase client -- it locks a snapshot of a business's trust/compliance state
// at application time and auto-decides approve/refer/decline from that frozen snapshot, so the
// decision logic must run server-side where it can't be re-run or tampered with from the client.
import { Router } from 'express';
import { fundingApplicationService } from '../../src/lib/funding/ApplicationSnapshot.js';
import { buildAlternativeCreditFile } from '../../src/lib/funding/AlternativeCreditFile.js';
import { requireAuthenticatedUser } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { logWarn } from '../../src/lib/logger.js';
import { supabase } from '../shared.js';
import { dispatchToMake } from '../lib/make-dispatcher.js';
import { internalEventBus } from '../../src/lib/events/internalEventBus.ts';

const router = Router();

// This route IS live: src/components/ai/AIBusinessManager.tsx's "Prepare
// SEFA Funding Package" high-stakes action (triggerSEFAFundingHighStakes)
// calls POST /apply then POST /:applicationId/review as a real, two-step
// SMME-side auto-decisioned quick-application flow. It's a different
// product from src/components/funding/FunderHub.tsx, which is a
// funder-side manual review/disbursement tool writing to the same
// funding_applications table via a separate client-side service
// (src/lib/funders/ApplicationProcessor.ts) -- that overlap is legitimate
// (two entry points into one applications table: automated SEFA
// micro-grant decisioning here, human-underwritten institutional loans
// there), not a stray duplicate. ApplicationSnapshot.ts's insert/update
// calls here used to write camelCase keys (businessId, snapshot,
// createdAt) and a 'referred' status against a real table that only has
// snake_case columns and a status CHECK constraint of
// pending/approved/rejected/disbursed -- guaranteed to fail against a
// real database on every call. Fixed to match the real schema.
router.use(requireAuthenticatedUser);

router.post('/apply', async (req, res) => {
  try {
    const { amount } = req.body || {};
    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ success: false, error: 'A positive numeric amount is required' });
    }
    const own = await getOrCreateOwnBusiness(req.user.id);
    const application = await fundingApplicationService.submitApplication(own.id, amount);

    // fundingReceived (backend/config/email-templates.js) was built but
    // never called -- its actual copy is a "funding request received /
    // matching requested" acknowledgment (not a "money disbursed"
    // notice, despite the function's name), which is exactly what just
    // happened here. The real "money disbursed" event is
    // backend/routes/disbursements.js's POST /:id/confirm -- a separate,
    // differently-worded moment with no template of its own yet.
    if (req.user.email) {
      const displayName = own.name || own.business_name || 'your business';
      emailQueue.enqueue({
        to: req.user.email,
        subject: `Funding Request Received -- R${amount.toLocaleString('en-ZA')}`,
        html: emailTemplates.fundingReceived(displayName, amount),
        from: defaultFrom
      }).catch((err) => logWarn('Funding request email notice:', err.message));
    }

    res.json({ success: true, application });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Lets the signed-in business see the same real, multi-channel cash-flow
// profile (AlternativeCreditFile.ts) that a funder/Ward Captain sees
// alongside their application's locked snapshot -- previously nothing
// surfaced this to the business itself, so the only way to find out why
// an application was referred for human review was to ask.
router.get('/credit-file', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const creditFile = await buildAlternativeCreditFile(own.id);
    res.json({ success: true, creditFile });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:applicationId/review', async (req, res) => {
  try {
    const own = await getOrCreateOwnBusiness(req.user.id);
    const result = await fundingApplicationService.reviewApplication(req.params.applicationId, own.id);

    dispatchToMake(supabase, 'funding_decision', {
      application_id: req.params.applicationId,
      decision: result.decision,
      reason: result.reason,
      underwritten_rate: result.underwrittenRate
    }, own.id).catch(() => {});

    // Same event backend/routes/whatsapp.js's notifyFundingDecisionIfAny
    // publishes for a WhatsApp-originated decision -- any other feature
    // reacting to "a funding decision just happened" sees both channels
    // through one subscription instead of two separate integrations.
    internalEventBus.publish('funding_decision', {
      businessId: own.id,
      applicationId: req.params.applicationId,
      decision: result.decision,
      source: 'web'
    });

    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export { router as fundingRoutes };

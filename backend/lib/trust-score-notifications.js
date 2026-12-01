// backend/lib/trust-score-notifications.js
//
// trustScoreUpdate (backend/config/email-templates.js) was built but never
// called by the real trust-score recalculation flow -- docs/email_plan.md
// Phase 5.1. TrustScoreEngine.addPoints() (src/lib/trust/TrustScoreEngine.ts)
// is the one chokepoint every real caller (backend/routes/business.js's
// ledger award/reversal, kazang.js's sales-volume bonus, trust/scoring.js's
// generic points route) funnels through, and it now surfaces
// result.levelChanged / result.previousScore when a call actually crossed a
// tier boundary. That engine lives under src/lib/, outside tsconfig.json's
// `include` for backend/ -- it has no clean way to import
// backend/config/email.js (or backend/lib/make-dispatcher.js) without
// crossing that boundary, so this one shared helper does the sending
// instead, called from each backend route right after addPoints() returns.
// Same reasoning extends the Make.com event bridge (supabase/migrations/
// 462_make_integration.sql) here rather than duplicating the levelChanged
// check at every one of those call sites.
import { supabase } from '../shared.js';
import { emailQueue, defaultFrom } from '../config/email.js';
import { emailTemplates } from '../config/email-templates.js';
import { logWarn } from '../../src/lib/logger.js';
import { dispatchToMake } from './make-dispatcher.js';

// Fire-and-forget: never throws, never blocks the caller's response.
export async function maybeSendTrustScoreUpdateEmail(businessId, result) {
  try {
    // Only fires on an actual upgrade, never a downgrade (e.g. reversing a
    // voided ledger entry can cross a tier boundary downward too) --
    // trustScoreUpdate's copy ("Excellent news!") only reads correctly one
    // way.
    if (!result?.levelChanged || result.overall <= (result.previousScore ?? 0)) {
      return;
    }

    dispatchToMake(supabase, 'trust_tier_changed', {
      new_level: result.level,
      previous_score: result.previousScore,
      overall_score: result.overall
    }, businessId).catch(() => {});

    const { data: business } = await supabase
      .from('businesses')
      .select('name, business_name, email, user_id')
      .eq('id', businessId)
      .maybeSingle();

    if (!business) return;

    // Field-agent-onboarded businesses (backend/routes/business.js
    // POST /register) carry a real email on the row itself; self-service
    // accounts (backend/lib/business-ownership.js's getOrCreateOwnBusiness)
    // never set one -- fall back to the owning Supabase Auth user's own
    // account email.
    let recipientEmail = business.email;
    if (!recipientEmail && business.user_id && typeof supabase?.auth?.admin?.getUserById === 'function') {
      try {
        const { data: userData } = await supabase.auth.admin.getUserById(business.user_id);
        recipientEmail = userData?.user?.email;
      } catch (err) {
        logWarn('[TrustScoreNotify] Could not resolve owner email:', err.message);
      }
    }
    if (!recipientEmail) return;

    const displayName = business.name || business.business_name || 'your business';
    await emailQueue.enqueue({
      to: recipientEmail,
      subject: `Your SMME411 Trust Score just moved to ${result.level}`,
      html: emailTemplates.trustScoreUpdate(displayName, result.previousScore ?? 0, result.overall, result.level),
      from: defaultFrom
    });
  } catch (err) {
    logWarn('[TrustScoreNotify] Failed to send trust score update email:', err.message);
  }
}

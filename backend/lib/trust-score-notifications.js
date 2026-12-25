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
import { internalEventBus } from '../../src/lib/events/internalEventBus.ts';

// Fire-and-forget: never throws, never blocks the caller's response. This
// is the one chokepoint every real tier-crossing caller funnels through
// (see header comment above), so it's also the one place that needs to
// publish 'trust_score_updated' on the internal event bus (src/lib/events/
// internalEventBus.ts) for every feature that touches a trust score --
// any other feature wanting to react just subscribes once here instead of
// each of those ~10 call sites remembering to publish it themselves.
// `source` defaults to 'web' since every call site except WhatsApp's is a
// signed-in HTTP route; WhatsApp's own call (backend/routes/whatsapp.js's
// notifyTrustScoreUpdateIfAny) passes 'whatsapp' explicitly.
export async function maybeSendTrustScoreUpdateEmail(businessId, result, source = 'web') {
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

    internalEventBus.publish('trust_score_updated', {
      businessId,
      previousScore: result.previousScore,
      newScore: result.overall,
      tier: result.level,
      source
    });

    // `businesses` has no `name` or `email` column anywhere in
    // supabase/migrations/*.sql (only `business_name` and `user_id` are
    // real, confirmed live against the actual Supabase schema -- even
    // backend/routes/business.js's field-agent POST /register, which
    // does accept an `email` in its request body, never persists it to
    // the real `businesses` row; it only ever lived in that route's
    // legacy in-memory/disk-cache object, so there is no path by which a
    // business row actually carries a real email column) -- selecting
    // either of the first two made PostgREST reject this whole query
    // against a real Supabase project, so `business` came back
    // null/undefined and this function silently no-opped on every single
    // call, never sending a real trust-tier-change email. Select only
    // columns that actually exist, and check `error` explicitly (a real
    // PostgREST error must be visible, not just swallowed by a falsy
    // `business`).
    const { data: business, error: businessErr } = await supabase
      .from('businesses')
      .select('business_name, user_id')
      .eq('id', businessId)
      .maybeSingle();

    if (businessErr) {
      logWarn('[TrustScoreNotify] Could not look up business for trust-score email:', businessErr.message);
      return;
    }
    if (!business) return;

    // No real email column exists on `businesses` (see above) -- the only
    // real source of a recipient address is the owning Supabase Auth
    // user's own account email.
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

    const displayName = business.business_name || 'your business';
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

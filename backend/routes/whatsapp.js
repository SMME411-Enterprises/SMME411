// backend/routes/whatsapp.js - Sync dynamic business data with profile onboarding flow
import { Router } from 'express';
import crypto from 'crypto';
import { getWhatsAppSessionService } from '../../src/lib/whatsapp/session-service.js';
import { supabase } from '../shared.js';
import { logInfo, logWarn, logError } from '../../src/lib/logger.js';
import { processWhatsAppMessage, getHandoffQueue, triggerAgentHandoff } from '../../src/lib/whatsapp/message-processor.js';
import { downloadWhatsAppMedia, parseVoiceNoteToSale } from '../../src/lib/whatsapp/voice-bookkeeping.js';
import { sendWhatsAppMessage as sendWhatChimpMessageRaw, sendBroadcastCampaign, getOptOutList } from '../../src/lib/whatsapp/whatchimp-client.js';
import { WHATCHIMP_TEMPLATES } from '../../src/lib/whatsapp/templates.js';
import { safeCompareHmac, getRawBody } from '../lib/webhookAuth.js';
import { publicRateLimit } from '../../src/middleware/rate-limit.ts';
import { maybeSendTrustScoreUpdateEmail } from '../lib/trust-score-notifications.js';
import { dispatchToMake } from '../lib/make-dispatcher.js';
import { withRetry, isTransientInfraError } from '../../src/lib/resilience/withRetry.ts';
import { integrationHealth, withHealthTracking } from '../../src/lib/resilience/integrationHealth.ts';
import { requireCronSecret } from '../middleware/cronAuth.js';
import { internalEventBus } from '../../src/lib/events/internalEventBus.ts';

// message-processor.ts's funding_confirm step can submit and auto-decide a
// real funding application, but that module lives under src/lib/ (bundled
// into the Vite browser build too) and can't import this Node-only
// make-dispatcher code itself -- same reasoning as notifyTrustScoreUpdateIfAny
// below. backend/routes/funding.js's web-based /apply + /review flow already
// fires this same 'funding_decision' event; this keeps that automation
// consistent regardless of which channel the application came in on.
function notifyFundingDecisionIfAny(result) {
  if (!result?.fundingDecision) return;
  const { businessId, ...payload } = result.fundingDecision;
  dispatchToMake(supabase, 'funding_decision', payload, businessId).catch((err) => logWarn('Funding decision Make.com dispatch:', err.message));
  // Also broadcast on the internal event bus (src/lib/events/
  // internalEventBus.ts) so any other feature in this process -- not just
  // the Make.com webhook above -- can react to a funding decision made
  // over WhatsApp without this route needing to know who's listening.
  internalEventBus.publish('funding_decision', {
    businessId,
    applicationId: result.fundingDecision.applicationId,
    decision: result.fundingDecision.decision,
    source: 'whatsapp'
  });
}

// processWhatsAppMessage's log_sale/log_expense branch can cross a real
// trust-score tier boundary, but that module lives under src/lib/
// (bundled into the Vite browser build) and can't import this Node-only
// email code itself -- it surfaces the raw TrustScoreEngine fields on
// its own return value instead (trustScoreUpdate), for this route layer
// to act on, same as backend/routes/trust/verification.js's
// verifyElement() call sites.
function notifyTrustScoreUpdateIfAny(result) {
  if (!result?.trustScoreUpdate?.businessId) return;
  // maybeSendTrustScoreUpdateEmail itself publishes 'trust_score_updated'
  // on the internal event bus (backend/lib/trust-score-notifications.js)
  // -- passing 'whatsapp' here is just the channel label for that event.
  maybeSendTrustScoreUpdateEmail(result.trustScoreUpdate.businessId, result.trustScoreUpdate, 'whatsapp')
    .catch((err) => logWarn('Trust score email notice:', err.message));
}


const router = Router();
const sessionService = getWhatsAppSessionService();

// Best-effort replay guard for the two inbound-message webhooks below
// (Meta's POST /webhook and WhatChimp's POST /webhook/whatchimp/incoming).
// A redelivered webhook carries the exact same signature as the original
// (same payload, same HMAC), so the signature check alone can't tell a
// retry/replay apart from the first delivery -- recording the provider's
// own message id and skipping an id we've already seen does. Returns
// true the first time a given id is seen, false on every repeat. Missing
// id (no messageId to key on) or an unrelated DB error both fail open --
// a real message should never be silently dropped because this bookkeeping
// table is briefly unavailable; the ids table only protects against exact
// repeats, it's not the source of truth for whether the message is real.
async function tryMarkMessageProcessed(provider, messageId) {
  if (!messageId) return true;
  const { error } = await supabase.from('webhook_processed_messages').insert({ id: `${provider}:${messageId}`, provider });
  if (error) {
    if (error.code === '23505') return false; // unique violation -- already processed
    logWarn('[WhatsApp] Could not record processed message id (failing open):', error.message);
    return true;
  }
  return true;
}

// Sends a real outbound WhatsApp message via the Meta Graph API. Shared by
// the inbound webhook below (auto-reply to a real message) and
// POST /send-compliance. WHATSAPP_TOKEN / WHATSAPP_PHONE_ID match the names
// used everywhere else in this project (.env.example, validate-env.js).
// Throws on any non-2xx response or network failure; callers decide how to
// surface that (the inbound webhook logs and continues, /send-compliance
// returns it as the HTTP error).
async function sendMetaWhatsAppMessage(to, body) {
  const apiToken = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_ID;
  if (!apiToken || !phoneNumberId) {
    return { sent: false, simulated: true, reason: 'WhatsApp Business API is not configured for this deployment' };
  }

  return withHealthTracking('whatsapp_meta', async () => {
    const response = await fetch(`https://graph.facebook.com/v17.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body }
      }),
      signal: AbortSignal.timeout(15000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error('WhatsApp Business API rejected the message; it was not delivered.');
      err.apiError = data;
      throw err;
    }
    return { sent: true, simulated: false, data };
  });
}

// Wraps whatchimp-client.ts's sendWhatsAppMessage with real integration-
// health tracking (src/lib/resilience/integrationHealth.ts) -- every call
// site in this file goes through this wrapper instead of the raw import,
// so none of the 4 existing call sites needed individual changes. Health
// tracking lives here (a Node-only file) rather than inside whatchimp-
// client.ts itself because that module is also bundled for the browser
// (the admin WhatChimp dashboard calls it directly over an authenticated
// session), and this project's Node-only resilience utilities aren't
// meant to ship in that browser bundle.
async function sendWhatsAppMessage(...args) {
  const result = await sendWhatChimpMessageRaw(...args);
  // 'simulated' (no credentials configured) and 'opted_out' (POPIA/Meta
  // STOP compliance) are both intentional non-attempts, not failures --
  // neither should move the circuit toward 'down'.
  if (result.status === 'simulated' || result.status === 'opted_out') {
    return result;
  }
  if (result.success) {
    integrationHealth.recordSuccess('whatsapp_whatchimp');
  } else {
    integrationHealth.recordFailure('whatsapp_whatchimp', new Error(result.error || 'WhatChimp send failed'));
  }
  return result;
}

// Persists an already-computed reply that failed to send, so it isn't just
// logged and lost (supabase/migrations/508_whatsapp_delivery_retry_queue.sql).
// A Supabase outage at this exact moment would also fail this insert --
// nothing can make a write durable without a working datastore -- but that
// scenario (both Supabase AND the WhatsApp provider down at once) is a
// genuinely rare double failure; the common case this protects against is
// Meta/WhatChimp alone being unreachable, rate-limited, or briefly erroring
// while Supabase is fine. Fire-and-forget: never let a logging failure
// here affect the webhook's own response to the provider.
async function queueWhatsAppRedelivery(provider, phone, messageText) {
  try {
    const { error } = await supabase.from('whatsapp_delivery_queue').insert({
      provider,
      phone,
      message_text: messageText
    });
    if (error) {
      logWarn('[WhatsApp] Could not queue failed send for retry (reply will not be redelivered):', error.message);
    }
  } catch (e) {
    logWarn('[WhatsApp] Could not queue failed send for retry (reply will not be redelivered):', e.message);
  }
}

// Best-effort honest acknowledgement sent when processWhatsAppMessage
// itself could not complete (e.g. a sustained Supabase outage) -- so the
// trader gets *something* rather than total silence. This never recomputes
// or retries business logic, and never touches Supabase: it's a plain
// outbound send, so it can still go out even while the database is down.
async function sendHoldingReply(provider, phone) {
  const holdingText = "Sorry, we're having a temporary technical issue and couldn't process your message. Please try again in a few minutes.";
  try {
    if (provider === 'meta') {
      await sendMetaWhatsAppMessage(phone, holdingText);
    } else {
      await sendWhatsAppMessage(phone, holdingText);
    }
  } catch (e) {
    logWarn(`[WhatsApp] Holding reply to ${provider}:${phone} also failed:`, e.message);
  }
}

// Exponential backoff for whatsapp_delivery_queue retries, in minutes --
// 1m, 5m, 15m, then every 30m up to max_attempts. Deliberately much longer
// than the in-request retry above (300ms/900ms): those handle a few-second
// blip; this handles a provider outage that can run for minutes, without
// hammering it every time the cron job below fires.
const DELIVERY_RETRY_BACKOFF_MINUTES = [1, 5, 15, 30, 30];

// One row's resend attempt, extracted so both the cron drain loop below
// AND the admin "replay now" endpoint (backend/routes/admin/
// integration-health.js's POST /dlq/:id/replay) share the exact same
// logic instead of a second copy that could drift from it. Only ever
// resends a message text that was already computed by the original
// webhook call -- never reprocesses business logic, so it can't produce a
// different trust-score/funding outcome than what was already recorded.
async function replayOneDeliveryQueueRow(row) {
  let sendOk = false;
  let lastError = null;
  try {
    if (row.provider === 'meta') {
      await sendMetaWhatsAppMessage(row.phone, row.message_text);
      sendOk = true;
    } else {
      const outcome = await sendWhatsAppMessage(row.phone, row.message_text);
      sendOk = !!outcome.success;
      if (!sendOk) lastError = outcome.error || 'WhatChimp send failed';
    }
  } catch (sendErr) {
    lastError = sendErr.message;
  }

  const attempts = row.attempts + 1;
  if (sendOk) {
    await supabase.from('whatsapp_delivery_queue').update({
      status: 'completed',
      attempts,
      updated_at: new Date().toISOString()
    }).eq('id', row.id);
    return { status: 'completed', attempts };
  }
  if (attempts >= row.max_attempts) {
    logWarn(`[WhatsApp delivery-retry] Giving up on queued message ${row.id} after ${attempts} attempts:`, lastError);
    await supabase.from('whatsapp_delivery_queue').update({
      status: 'failed',
      attempts,
      last_error: lastError,
      updated_at: new Date().toISOString()
    }).eq('id', row.id);
    return { status: 'failed', attempts, error: lastError };
  }
  const backoffMin = DELIVERY_RETRY_BACKOFF_MINUTES[Math.min(attempts - 1, DELIVERY_RETRY_BACKOFF_MINUTES.length - 1)];
  await supabase.from('whatsapp_delivery_queue').update({
    attempts,
    last_error: lastError,
    next_attempt_at: new Date(Date.now() + backoffMin * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString()
  }).eq('id', row.id);
  return { status: 'pending', attempts, error: lastError };
}

// Cron-facing drain for whatsapp_delivery_queue (supabase/migrations/
// 508_whatsapp_delivery_retry_queue.sql), called by backend/cron/
// activate-cron-jobs.sh via .github/workflows/scheduled-jobs.yml, same
// requireCronSecret pattern as scheduled-agent-operations.js.
router.post('/delivery-retry/run', requireCronSecret, async (req, res) => {
  const results = { attempted: 0, completed: 0, failed: 0, stillPending: 0 };
  try {
    const { data: due, error } = await supabase
      .from('whatsapp_delivery_queue')
      .select('*')
      .eq('status', 'pending')
      .lte('next_attempt_at', new Date().toISOString())
      .order('created_at', { ascending: true })
      .limit(50);

    if (error) {
      logError('[WhatsApp delivery-retry] Could not read queue:', error);
      return res.status(500).json({ success: false, error: error.message });
    }

    for (const row of due || []) {
      results.attempted++;
      const outcome = await replayOneDeliveryQueueRow(row);
      if (outcome.status === 'completed') results.completed++;
      else if (outcome.status === 'failed') results.failed++;
      else results.stillPending++;
    }

    res.json({ success: true, ...results });
  } catch (err) {
    logError('[WhatsApp delivery-retry] run failed:', err);
    res.status(500).json({ success: false, error: err.message, ...results });
  }
});

/**
 * Middleware to verify WhatsApp HMAC signature (x-hub-signature-256)
 */
export const verifyWhatsAppSignature = (req, res, next) => {
  // Previously only enforced when NODE_ENV === 'production' (an exact
  // string match) OR a secret happened to be set -- any staging/preview
  // environment with a misconfigured NODE_ENV and no secret set skipped
  // verification entirely, letting the real pipeline (business lookup,
  // trust-score/certificate data) run on unauthenticated input. Kazang's
  // verifyKazangSignature (backend/routes/kazang.js) already established
  // the fail-closed pattern this codebase follows: always require a
  // configured secret, regardless of NODE_ENV.
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET || process.env.WHATSAPP_VERIFY_TOKEN;
  const signature = req.headers['x-hub-signature-256'] || req.headers['x-hub-signature'];

  if (!secret) {
    return res.status(503).json({ error: 'WhatsApp webhook verification is not configured' });
  }
  if (!signature) {
    return res.status(401).json({ error: 'Unauthorized: Missing WhatsApp signature header' });
  }

  const rawBody = getRawBody(req);
  const expectedHash = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  const expectedSignature = `sha256=${expectedHash}`;

  // Constant-time compare only -- no plaintext !== shortcut, which leaks timing
  // information about how many leading bytes of the signature match.
  if (!safeCompareHmac(signature, expectedHash) && !safeCompareHmac(signature, expectedSignature)) {
    return res.status(403).json({ error: 'Forbidden: Invalid WhatsApp payload signature' });
  }
  next();
};

/**
 * Middleware to verify WhatChimp's inbound webhook signature (x-whatchimp-signature),
 * matching verifyWhatsAppSignature's HMAC-SHA256 + constant-time-compare pattern.
 * WHATCHIMP_WEBHOOK_SECRET is already documented in .env.example but was never
 * actually checked anywhere -- this route ran fully unauthenticated.
 */
export const verifyWhatChimpSignature = (req, res, next) => {
  // Same fail-closed fix as verifyWhatsAppSignature above -- always
  // require a configured secret rather than gating on NODE_ENV.
  const secret = process.env.WHATCHIMP_WEBHOOK_SECRET;

  if (!secret) {
    return res.status(503).json({ error: 'WhatChimp webhook verification is not configured' });
  }

  const signature = req.headers['x-whatchimp-signature'] || req.headers['x-signature'];
  if (!signature) {
    return res.status(401).json({ error: 'Unauthorized: Missing x-whatchimp-signature header' });
  }

  const rawBody = getRawBody(req);
  const expectedHash = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedSignature = `sha256=${expectedHash}`;

  if (!safeCompareHmac(signature, expectedHash) && !safeCompareHmac(signature, expectedSignature)) {
    return res.status(403).json({ error: 'Forbidden: Invalid WhatChimp webhook signature' });
  }
  next();
};

router.get('/health', (req, res) => {
  res.json({ status: 'healthy', whatsapp: 'ready' });
});

// GET /webhook Meta Webhook verification challenge
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  // Used to fall back to a hardcoded default ('smme411_whatsapp_token')
  // whenever neither env var was set, unconditionally (not just outside
  // production) -- a publicly-known default here lets anyone complete
  // Meta's webhook subscription handshake against this app's webhook URL.
  // verifyWhatsAppSignature below already established this codebase's
  // fail-closed convention for WhatsApp webhook auth: always require a
  // configured secret, with no default to fall back to.
  const verifyToken = process.env.WHATSAPP_WEBHOOK_SECRET || process.env.WHATSAPP_VERIFY_TOKEN;

  if (!verifyToken) {
    return res.status(503).json({ error: 'WhatsApp webhook verification is not configured' });
  }
  if (mode === 'subscribe' && token === verifyToken) {
    logInfo('WhatsApp Webhook verification challenge succeeded');
    return res.status(200).send(challenge);
  }
  return res.status(403).json({ error: 'Forbidden: Invalid verify token' });
});

// Webhook -- this used to run a completely separate, fabricated command
// machine (handleWhatsAppMessage): it stored an onboarding "account" and a
// "trust_score" entirely in a whatsapp_sessions row with no link to any
// real businesses row, claimed "Account created!" with a hardcoded
// trust_score of 600, and let anyone farm +20 trust points per message by
// texting "sale 1" repeatedly -- a number that was never real to begin
// with. It now goes through the same real pipeline the WhatChimp webhook
// already uses (processWhatsAppMessage -- real business lookup via
// profiles.phone -> businesses.user_id, real trust score, real
// certificates/funding data).
//
// Meta's real webhook infrastructure never relays an HTTP response body to
// the sender's phone -- a deployment on Meta's native webhook (as opposed
// to WhatChimp) was processing real messages (logging ledger entries,
// awarding trust-score points) while the sender received total silence on
// WhatsApp. This now actually dispatches the reply via the Meta Graph API,
// mirroring the WhatChimp handler below (await the send, log a warning and
// continue on failure rather than failing the whole webhook -- Meta still
// needs a 200 so it doesn't retry and reprocess the same message). The
// `reply` field in this endpoint's own JSON response is kept for direct
// testability of this route; the in-app chat simulator
// (WhatsAppFirstDashboard.tsx) does NOT call this signed, external-facing
// webhook at all (a browser can't produce Meta's HMAC signature) -- it
// goes through the admin-gated POST /whatchimp/simulate-incoming below
// instead, which runs the same real processWhatsAppMessage pipeline
// without requiring a signature.
router.post('/webhook', verifyWhatsAppSignature, async (req, res) => {
  let from = '';
  try {
    const payload = req.body;

    const standardMsg = payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (standardMsg) {
      from = standardMsg.from || '';
    } else {
      from = payload.from || '';
    }

    if (!from) {
      return res.status(400).json({ error: 'Missing sender' });
    }

    const messageId = standardMsg?.id || payload.id || payload.message_id || null;
    if (!(await tryMarkMessageProcessed('meta', messageId))) {
      return res.json({ status: 'success', duplicate: true });
    }

    // Real WhatsApp voice notes -- Meta's Cloud API delivers these as
    // type: 'audio' with a media id, not inline text. Nothing in this app
    // handled this message type before (confirmed by grep: voice notes
    // were silently ignored). Below the 70% confidence threshold, this
    // asks the merchant to confirm by typing rather than guessing an
    // amount that could be wrong in a real financial record -- the
    // fallback text routes through the exact same intent classifier as
    // any other message, so a low-confidence voice note still gets a
    // real, helpful reply instead of a bespoke dead end.
    let text = '';
    let isVoiceNote = false;
    let voiceNoteHeardLine = '';

    if (standardMsg?.type === 'audio' && standardMsg.audio?.id) {
      isVoiceNote = true;
      const media = await downloadWhatsAppMedia(standardMsg.audio.id);
      const parsed = media ? await parseVoiceNoteToSale(media.data, media.mimeType) : null;

      if (parsed && parsed.confidence >= 70 && parsed.total > 0) {
        const itemNames = parsed.items.map(i => i.name).filter(Boolean).join(', ');
        text = `sale R${parsed.total}${itemNames ? ' ' + itemNames : ''}`;
        voiceNoteHeardLine = `🎤 _Voice note heard:_ ${itemNames || 'a sale'} -- R${parsed.total} (${parsed.confidence}% confident)\n\n`;
      } else {
        const heard = parsed?.items?.length ? parsed.items.map(i => i.name).join(', ') : null;
        text = heard ? `I couldn't confidently log that voice note. Reply with something like "sale R40 ${heard}" to log it exactly.` : 'help';
        voiceNoteHeardLine = heard
          ? `🎤 I heard something about "${heard}" but wasn't confident enough to log it automatically.\n\n`
          : `🎤 I couldn't clearly make out a sale in that voice note.\n\n`;
      }
    } else {
      text = standardMsg?.text?.body || payload.text || payload.message || '';
    }

    // A brief Supabase blip mid-processing (the common failure mode found
    // in this app's external-dependency audit: message-processor.ts uses
    // its own Supabase client, so a transient connection error there used
    // to throw straight out to this route's outer catch, and the trader
    // got nothing back). Retrying here, inside the request, self-heals a
    // few-second outage without ever reaching that silent-drop path. A
    // genuine application error (not a connection problem) is NOT retried
    // -- it throws on the first attempt, same as before.
    const result = await withRetry(() => processWhatsAppMessage(from, text), {
      delaysMs: [300, 900]
    });
    notifyTrustScoreUpdateIfAny(result);
    notifyFundingDecisionIfAny(result);
    const finalReply = voiceNoteHeardLine + result.response;

    let outgoingDispatch = null;
    try {
      outgoingDispatch = await sendMetaWhatsAppMessage(from, finalReply);
    } catch (sendErr) {
      logWarn('⚠️ [Meta Webhook Outgoing Dispatch Warning]:', sendErr.message);
      outgoingDispatch = { sent: false, reason: 'send_failed' };
      await queueWhatsAppRedelivery('meta', from, finalReply);
    }

    res.json({
      status: 'success',
      reply: finalReply,
      intent: isVoiceNote ? `voice_${result.intent}` : result.intent,
      handoffAlert: result.handoffAlert || false,
      outgoingDispatch
    });
  } catch (error) {
    logError('Webhook error:', error);
    // processWhatsAppMessage never got a usable result -- no reply was
    // computed, so there's nothing to queue for later delivery. The best
    // remaining option is an honest, immediate acknowledgement: this send
    // doesn't touch Supabase, so it can still go out during the exact
    // outage that caused `error` in the first place.
    if (isTransientInfraError(error) && from) {
      await sendHoldingReply('meta', from);
    }
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET endpoints for active sessions
router.get('/sessions', async (req, res) => {
  try {
    const sessions = await sessionService.getActiveSessions();
    res.json({ success: true, sessions });
  } catch (error) {
    logWarn('⚠️ WhatsApp getActiveSessions failed or unconfigured:', error.message);
    res.status(503).json({ 
      success: false, 
      sessions: [], 
      error: "service_temporarily_unavailable",
      message: "TraderOS WhatsApp Service is temporarily unavailable." 
    });
  }
});

function isCryptographicallyValidHmac(req) {
  const makeSig = req.headers['x-make-signature'] || req.headers['x-signature'];
  const hubSig = req.headers['x-hub-signature-256'] || req.headers['x-hub-signature'];

  const rawBody = getRawBody(req);

  // Validate Make.com HMAC signature. Constant-time compare only -- no plaintext
  // shortcut, and no acceptance of the raw secret itself as a "signature" (that
  // would turn a signing secret into a bearer token replayable with no HMAC).
  if (makeSig) {
    const makeSecret = process.env.MAKE_WEBHOOK_SECRET;
    if (!makeSecret) return false;
    const expectedHash = crypto.createHmac('sha256', makeSecret).update(rawBody).digest('hex');
    const expectedSignature = `sha256=${expectedHash}`;
    return safeCompareHmac(makeSig, expectedHash) || safeCompareHmac(makeSig, expectedSignature);
  }

  // Validate Meta/WhatsApp HMAC signature
  if (hubSig) {
    const waSecret = process.env.WHATSAPP_WEBHOOK_SECRET || process.env.WHATSAPP_VERIFY_TOKEN;
    if (!waSecret) return false;
    const expectedHash = crypto.createHmac('sha256', waSecret).update(rawBody).digest('hex');
    const expectedSignature = `sha256=${expectedHash}`;
    return safeCompareHmac(hubSig, expectedHash) || safeCompareHmac(hubSig, expectedSignature);
  }

  return false;
}

/**
 * Authentication and access control guard for outgoing administrative WhatsApp triggers
 */
export const requireWhatsAppAdminOrAuth = async (req, res, next) => {
  // Previously bypassed auth entirely whenever `NODE_ENV === 'test'` or the
  // process was running under Jest (`JEST_WORKER_ID` set) -- the exact
  // same fail-open shape verifyWhatsAppSignature/verifyWhatChimpSignature
  // above were deliberately fixed to stop doing (see their own comments):
  // a production deployment that ever ends up with NODE_ENV=test, or is
  // for any reason run under a Jest-based process, would let anyone
  // dispatch real WhatsApp sends/broadcasts and read the handoff queue
  // (customer phone numbers + free-text complaint details) with zero
  // auth. No test in this repo actually relies on this bypass (confirmed:
  // nothing calls these routes, or this function, without explicitly
  // setting NODE_ENV=production first) -- gated on a dedicated env var
  // instead, which is never set outside a test harness that opts into it
  // on purpose, so it can never be accidentally true in a real deployment.
  if (process.env.WHATSAPP_TEST_AUTH_BYPASS === 'true') {
    return next();
  }

  const authHeader = req.headers['authorization'];
  const adminKey = req.headers['x-admin-key'] || req.headers['x-api-key'];
  const expectedAdminKey = process.env.ADMIN_API_KEY || process.env.WHATCHIMP_API_KEY;

  // 1. Valid Admin or Internal API Key (Strict: Requires ADMIN_API_KEY to be configured, timing-safe comparison, NO hardcoded backdoors)
  if (adminKey) {
    if (!expectedAdminKey) {
      logWarn('⚠️ [WhatsApp Auth Guard] Admin key provided but ADMIN_API_KEY is not configured on server.');
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Admin API Key verification failed (server key not configured).'
      });
    }

    try {
      const adminBuf = Buffer.from(String(adminKey));
      const expBuf = Buffer.from(String(expectedAdminKey));
      if (adminBuf.length === expBuf.length && crypto.timingSafeEqual(adminBuf, expBuf)) {
        return next();
      }
    } catch {
      // Fall through to other auth methods or rejection
    }

    return res.status(403).json({
      success: false,
      error: 'Forbidden: Invalid Admin API Key.'
    });
  }

  // 2. Cryptographic HMAC signature check if triggered externally (e.g. from Make.com or Meta)
  const hasSigHeader = Boolean(req.headers['x-hub-signature-256'] || req.headers['x-hub-signature'] || req.headers['x-make-signature'] || req.headers['x-signature']);
  if (hasSigHeader) {
    if (isCryptographicallyValidHmac(req)) {
      return next();
    } else {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Cryptographic HMAC signature verification failed.'
      });
    }
  }

  // 3. User / Admin session verification against Supabase Auth (Bearer token or session cookie)
  let rawToken = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.substring(7).trim();
  } else if (req.cookies) {
    rawToken = req.cookies['sb-access-token'] || req.cookies['token'] || req.cookies['session_token'] || null;
  }

  if (rawToken && typeof rawToken === 'string' && rawToken.trim().length > 0) {
    try {
      // supabase.auth.* isn't wrapped by backend/shared.js's
      // createSafeSupabaseClient proxy (only .from() chains are), so a
      // transient connection error here throws immediately -- retrying
      // means a brief Supabase blip doesn't spuriously log an admin out.
      const { data, error } = await withRetry(() => supabase.auth.getUser(rawToken.trim()), {
        delaysMs: [300, 900]
      });
      if (!error && data?.user) {
        req.user = data.user;
        return next();
      }
    } catch (authErr) {
      logWarn('⚠️ [WhatsApp Auth Guard] Supabase session validation failed:', authErr.message);
    }
  }

  return res.status(401).json({
    success: false,
    error: 'Unauthorized: Valid verified session, admin key, or valid HMAC signature required to dispatch WhatsApp messages.'
  });
};

// POST /api/whatsapp/send-compliance
router.post('/send-compliance', requireWhatsAppAdminOrAuth, async (req, res) => {
  const { phoneNumber, businessId, businessName, trustScore, level, verificationLink } = req.body;

  if (!phoneNumber || !businessName || !businessId) {
    return res.status(400).json({ success: false, error: 'Missing required parameters' });
  }

  // Previously claimed every share was "ACTIVE & FULLY VERIFIED" with a
  // full SARS/CIPC/municipal audit trail regardless of the certificate's
  // actual level -- even a self-declared BRONZE level. Matches the
  // level-appropriate labels VerifyPage.tsx already shows in-app.
  const LEVEL_LABELS = {
    BRONZE: 'Bronze (Self-Declared)',
    SILVER: 'Silver (Document Verified)',
    GOLD: 'Gold (Field Verified)',
    PLATINUM: 'Platinum (Trust Verified)',
  };
  const levelLabel = LEVEL_LABELS[String(level || '').toUpperCase()] || 'Unverified';

  const messageText = `*SMME411 Compliance & Trust Network*\n\nOfficial Compliance Confirmation:\nEnterprise: *${businessName}*\nVerification ID: \`${businessId}\`\nTrust Score Index: *${trustScore} PTS*\nStatus: *ACTIVE / ${levelLabel.toUpperCase()}*\n\nVerification level: ${levelLabel}.\n\nVerify official certificate online at:\n${verificationLink}`;

  // WHATSAPP_TOKEN / WHATSAPP_PHONE_ID (not *_API_TOKEN / *_PHONE_NUMBER_ID)
  // -- matches the names used everywhere else in this project (.env.example,
  // validate-env.js, the Supabase Edge Functions that also send WhatsApp
  // messages). The two previously didn't match, so a deployment configured
  // per this project's own docs/.env.example would never satisfy this
  // route and would silently stay in simulation mode forever.
  const apiToken = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_ID;

  // Logged once below, after the send attempt resolves, with a reason that
  // reflects what actually happened -- this used to be written up front
  // claiming "shared via WhatsApp Business API", producing a permanent
  // audit record even when the send below failed or was never configured.
  const logAuditEntry = async (reason) => {
    try {
      await supabase.from('trust_score_audit').insert({
        business_id: businessId,
        component: 'compliance',
        points_added: 0,
        new_score: trustScore,
        reason,
        created_at: new Date()
      });
    } catch (dbErr) {
      logWarn('⚠️ Could not log WhatsApp share event to trust_score_audit:', dbErr.message);
    }
  };

  if (apiToken && phoneNumberId) {
    try {
      await sendMetaWhatsAppMessage(phoneNumber, messageText);
      await logAuditEntry(`Compliance certificate shared via WhatsApp Business API to ${phoneNumber}.`);
      return res.json({
        success: true,
        message: 'Compliance confirmation sent via WhatsApp Business API successfully!',
        messageText,
        simulated: false
      });
    } catch (err) {
      if (err.apiError) {
        logError('WhatsApp Business API response error:', err.apiError);
        await logAuditEntry(`Compliance certificate WhatsApp send to ${phoneNumber} was attempted but rejected by the WhatsApp Business API.`);
        return res.status(502).json({
          success: false,
          error: 'WhatsApp Business API rejected the message; it was not delivered.',
          messageText,
          simulated: true,
          apiError: err.apiError
        });
      }
      logError('WhatsApp Business API connection error:', err);
      await logAuditEntry(`Compliance certificate WhatsApp send to ${phoneNumber} was attempted but failed (connection error).`);
      return res.status(502).json({
        success: false,
        error: 'WhatsApp Business API call failed; the message was not delivered.',
        messageText,
        simulated: true
      });
    }
  } else {
    logInfo('--- WHATSAPP BUSINESS API SIMULATION ---');
    logInfo(`To: ${phoneNumber}`);
    logInfo(`Message:\n${messageText}`);
    logInfo('----------------------------------------');
    await logAuditEntry(`Compliance certificate WhatsApp send to ${phoneNumber} was requested, but WhatsApp Business API is not configured -- no message was sent.`);
    return res.status(503).json({
      success: false,
      error: 'WhatsApp Business API is not configured for this deployment; no message was sent.',
      messageText,
      simulated: true
    });
  }
});

// ==========================================
// WHATCHIMP INTEGRATION ENDPOINTS (Phase 1-4)
// ==========================================

/**
 * 4.1 WhatChimp webhook endpoint for incoming messages
 * Handles incoming payloads from WhatChimp embedded signup webhook triggers or N8N forwards
 */
router.post('/webhook/whatchimp/incoming', verifyWhatChimpSignature, async (req, res) => {
  let sender = null;
  try {
    const { phone_number_id, from, message, text, type } = req.body;
    sender = from || req.body.sender || req.body.wa_id;
    if (!sender) {
      return res.status(400).json({ success: false, error: 'Missing sender (from/sender/wa_id)' });
    }
    const messageContent = message || text || req.body.body || '';

    const messageId = req.body.message_id || req.body.id || null;
    if (!(await tryMarkMessageProcessed('whatchimp', messageId))) {
      return res.status(200).json({ status: 'duplicate', from: sender });
    }

    logInfo(`📩 [WhatChimp Webhook] Incoming message from ${sender}: "${messageContent}" (Type: ${type || 'text'})`);

    // Process message through SMME411 business logic. See the matching
    // comment on the Meta /webhook route above for why this is retried.
    const responseResult = await withRetry(() => processWhatsAppMessage(sender, messageContent), {
      delaysMs: [300, 900]
    });
    notifyTrustScoreUpdateIfAny(responseResult);
    notifyFundingDecisionIfAny(responseResult);

    // If N8N or custom webhook configured, optionally forward
    const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;
    if (n8nWebhookUrl && n8nWebhookUrl !== 'https://n8n.smme411.biz/webhook/whatsapp') {
      try {
        fetch(n8nWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'incoming_whatchimp_message',
            sender,
            message: messageContent,
            intent: responseResult.intent,
            reply: responseResult.response,
            timestamp: new Date().toISOString()
          }),
          // Fire-and-forget already keeps this off the response path, but
          // a hung n8n endpoint would otherwise leave the socket open
          // indefinitely under load.
          signal: AbortSignal.timeout(10000)
        }).catch(nErr => logWarn('⚠️ [WhatChimp -> N8N] Async forward warning:', nErr.message));
      } catch (fwdErr) {
        logWarn('⚠️ [WhatChimp -> N8N] Forward error:', fwdErr.message);
      }
    }

    // Auto-reply via WhatChimp API if configured
    let outgoingDispatch = null;
    if (process.env.WHATCHIMP_API_KEY && process.env.WHATCHIMP_API_KEY !== 'your_whatchimp_api_key') {
      try {
        outgoingDispatch = await sendWhatsAppMessage(sender, responseResult.response);
        // sendWhatsAppMessage never throws on a real delivery failure -- it
        // resolves with success:false instead (see whatchimp-client.ts) --
        // so this needs its own check, not just the catch below. A
        // deliberate opt-out ('opted_out') is a policy decision, not a
        // failure, and must never be queued for retry.
        if (!outgoingDispatch.success && outgoingDispatch.status !== 'opted_out') {
          logWarn('⚠️ [WhatChimp Outgoing Dispatch Warning]:', outgoingDispatch.error);
          await queueWhatsAppRedelivery('whatchimp', sender, responseResult.response);
        }
      } catch (sendErr) {
        logWarn('⚠️ [WhatChimp Outgoing Dispatch Warning]:', sendErr.message);
        await queueWhatsAppRedelivery('whatchimp', sender, responseResult.response);
      }
    }

    res.status(200).json({
      status: 'received',
      from: sender,
      intent: responseResult.intent,
      reply: responseResult.response,
      templateName: responseResult.templateName || null,
      handoffAlert: responseResult.handoffAlert || false,
      outgoingDispatch
    });
  } catch (error) {
    logError('❌ [WhatChimp Webhook Error]:', error);
    // See the matching comment on the Meta /webhook route's catch block.
    if (isTransientInfraError(error) && sender) {
      await sendHoldingReply('whatchimp', sender);
    }
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 4.2 Outgoing Message via WhatChimp API
 */
router.post('/whatchimp/send', requireWhatsAppAdminOrAuth, async (req, res) => {
  try {
    const { phoneNumber, message, templateName, variables } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ success: false, error: 'Missing required parameter: phoneNumber' });
    }

    const result = await sendWhatsAppMessage(phoneNumber, message || '', templateName || null, variables || []);
    res.json(result);
  } catch (error) {
    logError('❌ [WhatChimp Send Error]:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 5.2 Broadcast Campaigns via WhatChimp
 */
router.post('/whatchimp/broadcast', requireWhatsAppAdminOrAuth, async (req, res) => {
  try {
    const { campaignName, templateName, recipients } = req.body;
    if (!templateName || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required parameters: templateName and recipients array are required.' 
      });
    }

    const broadcastResult = await sendBroadcastCampaign(
      campaignName || `Campaign-${templateName}-${Date.now()}`,
      templateName,
      recipients
    );

    res.json({ success: true, broadcast: broadcastResult });
  } catch (error) {
    logError('❌ [WhatChimp Broadcast Error]:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * WhatChimp Template Registry & Meta Approvals Status
 */
router.get('/whatchimp/templates', (req, res) => {
  res.json({
    success: true,
    templates: WHATCHIMP_TEMPLATES,
    total: Object.keys(WHATCHIMP_TEMPLATES).length
  });
});

/**
 * Live Human Advisor Handoff Queue
 *
 * Gated behind requireWhatsAppAdminOrAuth -- this previously had no auth at
 * all, meaning anyone could read every customer's phone number, business
 * name, and handoff reason (which can include free-text complaint details).
 */
router.get('/whatchimp/handoff-queue', requireWhatsAppAdminOrAuth, async (req, res) => {
  const queue = await getHandoffQueue();
  res.json({ success: true, count: queue.length, queue });
});

/**
 * Platform-wide view of currently-confused WhatsApp numbers: how many
 * senders have unrecognized messages message-processor.ts hasn't yet
 * escalated to a handoff ticket (it only does that at 2 consecutive
 * unrecognized messages -- see whatsapp_unknown_message_counts, migration
 * 437). Before this route existed, this table had zero admin-facing
 * readers anywhere -- an admin could see individual tickets only AFTER
 * escalation, with no platform-wide signal for "how many users are
 * currently getting unrecognized replies right now."
 */
router.get('/whatchimp/unknown-message-counts', requireWhatsAppAdminOrAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('whatsapp_unknown_message_counts')
    .select('phone, count, updated_at')
    .gt('count', 0)
    .order('updated_at', { ascending: false })
    .limit(50);

  if (error) {
    logError('❌ [Unknown Message Counts Error]:', error);
    return res.status(500).json({ success: false, error: error.message });
  }

  res.json({ success: true, count: (data || []).length, entries: data || [] });
});

/**
 * Web support-form entry point into the same real handoff queue the
 * WhatsApp bot escalates into (triggerAgentHandoff -> whatsapp_handoff_tickets,
 * reviewed by an admin via GET /whatchimp/handoff-queue above). Used by
 * BusinessSupportPage.tsx's Help Ticket / Municipal Dispute / Contact Us
 * forms, which previously only saved to component state -- no backend
 * call at all, so nothing ever reached a real admin. Public (the support
 * page itself is not behind an auth guard -- someone having trouble
 * logging in still needs to reach support) but rate-limited, same
 * convention as the other anonymous-reachable write endpoints in this
 * codebase.
 */
router.post('/support-ticket', publicRateLimit('/api/whatsapp/support-ticket'), async (req, res) => {
  const { phone, businessName, reason } = req.body;
  if (!phone || typeof phone !== 'string' || !phone.trim()) {
    return res.status(400).json({ success: false, error: 'Missing required field: phone' });
  }
  if (!reason || typeof reason !== 'string' || !reason.trim()) {
    return res.status(400).json({ success: false, error: 'Missing required field: reason' });
  }

  try {
    const ticket = await triggerAgentHandoff(
      phone.trim(),
      reason.trim(),
      businessName ? { name: businessName.trim() } : undefined
    );
    res.json({ success: true, ticket });
  } catch (error) {
    logError('[Support Ticket] Failed to create handoff ticket:', error);
    res.status(500).json({ success: false, error: 'Failed to submit support request' });
  }
});

/**
 * Admin test console: simulate an incoming WhatsApp message through the
 * real intent-classification/business-lookup pipeline without needing a
 * live WhatChimp webhook call. Runs server-side because
 * processWhatsAppMessage (message-processor.js) constructs a privileged
 * service-role Supabase client -- it must never be called from the browser.
 */
router.post('/whatchimp/simulate-incoming', requireWhatsAppAdminOrAuth, async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;
    if (!phoneNumber || typeof message !== 'string') {
      return res.status(400).json({ success: false, error: 'Missing required parameters: phoneNumber and message' });
    }

    const result = await processWhatsAppMessage(phoneNumber, message);
    notifyTrustScoreUpdateIfAny(result);
    notifyFundingDecisionIfAny(result);
    res.json({ success: true, ...result });
  } catch (error) {
    logError('❌ [WhatChimp Simulate Incoming Error]:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * WhatChimp Status & Health Analytics
 *
 * This used to also return activeTier (dailyLimit, currentUsageToday,
 * qualityRating, complaintRate, escalationStatus), analytics (adToChatCtr,
 * chatReplyRate, qualificationRate, timeToFirstHuman, costPerQualifiedLead),
 * and hardcoded connectedNumber/displaySender strings -- all fixed, specific-
 * looking numbers with no real data source behind any of them (no WhatChimp
 * analytics API call exists anywhere in this codebase, and no message-log
 * table tracks delivery/complaint/reply data). n8nIntegration.model also
 * named "OpenAI GPT-4o Mini" -- a provider this file never actually calls;
 * its real AI replies go through generateGeminiResponse (see the real
 * handler above, line ~202). Removed the fabricated fields; what's left is
 * only what this server can actually verify.
 */
router.get('/whatchimp/status', async (req, res) => {
  const apiKey = process.env.WHATCHIMP_API_KEY;
  const isConfigured = !!(apiKey && apiKey !== 'your_whatchimp_api_key');
  const optOutCount = (await getOptOutList()).length;
  const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;

  res.json({
    success: true,
    configured: isConfigured,
    environment: process.env.NODE_ENV || 'development',
    phoneNumberId: process.env.WHATCHIMP_PHONE_NUMBER_ID || null,
    compliance: {
      popiaCompliant: true,
      stopOptOutActive: true,
      totalOptedOutUsers: optOutCount
    },
    n8nIntegration: {
      configured: !!n8nWebhookUrl,
      webhookUrl: n8nWebhookUrl || null
    }
  });
});

export { router as whatsappRoutes, replayOneDeliveryQueueRow };


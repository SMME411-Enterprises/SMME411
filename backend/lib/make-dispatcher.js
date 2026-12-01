// backend/lib/make-dispatcher.js
//
// The real outbound half of the Make.com event bridge (see
// supabase/migrations/462_make_integration.sql for why this exists).
// dispatchToMake() is called from a handful of real domain-event moments
// already elsewhere in this backend (trust tier changes, CIPC
// verification, funding decisions) -- it looks up which Make.com
// webhook URLs an admin has subscribed to that event type and POSTs a
// signed payload to each. One subscription failing never blocks another,
// matching the same best-effort, isolated-per-item pattern
// business-graph.js and rules-engine.ts already use for their own
// best-effort writes -- and this function never throws, so a Make.com
// outage can't break the real feature (trust score update, CIPC
// verification, funding decision) that triggered it.
import crypto from 'crypto';
import { logInfo, logWarn } from '../../src/lib/logger.js';
import { isUnsafeWebhookUrl } from './webhookAuth.js';

const DISPATCH_TIMEOUT_MS = 8000;

function signPayload(payload) {
  const secret = process.env.MAKE_WEBHOOK_SECRET;
  if (!secret) return null;
  const body = JSON.stringify(payload);
  const hash = crypto.createHmac('sha256', secret).update(body).digest('hex');
  return `sha256=${hash}`;
}

// Fire-and-forget from the caller's point of view -- awaited internally
// so delivery attempts are recorded before the function returns, but
// never rejects, so a caller like TrustScoreEngine.checkLevelUpgrade()
// doesn't need its own try/catch around this call.
export async function dispatchToMake(supabase, eventType, payload = {}, businessId = null) {
  try {
    const { data: subscriptions, error } = await supabase
      .from('make_event_subscriptions')
      .select('id, webhook_url')
      .eq('event_type', eventType)
      .eq('is_active', true);

    if (error) {
      logWarn('[Make Dispatcher] Could not load subscriptions', { eventType, error: error.message });
      return;
    }
    if (!subscriptions || subscriptions.length === 0) {
      return;
    }

    const body = {
      event_type: eventType,
      business_id: businessId,
      data: payload,
      dispatched_at: new Date().toISOString()
    };
    const signature = signPayload(body);

    await Promise.all(subscriptions.map((sub) => deliverOne(supabase, sub, eventType, businessId, body, signature)));
  } catch (err) {
    logWarn('[Make Dispatcher] Unexpected dispatch failure', { eventType, error: err?.message });
  }
}

async function deliverOne(supabase, subscription, eventType, businessId, body, signature) {
  let httpStatus = null;
  let success = false;
  let errorMessage = null;

  try {
    // webhook_url was checked at creation time (backend/routes/
    // automation.js), but DNS for its hostname can change between then
    // and now -- re-checking immediately before the actual fetch closes
    // that window. redirect: 'manual' stops a URL that passes this check
    // from 30x-ing the real request to a different, unchecked host.
    if (await isUnsafeWebhookUrl(subscription.webhook_url)) {
      throw new Error('webhook_url resolves to a private, loopback, or link-local address -- refusing to deliver');
    }

    const headers = { 'Content-Type': 'application/json' };
    if (signature) headers['X-SMME411-Signature'] = signature;

    const response = await fetch(subscription.webhook_url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      redirect: 'manual',
      signal: AbortSignal.timeout(DISPATCH_TIMEOUT_MS)
    });
    httpStatus = response.status;
    success = response.ok;
    if (!success) {
      errorMessage = response.type === 'opaqueredirect'
        ? 'Make.com webhook returned a redirect, which is not followed'
        : `Make.com webhook returned HTTP ${response.status}`;
    }
  } catch (err) {
    errorMessage = err?.message || 'Request failed';
  }

  if (success) {
    logInfo('[Make Dispatcher] Delivered event', { eventType, subscriptionId: subscription.id, httpStatus });
  } else {
    logWarn('[Make Dispatcher] Delivery failed', { eventType, subscriptionId: subscription.id, error: errorMessage });
  }

  try {
    await supabase.from('make_webhook_deliveries').insert({
      subscription_id: subscription.id,
      event_type: eventType,
      business_id: businessId,
      payload: body,
      success,
      http_status: httpStatus,
      error: errorMessage
    });
  } catch (e) {
    logWarn('[Make Dispatcher] Could not record delivery attempt', { error: e?.message });
  }
}

// Used by the admin "Send Test Event" action (backend/routes/automation.js)
// to verify a subscription's webhook_url actually works, without waiting
// for a real trust/CIPC/funding event to fire.
export async function sendTestEvent(supabase, subscriptionId) {
  const { data: subscription, error } = await supabase
    .from('make_event_subscriptions')
    .select('id, webhook_url, event_type')
    .eq('id', subscriptionId)
    .single();

  if (error || !subscription) {
    throw new Error('Subscription not found');
  }

  const body = {
    event_type: subscription.event_type,
    business_id: null,
    data: { test: true, note: 'Manual test event sent from the SMME411 admin dashboard.' },
    dispatched_at: new Date().toISOString()
  };
  const signature = signPayload(body);
  await deliverOne(supabase, subscription, subscription.event_type, null, body, signature);
}

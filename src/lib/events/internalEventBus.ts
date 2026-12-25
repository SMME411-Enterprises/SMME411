// src/lib/events/internalEventBus.ts
//
// A single, process-local pub/sub bus so features can react to what other
// features are doing without importing each other directly or threading
// one-off callback parameters through (the pattern backend/routes/
// whatsapp.js's notifyTrustScoreUpdateIfAny/notifyFundingDecisionIfAny
// already used -- this is that same idea, generalized and named, so new
// cross-feature coordination has one obvious place to go instead of a
// fifth bespoke notifier function).
//
// Deliberately NOT a replacement for:
// - backend/lib/make-dispatcher.js -- that's the external bridge to the
//   user's own Make.com scenarios; this bus never leaves the process.
// - supabase/migrations/508_whatsapp_delivery_retry_queue.sql -- that's
//   the durable, cross-restart record of a specific failed send; this bus
//   is fire-and-forget in-memory notification, gone on crash/restart.
// - audit_logs -- that's the permanent compliance-relevant ledger; this
//   bus is for live coordination between features running right now, not
//   a record of what happened.
//
// Same known limitation as src/lib/resilience/integrationHealth.ts: this
// app runs on 2 Fly.io machines, each with its own process and therefore
// its own independent bus. An event published on machine A is never seen
// by a subscriber running on machine B. Anything that genuinely needs
// cross-machine delivery belongs in Make.com or a durable queue/table
// instead -- this bus is for same-process, same-request-lifetime
// awareness (e.g. "did the integration I'm about to call just go down"),
// not a distributed message bus.
import { EventEmitter } from 'events';

// Each feature that wants others to react to it adds its own event shape
// here, rather than inventing a parallel ad hoc notifier function.
export interface InternalEventMap {
  // Published by TrustScoreEngine-driven flows (currently backend/routes/
  // whatsapp.js's WhatsApp flow) whenever a business's trust score
  // actually changes -- lets ANY feature react (not just the one email
  // notifier that used to be the only subscriber), e.g. a funder-facing
  // dashboard invalidating a cached snapshot, or an analytics feature
  // recording the transition.
  'trust_score_updated': {
    businessId: string;
    previousScore?: number;
    newScore: number;
    tier?: string;
    source: 'whatsapp' | 'web' | 'other';
  };
  // Published whenever FundingApplicationService.evaluateApplication
  // reaches a real decision (approve/refer/decline), from any channel.
  'funding_decision': {
    businessId: string;
    applicationId?: string;
    decision: string;
    amount?: number;
    source: 'whatsapp' | 'web' | 'other';
  };
  // Published by src/lib/resilience/integrationHealth.ts when a real
  // external integration flips from working to consistently failing (or
  // back). A feature that depends on the same integration can subscribe
  // instead of discovering the outage only when its own call fails.
  'integration_down': { key: string; at: string; error?: string };
  'integration_recovered': { key: string; at: string };
}

class InternalEventBus extends EventEmitter {
  publish<K extends keyof InternalEventMap>(event: K, payload: InternalEventMap[K]): void {
    this.emit(event, payload);
  }

  // Returns an unsubscribe function, so a subscriber in a short-lived
  // context (a single request, a test) can clean up after itself.
  subscribe<K extends keyof InternalEventMap>(
    event: K,
    handler: (payload: InternalEventMap[K]) => void
  ): () => void {
    this.on(event, handler as (...args: unknown[]) => void);
    return () => this.off(event, handler as (...args: unknown[]) => void);
  }
}

export const internalEventBus = new InternalEventBus();
// A publish/subscribe bus is meant to have many independent subscribers
// over the app's lifetime (health alerts, trust-score watchers, funding-
// decision watchers, future features) -- Node's default limit of 10
// listeners per event exists to catch leaked listeners in code that
// expects at most one or two, which doesn't apply here.
internalEventBus.setMaxListeners(50);

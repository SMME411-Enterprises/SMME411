// src/lib/events/subscribers.ts
//
// src/lib/events/EventBus.ts was a fully-built, real pub/sub
// implementation with zero subscribers registered anywhere in the app --
// "handlers" described inert code. These two are real, wired to
// infrastructure this app already has and already trusts: the metrics
// tracker (used elsewhere for real telemetry, src/lib/analytics/
// metricTracker.ts) and the shared structured logger every backend route
// already uses (src/lib/logger.ts, browser-safe per its own header).
import { eventBus, EventHandler } from './EventBus';
import { metricTracker } from '../analytics/metricTracker';
import { logInfo } from '../logger';

let registered = false;

// Matches the real event type strings EventTracker (src/lib/intelligence/
// event-tracker.ts) emits -- lowercase, snake_case, one per real tracked
// business action.
const CORE_EVENT_TYPES = [
  'business_registered', 'business_verified', 'certificate_earned',
  'funding_applied', 'funding_approved', 'funding_received',
  'invoice_created', 'invoice_paid', 'revenue_increased',
  'bank_account_connected', 'training_completed', 'employee_hired',
  'supplier_added', 'marketplace_sale', 'badge_earned', 'dna_calculated',
  'trust_score_improved', 'inventory_updated', 'jobs_created', 'referral_made'
];

const logHandler: EventHandler = (event) => {
  logInfo('[EventBus] domain event', {
    eventType: event.eventType,
    aggregateId: event.aggregateId,
    aggregateType: event.aggregateType
  });
};

const metricsHandler: EventHandler = (event) => {
  metricTracker.trackEvent(event.eventType, event.aggregateType, event.aggregateId);
};

export function registerCoreEventHandlers(): void {
  if (registered) return;
  registered = true;
  for (const eventType of CORE_EVENT_TYPES) {
    eventBus.subscribe(eventType, logHandler);
    eventBus.subscribe(eventType, metricsHandler);
  }
}

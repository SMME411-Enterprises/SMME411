// src/lib/events/EventBus.ts
//
// emit() used to unconditionally call
// this.paperclip.triggerAgent(event.eventType, event) for every single
// event (reachable live via AllEvents.ts's UnifiedEventStream.record()) --
// event.eventType is an arbitrary domain event name ('campaign_dispatched',
// 'business_registered', ...), never one of the real agent names
// DirectAgentExecutor actually has a prompt for (funding-advisor,
// compliance-advisor, ...), so this fired a real, billed Gemini call with
// a generic fallback prompt on every event, then discarded the result --
// nothing ever read it. Removed; subscribed handlers (the actual
// extension point) are unaffected.
import { DomainEvent, eventStore } from './EventStore';

export type EventHandler = (event: DomainEvent) => Promise<void> | void;

export class EventBus {
  private handlers: Map<string, EventHandler[]> = new Map();

  public subscribe(eventType: string, handler: EventHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
  }

  async emit(event: DomainEvent): Promise<void> {
    // 1. Store event
    await eventStore.append(event);

    // 2. Execute handlers
    const handlers = this.handlers.get(event.eventType) || [];
    await Promise.all(handlers.map(handler => {
      try {
        return Promise.resolve(handler(event));
      } catch (err) {
        console.error('Error executing event handler:', err);
      }
    }));

    console.log(`[EVENT] ${event.eventType} for business ${event.aggregateId}`);
  }
}

export const eventBus = new EventBus();

// src/lib/events/EventBus.ts

import { DomainEvent, eventStore } from './EventStore';
import { PaperclipOrchestrator } from '../agents/PaperclipOrchestrator';

export type EventHandler = (event: DomainEvent) => Promise<void> | void;

export class EventBus {
  private paperclip: PaperclipOrchestrator;
  private handlers: Map<string, EventHandler[]> = new Map();
  
  constructor() {
    this.paperclip = new PaperclipOrchestrator();
    this.paperclip.connect();
  }
  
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
    
    // 3. Trigger Paperclip agent
    await this.paperclip.triggerAgent(event.eventType, event);
    
    // 4. Log
    console.log(`[EVENT] ${event.eventType} for business ${event.aggregateId}`);
  }
}

export const eventBus = new EventBus();

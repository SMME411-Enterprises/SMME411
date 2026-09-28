// src/lib/events/EventStore.ts
//
// append() used to call updateMaterializedView(), which replayed this
// aggregate's events into a SECOND, competing trust-score computation
// (0-100 scale, starting at 45) and wrote it to `businesses.trustScore` --
// the wrong column (real column is trust_score, snake_case; see
// 402_fix_business_ownership.sql), so that write silently failed on
// every single call. TrustScoreEngine (src/lib/trust/TrustScoreEngine.ts)
// is already the one real trust-score system every other real module in
// this codebase reads from -- removed the shadow computation rather than
// fix its column name, which would have created two real, independently
// writable trust scores that could disagree.
import { supabase } from '../db/supabase';

export interface DomainEvent {
  id: string;
  aggregateId: string;
  aggregateType: 'business' | 'supplier' | 'funder';
  eventType: string;
  data: Record<string, any>;
  metadata: {
    userId: string;
    userRole: string;
    ipAddress: string;
    timestamp: string; // Serialized string for simple transport
    version: number;
  };
  version: number;
}

export class EventStore {
  
  async getLatestEvent(aggregateId: string): Promise<DomainEvent | null> {
    const events = await this.getEvents(aggregateId);
    if (events.length === 0) return null;
    return events[events.length - 1];
  }

  async append(event: Omit<DomainEvent, 'id' | 'version'>): Promise<void> {
    const latestEvent = await this.getLatestEvent(event.aggregateId);
    const version = (latestEvent?.version || 0) + 1;
    
    // Fallback uuid generator
    const uuid = `ev-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    
    const fullEvent: DomainEvent = {
      ...event,
      id: uuid,
      version,
      metadata: {
        ...event.metadata,
        version
      }
    };
    
    await supabase.from('event_store').insert(fullEvent);
  }

  async getEvents(aggregateId: string): Promise<DomainEvent[]> {
    const { data } = await supabase
      .from('event_store')
      .select('*')
      .eq('aggregateId', aggregateId)
      .order('version', { ascending: true });

    return data || [];
  }
}

export const eventStore = new EventStore();

// src/lib/events/EventStore.ts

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
    
    // Update materialized view
    await this.updateMaterializedView(event.aggregateId);
  }
  
  async getEvents(aggregateId: string): Promise<DomainEvent[]> {
    const { data } = await supabase
      .from('event_store')
      .select('*')
      .eq('aggregateId', aggregateId)
      .order('version', { ascending: true });
    
    return data || [];
  }
  
  async replayEvents(aggregateId: string): Promise<any> {
    const events = await this.getEvents(aggregateId);
    let state: any = {
      sales: [],
      compliance: {},
      fundingApplications: [],
      trustScore: 45 // start score
    };
    
    for (const event of events) {
      state = this.applyEvent(state, event);
    }
    
    return state;
  }
  
  private applyEvent(state: any, event: DomainEvent): any {
    const points = Number(event.data.points) || 0;
    switch (event.eventType) {
      case 'SALE_RECORDED':
        return {
          ...state,
          sales: [...(state.sales || []), event.data],
          trustScore: Math.min(100, (state.trustScore || 45) + points)
        };
      case 'COMPLIANCE_COMPLETED':
        return {
          ...state,
          compliance: { ...state.compliance, [event.data.type]: true },
          trustScore: Math.min(100, (state.trustScore || 45) + points)
        };
      case 'FUNDING_APPLIED':
        return {
          ...state,
          fundingApplications: [...(state.fundingApplications || []), event.data]
        };
      case 'SCORE_UPDATED':
        return {
          ...state,
          trustScore: Math.min(100, Math.max(0, event.data.newScore))
        };
      default:
        return state;
    }
  }

  private async updateMaterializedView(aggregateId: string): Promise<void> {
    const state = await this.replayEvents(aggregateId);
    if (state && typeof state.trustScore === 'number') {
      try {
        await supabase.from('businesses').update({
          trustScore: state.trustScore
        }).eq('id', aggregateId);
      } catch (err) {
        console.warn('Could not update business state from event stream:', err);
      }
    }
  }
}

export const eventStore = new EventStore();

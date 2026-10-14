// src/lib/events/AllEvents.ts
import { supabase } from '../db/supabase';

export const AllEvents = {
  // Business Events
  BUSINESS_REGISTERED: 'business_registered',
  BUSINESS_UPDATED: 'business_updated',
  BUSINESS_VERIFIED: 'business_verified',
  
  // Sales Events
  SALE_RECORDED: 'sale_recorded',
  SALE_UPDATED: 'sale_updated',
  SALE_DELETED: 'sale_deleted',
  
  // Funding Events
  FUNDING_APPLIED: 'funding_applied',
  FUNDING_APPROVED: 'funding_approved',
  FUNDING_REJECTED: 'funding_rejected',
  FUNDING_DISBURSED: 'funding_disbursed',
  FUNDING_REPAID: 'funding_repaid',
  FUNDING_DEFAULTED: 'funding_defaulted',
  
  // Compliance Events
  COMPLIANCE_COMPLETED: 'compliance_completed',
  COMPLIANCE_FAILED: 'compliance_failed',
  COMPLIANCE_EXPIRED: 'compliance_expired',
  COMPLIANCE_RENEWED: 'compliance_renewed',
  
  // Inventory Events
  INVENTORY_UPDATED: 'inventory_updated',
  STOCK_LOW: 'stock_low',
  STOCK_OUT: 'stock_out',
  STOCK_RESTOCKED: 'stock_restocked',
  
  // Score Events
  SCORE_UPDATED: 'score_updated',
  SCORE_MILESTONE: 'score_milestone',
  SCORE_TIER_UPGRADE: 'score_tier_upgrade',
  
  // User Events
  USER_LOGGED_IN: 'user_logged_in',
  USER_LOGGED_OUT: 'user_logged_out',
  USER_SIGNED_UP: 'user_signed_up',
  
  // Supplier Events
  SUPPLIER_ORDERED: 'supplier_ordered',
  SUPPLIER_DELIVERED: 'supplier_delivered',
  SUPPLIER_RATED: 'supplier_rated',
  
  // Notification Events
  NOTIFICATION_SENT: 'notification_sent',
  NOTIFICATION_OPENED: 'notification_opened',
  NOTIFICATION_CLICKED: 'notification_clicked'
};

export class UnifiedEventStream {
  
  private getAggregateType(aggregateId: string): string {
    if (aggregateId.startsWith('b-')) return 'business';
    if (aggregateId.startsWith('f-')) return 'funding';
    if (aggregateId.startsWith('usr-')) return 'user';
    if (aggregateId.startsWith('inv-')) return 'inventory';
    return 'generic';
  }

  async record(eventType: string, aggregateId: string, data: any, userId?: string): Promise<void> {
    const event = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `ev-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      event_type: eventType,
      aggregate_id: aggregateId,
      aggregate_type: this.getAggregateType(aggregateId),
      data,
      user_id: userId || 'usr-main-merchant',
      timestamp: new Date().toISOString()
    };
    
    // Save to the supabase LocalStorage simulator
    await supabase.from('unified_event_stream').insert(event);
    
    // Seed default notifications for real-time visibility in compliance/notifications hub
    await supabase.from('notifications').insert({
      title: `Event: ${eventType.replace('_', ' ').toUpperCase()}`,
      description: `${this.getAggregateType(aggregateId).toUpperCase()} action registered in system flow.`,
      type: 'info',
      time: 'Just now'
    });

    // Dynamic emit to EventBus to trigger Paperclip Agents
    try {
      const aggregateTypeRaw = this.getAggregateType(aggregateId);
      let aggType: 'business' | 'supplier' | 'funder' = 'business';
      if (aggregateTypeRaw === 'supplier') aggType = 'supplier';
      if (aggregateTypeRaw === 'funding') aggType = 'funder';

      const domainEvent = {
        id: event.id,
        aggregateId: event.aggregate_id,
        aggregateType: aggType,
        eventType: event.event_type,
        data: event.data || {},
        metadata: {
          userId: event.user_id,
          userRole: 'merchant',
          ipAddress: '127.0.0.1',
          timestamp: event.timestamp,
          version: 1
        },
        version: 1
      };

      const { eventBus } = await import('./EventBus');
      await eventBus.emit(domainEvent);
    } catch (busErr) {
      console.warn('EventBus dispatch fallback:', busErr);
    }
  }
  
  async getTimeline(aggregateId: string, limit?: number): Promise<any[]> {
    let query = supabase
      .from('unified_event_stream')
      .select('*')
      .eq('aggregate_id', aggregateId)
      .order('timestamp', { ascending: false });
    
    if (limit) {
      query = query.limit(limit);
    }
    
    const { data } = await query;

    // Used to seed and PERSIST 6 fabricated historical events (a fake
    // CIPC verification, a fake "Sefa micro-loans" R50,000 funding
    // application/approval/disbursement) into the real unified_event_stream
    // table for any business with no real event history -- writing
    // fabricated history into the database, not just displaying it.
    // Honestly empty when there's no real history yet.
    return data || [];
  }
}

export const eventStream = new UnifiedEventStream();

import { createSupabaseClient } from '../supabase/safeCreateClient';
import { TrustScoreEngine } from '../trust/TrustScoreEngine';
import { safeStorage as localStorage } from '../safeStorage';

export interface BusinessEvent {
  id?: string;
  businessId: string;
  tenantId?: string;
  eventType: string;
  eventName: string;
  eventCategory: string;
  eventData?: Record<string, any>;
  source?: 'web' | 'whatsapp' | 'api' | 'mobile' | 'system' | 'integration';
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  importanceScore?: number;
  isNoteworthy?: boolean;
  occurredAt?: Date;
  metadata?: Record<string, any>;
}

export interface EventAggregate {
  id: string;
  businessId: string;
  aggregateType: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  periodStart: Date;
  periodEnd: Date;
  totalEvents: number;
  uniqueEventTypes: number;
  engagementScore: number;
  growthScore: number;
  healthScore: number;
  momentumScore: number;
  eventSummary: Record<string, any>;
  categoryBreakdown: Record<string, any>;
}

export interface BusinessInsight {
  id: string;
  businessId: string;
  insightType: 'growth' | 'risk' | 'opportunity' | 'recommendation' | 'trend' | 'achievement' | 'warning' | 'milestone';
  title: string;
  description: string;
  impactScore: number;
  category: string;
  data: Record<string, any>;
  isDismissed: boolean;
  isActedUpon: boolean;
  createdAt: Date;
  expiresAt?: Date;
}

export interface BusinessMilestone {
  id: string;
  businessId: string;
  milestoneType: string;
  milestoneData: Record<string, any>;
  achievedAt: Date;
}

export class BusinessIntelligenceEngine {
  private supabase: any;
  private trustEngine: TrustScoreEngine;
  private readonly EVENT_WEIGHTS: Record<string, number> = {
    business_registered: 10,
    business_verified: 15,
    certificate_earned: 15,
    funding_approved: 20,
    funding_received: 25,
    invoice_paid: 8,
    revenue_increased: 10,
    bank_account_connected: 12,
    training_completed: 8,
    employee_hired: 8,
    marketplace_sale: 10
  };

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
    this.trustEngine = new TrustScoreEngine();
  }

  private getFallbackEvents(businessId: string, filters: any = {}): BusinessEvent[] {
    const key = `supabase_business_events`;
    let items = [];
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        items = JSON.parse(raw);
      } else {
        items = [
          {
            id: 'evt-1',
            business_id: businessId,
            event_name: 'CIPC Profile Synced',
            event_category: 'compliance',
            importance_score: 10,
            occurred_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'evt-2',
            business_id: businessId,
            event_name: 'Trust Score Audit Completed',
            event_category: 'trust',
            importance_score: 15,
            occurred_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'evt-3',
            business_id: businessId,
            event_name: 'Cooperative Buying Pool Joined',
            event_category: 'procure',
            importance_score: 12,
            occurred_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];
        localStorage.setItem(key, JSON.stringify(items));
      }
    } catch (e) {
      console.error(e);
    }

    let filtered = items.filter((item: any) => item.business_id === businessId);
    if (filters.category) {
      filtered = filtered.filter((item: any) => item.event_category === filters.category);
    }
    return filtered.map((row: any) => this.mapEvent(row));
  }

  private getFallbackAggregates(businessId: string, aggregateType: string = 'monthly'): EventAggregate[] {
    const key = `supabase_event_aggregates`;
    let items = [];
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        items = JSON.parse(raw);
      } else {
        items = [
          {
            id: 'agg-1',
            business_id: businessId,
            aggregate_type: 'monthly',
            period_start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            period_end: new Date().toISOString(),
            total_events: 52,
            unique_event_types: 4,
            engagement_score: 82,
            growth_score: 15,
            health_score: 88,
            momentum_score: 84,
            event_summary: {},
            category_breakdown: { compliance: 12, trust: 25, procure: 15 }
          },
          {
            id: 'agg-2',
            business_id: businessId,
            aggregate_type: 'monthly',
            period_start: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
            period_end: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            total_events: 40,
            unique_event_types: 3,
            engagement_score: 71,
            growth_score: 10,
            health_score: 80,
            momentum_score: 75,
            event_summary: {},
            category_breakdown: { compliance: 8, trust: 20, procure: 12 }
          },
          {
            id: 'agg-3',
            business_id: businessId,
            aggregate_type: 'monthly',
            period_start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
            period_end: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
            total_events: 32,
            unique_event_types: 2,
            engagement_score: 64,
            growth_score: 8,
            health_score: 72,
            momentum_score: 68,
            event_summary: {},
            category_breakdown: { compliance: 6, trust: 18, procure: 8 }
          }
        ];
        localStorage.setItem(key, JSON.stringify(items));
      }
    } catch (e) {
      console.error(e);
    }

    const filtered = items.filter((item: any) => item.business_id === businessId && item.aggregate_type === aggregateType);
    return filtered.map((row: any) => this.mapAggregate(row));
  }

  private getFallbackInsights(businessId: string, includeDismissed: boolean = false): BusinessInsight[] {
    const key = `supabase_business_insights`;
    let items = [];
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        items = JSON.parse(raw);
      } else {
        items = [
          {
            id: 'ins-1',
            business_id: businessId,
            insight_type: 'opportunity',
            title: 'Verify Bank Account Details',
            description: 'Verifying your bank account with SMME411 Trust Network unlocks automatic matching with 3 micro-funder panels.',
            impact_score: 88,
            category: 'finance',
            data: {},
            is_dismissed: false,
            is_acted_upon: false,
            created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'ins-2',
            business_id: businessId,
            insight_type: 'growth',
            title: 'Procurement Pool Optimization',
            description: 'We found a local township buying pool in Gugulethu for cooking oil and wholesale grain. Joining saves up to 18% on procurement costs.',
            impact_score: 92,
            category: 'procure',
            data: {},
            is_dismissed: false,
            is_acted_upon: false,
            created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'ins-3',
            business_id: businessId,
            insight_type: 'warning',
            title: 'Missing POPIA Compliance Notice',
            description: 'You haven\'t published your POPIA notice on your business profile. Add it now to stay compliant with local regulations.',
            impact_score: 75,
            category: 'compliance',
            data: {},
            is_dismissed: false,
            is_acted_upon: false,
            created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];
        localStorage.setItem(key, JSON.stringify(items));
      }
    } catch (e) {
      console.error(e);
    }

    let filtered = items.filter((item: any) => item.business_id === businessId);
    if (!includeDismissed) {
      filtered = filtered.filter((item: any) => !item.is_dismissed);
    }
    return filtered.map((row: any) => this.mapInsight(row));
  }

  private getFallbackMilestones(businessId: string): BusinessMilestone[] {
    const key = `supabase_business_milestones`;
    let items = [];
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        items = JSON.parse(raw);
      } else {
        items = [
          {
            id: 'ms-1',
            business_id: businessId,
            milestone_type: 'first_event',
            milestone_data: {
              name: 'First Event Tracked',
              description: 'You successfully connected and performed your first activity in the Intelligence Hub!'
            },
            achieved_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'ms-2',
            business_id: businessId,
            milestone_type: 'onboarding_complete',
            milestone_data: {
              name: 'Digital Passport Created',
              description: 'Completed basic profile set up and generated compliance index checklist.'
            },
            achieved_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];
        localStorage.setItem(key, JSON.stringify(items));
      }
    } catch (e) {
      console.error(e);
    }

    const filtered = items.filter((item: any) => item.business_id === businessId);
    return filtered.map((row: any) => this.mapMilestone(row));
  }

  private writeFallbackEvent(event: BusinessEvent, eventTypeObj: any): string {
    const key = `supabase_business_events`;
    let items = [];
    try {
      const raw = localStorage.getItem(key);
      if (raw) items = JSON.parse(raw);
    } catch (e) {}

    const id = `evt-${Date.now()}`;
    const newEvent = {
      id,
      business_id: event.businessId,
      tenant_id: event.tenantId || null,
      event_type_id: eventTypeObj?.id || null,
      event_name: event.eventName || event.eventType,
      event_category: event.eventCategory || eventTypeObj?.category || 'business',
      event_data: event.eventData || {},
      source: event.source || 'system',
      importance_score: event.importanceScore || 5,
      is_noteworthy: event.isNoteworthy || false,
      occurred_at: (event.occurredAt || new Date()).toISOString(),
      metadata: event.metadata || {}
    };

    items.unshift(newEvent);
    localStorage.setItem(key, JSON.stringify(items));
    return id;
  }

  private writeFallbackMilestone(businessId: string, milestoneType: string, data: Record<string, any>): void {
    const key = `supabase_business_milestones`;
    let items = [];
    try {
      const raw = localStorage.getItem(key);
      if (raw) items = JSON.parse(raw);
    } catch (e) {}

    const id = `ms-${Date.now()}`;
    const newMs = {
      id,
      business_id: businessId,
      milestone_type: milestoneType,
      milestone_data: data,
      achieved_at: new Date().toISOString()
    };

    items.unshift(newMs);
    localStorage.setItem(key, JSON.stringify(items));
  }

  private updateFallbackInsight(insightId: string, updates: Record<string, any>): void {
    const key = `supabase_business_insights`;
    let items: any[] = [];
    try {
      const raw = localStorage.getItem(key);
      if (raw) items = JSON.parse(raw);
    } catch (e) {}

    items = items.map((item) => {
      if (item.id === insightId) {
        return { ...item, ...updates, updated_at: new Date().toISOString() };
      }
      return item;
    });

    localStorage.setItem(key, JSON.stringify(items));
  }

  // Track an event - THE CORE METHOD
  async trackEvent(event: BusinessEvent): Promise<string> {
    try {
      let eventType: any = null;
      try {
        const { data, error } = await this.supabase
          .from('event_types')
          .select('*')
          .eq('code', event.eventType)
          .single();
        if (!error) {
          eventType = data;
        }
      } catch (err) {
        console.warn('Failed to fetch event types, using fallback logic');
      }

      const importanceScore = event.importanceScore || 
        (eventType ? this.EVENT_WEIGHTS[event.eventType] || 5 : 5);

      let eventId = '';
      try {
        const { data, error } = await this.supabase
          .from('business_events')
          .insert({
            business_id: event.businessId,
            tenant_id: event.tenantId || null,
            event_type_id: eventType?.id || null,
            event_name: event.eventName || event.eventType,
            event_category: event.eventCategory || eventType?.category || 'business',
            event_data: event.eventData || {},
            source: event.source || 'system',
            ip_address: event.ipAddress || null,
            user_agent: event.userAgent || null,
            session_id: event.sessionId || null,
            importance_score: importanceScore,
            is_noteworthy: event.isNoteworthy || importanceScore >= 10,
            occurred_at: event.occurredAt || new Date(),
            metadata: event.metadata || {}
          })
          .select()
          .single();

        if (error) {
          throw error;
        }
        eventId = data.id;
      } catch (insertErr) {
        console.warn('Failed to insert event to Supabase, writing to local fallback:', insertErr);
        eventId = this.writeFallbackEvent(event, eventType);
      }

      // Update trust score if event is significant
      if (importanceScore >= 10) {
        try {
          await this.updateTrustScoreFromEvent(event.businessId, event.eventType, importanceScore);
        } catch (trustErr) {
          console.warn('Failed to update trust score:', trustErr);
        }
      }

      console.log(`📊 Tracked event: ${event.eventName} for business ${event.businessId}`);
      
      // Post-event aggregates update and checks
      try {
        await this.checkAndGenerateMilestones(event.businessId);
      } catch (err) {
        console.error('Error updating milestone:', err);
      }

      return eventId;
    } catch (error) {
      console.error('Failed to track event:', error);
      return '';
    }
  }

  // Track multiple events in batch
  async trackEvents(events: BusinessEvent[]): Promise<string[]> {
    const results = await Promise.all(events.map(e => this.trackEvent(e)));
    return results.filter(id => id !== '');
  }

  // Get business events with filters
  async getEvents(
    businessId: string,
    filters: {
      eventType?: string;
      category?: string;
      fromDate?: Date;
      toDate?: Date;
      limit?: number;
      offset?: number;
      sortBy?: 'occurred_at' | 'importance_score';
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<BusinessEvent[]> {
    try {
      let query = this.supabase
        .from('business_events')
        .select('*, event_types(code, name, category, icon)')
        .eq('business_id', businessId);

      if (filters.eventType) {
        query = query.eq('event_type_id', filters.eventType);
      }
      if (filters.category) {
        query = query.eq('event_category', filters.category);
      }
      if (filters.fromDate) {
        query = query.gte('occurred_at', filters.fromDate.toISOString());
      }
      if (filters.toDate) {
        query = query.lte('occurred_at', filters.toDate.toISOString());
      }

      const sortBy = filters.sortBy || 'occurred_at';
      const sortOrder = filters.sortOrder || 'desc';
      query = query.order(sortBy, { ascending: sortOrder === 'asc' });

      if (filters.limit) {
        query = query.limit(filters.limit);
      }
      if (filters.offset) {
        query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
      }

      const { data, error } = await query;

      if (error) {
        console.warn('Failed to get events from Supabase, using local fallback:', error);
        return this.getFallbackEvents(businessId, filters);
      }

      return (data || []).map((row: any) => this.mapEvent(row));
    } catch (err) {
      console.warn('Supabase fetch error for events, falling back to local simulation:', err);
      return this.getFallbackEvents(businessId, filters);
    }
  }

  // Get event aggregates
  async getAggregates(
    businessId: string,
    aggregateType: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' = 'monthly'
  ): Promise<EventAggregate[]> {
    try {
      const { data, error } = await this.supabase
        .from('event_aggregates')
        .select('*')
        .eq('business_id', businessId)
        .eq('aggregate_type', aggregateType)
        .order('period_start', { ascending: false })
        .limit(12);

      if (error) {
        console.warn('Failed to get aggregates, using local fallback:', error);
        return this.getFallbackAggregates(businessId, aggregateType);
      }

      return (data || []).map((row: any) => this.mapAggregate(row));
    } catch (err) {
      console.warn('Supabase fetch error for aggregates, falling back to local simulation:', err);
      return this.getFallbackAggregates(businessId, aggregateType);
    }
  }

  // Get business insights
  async getInsights(
    businessId: string,
    includeDismissed: boolean = false
  ): Promise<BusinessInsight[]> {
    try {
      let query = this.supabase
        .from('business_insights')
        .select('*')
        .eq('business_id', businessId)
        .order('impact_score', { ascending: false });

      if (!includeDismissed) {
        query = query.eq('is_dismissed', false);
      }

      const { data, error } = await query;

      if (error) {
        console.warn('Failed to get insights, using local fallback:', error);
        return this.getFallbackInsights(businessId, includeDismissed);
      }

      return (data || []).map((row: any) => this.mapInsight(row));
    } catch (err) {
      console.warn('Supabase fetch error for insights, falling back to local simulation:', err);
      return this.getFallbackInsights(businessId, includeDismissed);
    }
  }

  // Get business milestones
  async getMilestones(businessId: string): Promise<BusinessMilestone[]> {
    try {
      const { data, error } = await this.supabase
        .from('business_milestones')
        .select('*')
        .eq('business_id', businessId)
        .order('achieved_at', { ascending: false });

      if (error) {
        console.warn('Failed to get milestones, using local fallback:', error);
        return this.getFallbackMilestones(businessId);
      }

      return (data || []).map((row: any) => this.mapMilestone(row));
    } catch (err) {
      console.warn('Supabase fetch error for milestones, falling back to local simulation:', err);
      return this.getFallbackMilestones(businessId);
    }
  }

  // Get business intelligence summary
  async getIntelligenceSummary(businessId: string): Promise<any> {
    const [events, aggregates, insights, milestones] = await Promise.all([
      this.getEvents(businessId, { limit: 10 }),
      this.getAggregates(businessId),
      this.getInsights(businessId),
      this.getMilestones(businessId)
    ]);

    // Calculate engagement score
    const engagementScore = this.calculateEngagementScore(aggregates);
    const growthScore = this.calculateGrowthScore(aggregates);
    const healthScore = this.calculateHealthScore(events, aggregates);

    return {
      businessId,
      summary: {
        totalEvents: aggregates.reduce((sum, a) => sum + (a.totalEvents || 0), 0),
        uniqueEventTypes: aggregates.reduce((sum, a) => sum + (a.uniqueEventTypes || 0), 0),
        engagementScore,
        growthScore,
        healthScore,
        lastEventAt: events.length > 0 ? events[0].occurredAt : null,
        totalMilestones: milestones.length
      },
      recentEvents: events.slice(0, 5),
      topInsights: insights.slice(0, 5),
      milestones: milestones.slice(0, 10),
      trends: this.calculateTrends(aggregates)
    };
  }

  // Calculate engagement score
  private calculateEngagementScore(aggregates: EventAggregate[]): number {
    if (aggregates.length === 0) return 0;

    const recent = aggregates.slice(0, 3);
    const avgEvents = recent.reduce((sum, a) => sum + a.totalEvents, 0) / recent.length;
    
    // Score based on average daily/monthly events
    if (avgEvents >= 30) return 90;
    if (avgEvents >= 20) return 75;
    if (avgEvents >= 10) return 60;
    if (avgEvents >= 5) return 40;
    if (avgEvents >= 1) return 20;
    return 10;
  }

  // Calculate growth score
  private calculateGrowthScore(aggregates: EventAggregate[]): number {
    if (aggregates.length < 2) return 50;

    const current = aggregates[0];
    const previous = aggregates[1];

    const growth = previous.totalEvents > 0 
      ? ((current.totalEvents - previous.totalEvents) / previous.totalEvents) * 100
      : 0;

    if (growth > 50) return 90;
    if (growth > 30) return 75;
    if (growth > 10) return 60;
    if (growth > 0) return 45;
    if (growth > -20) return 30;
    return 15;
  }

  // Calculate health score
  private calculateHealthScore(events: BusinessEvent[], aggregates: EventAggregate[]): number {
    const hasEvents = events.length > 0;
    const hasSignificantEvents = events.some(e => (e.importanceScore || 0) >= 15);
    const hasMilestones = aggregates.some(a => a.totalEvents > 0);

    let score = 0;
    if (hasEvents) score += 30;
    if (hasSignificantEvents) score += 30;
    if (hasMilestones) score += 20;
    if (events.length >= 10) score += 20;

    return Math.min(score, 100);
  }

  // Calculate trends
  private calculateTrends(aggregates: EventAggregate[]): any {
    if (aggregates.length < 3) return {};

    const recent = aggregates.slice(0, 6);
    const trend = recent.map((a) => ({
      period: a.periodStart,
      totalEvents: a.totalEvents,
      engagementScore: a.engagementScore,
      growthScore: a.growthScore
    }));

    return {
      direction: trend.length > 1 && trend[0].totalEvents > trend[trend.length - 1].totalEvents 
        ? 'increasing' 
        : 'decreasing',
      data: trend
    };
  }

  // Update trust score from significant events
  private async updateTrustScoreFromEvent(
    businessId: string,
    eventType: string,
    importanceScore: number
  ): Promise<void> {
    // Map event types to trust components
    const componentMap: Record<string, string> = {
      business_verified: 'businessVerification',
      certificate_earned: 'certification',
      funding_approved: 'fundingReadiness',
      funding_received: 'fundingReadiness',
      bank_account_connected: 'bankingVerification',
      compliance_verified: 'compliance'
    };

    const component = componentMap[eventType];
    if (!component) return;

    // Add points to trust score
    const points = Math.round(importanceScore * 0.5);
    await this.trustEngine.addPoints(
      businessId,
      component as any,
      points,
      `Event: ${eventType}`
    );
  }

  // Dismiss an insight
  async dismissInsight(insightId: string): Promise<void> {
    try {
      await this.supabase
        .from('business_insights')
        .update({
          is_dismissed: true,
          updated_at: new Date()
        })
        .eq('id', insightId);
    } catch (err) {
      console.warn('Failed to dismiss insight in Supabase, updating locally:', err);
      this.updateFallbackInsight(insightId, { is_dismissed: true });
    }
  }

  // Mark insight as acted upon
  async actOnInsight(insightId: string): Promise<void> {
    try {
      await this.supabase
        .from('business_insights')
        .update({
          is_acted_upon: true,
          updated_at: new Date()
        })
        .eq('id', insightId);
    } catch (err) {
      console.warn('Failed to mark insight as acted upon in Supabase, updating locally:', err);
      this.updateFallbackInsight(insightId, { is_acted_upon: true });
    }
  }

  // Generate business milestones automatically
  private async checkAndGenerateMilestones(businessId: string): Promise<void> {
    try {
      // Check for first event
      let events: any[] = [];
      try {
        const { data } = await this.supabase
          .from('business_events')
          .select('id')
          .eq('business_id', businessId)
          .limit(1);
        events = data || [];
      } catch (err) {
        events = this.getFallbackEvents(businessId);
      }

      if (events && events.length === 1) {
        await this.createMilestone(businessId, 'first_event', {
          name: 'First Action Taken',
          description: 'You\'ve taken your first action on SMME411!'
        });
      }

      // Check for certificate milestones
      let certificates: any[] = [];
      try {
        const { data } = await this.supabase
          .from('certificates')
          .select('level')
          .eq('business_id', businessId)
          .eq('status', 'ACTIVE');
        certificates = data || [];
      } catch (err) {}

      if (certificates && certificates.length > 0) {
        await this.createMilestone(businessId, 'first_certificate', {
          name: 'First Certificate Earned',
          level: certificates[0].level
        });
      }

      // Check for funding milestones
      let funding: any[] = [];
      try {
        const { data } = await this.supabase
          .from('funding_applications')
          .select('status')
          .eq('business_id', businessId)
          .eq('status', 'approved');
        funding = data || [];
      } catch (err) {}

      if (funding && funding.length > 0) {
        await this.createMilestone(businessId, 'first_funding', {
          name: 'First Funding Approved',
          description: 'Congratulations on securing funding!'
        });
      }
    } catch (error) {
      console.warn('Failed checkAndGenerateMilestones, ignoring gracefully:', error);
    }
  }

  private async createMilestone(
    businessId: string,
    milestoneType: string,
    data: Record<string, any>
  ): Promise<void> {
    try {
      const { error } = await this.supabase
        .from('business_milestones')
        .insert({
          business_id: businessId,
          milestone_type: milestoneType,
          milestone_data: data,
          achieved_at: new Date()
        });

      if (error) {
        throw error;
      }
    } catch (err) {
      console.warn('Failed to insert milestone to Supabase, writing locally:', err);
      this.writeFallbackMilestone(businessId, milestoneType, data);
    }
  }

  // Mapper methods
  private mapEvent(data: any): BusinessEvent {
    return {
      id: data.id,
      businessId: data.business_id,
      tenantId: data.tenant_id,
      eventType: data.event_types?.code || data.event_type_id,
      eventName: data.event_name,
      eventCategory: data.event_category,
      eventData: data.event_data,
      source: data.source,
      ipAddress: data.ip_address,
      userAgent: data.user_agent,
      sessionId: data.session_id,
      importanceScore: data.importance_score,
      isNoteworthy: data.is_noteworthy,
      occurredAt: data.occurred_at ? new Date(data.occurred_at) : undefined,
      metadata: data.metadata
    };
  }

  private mapAggregate(data: any): EventAggregate {
    return {
      id: data.id,
      businessId: data.business_id,
      aggregateType: data.aggregate_type,
      periodStart: data.period_start ? new Date(data.period_start) : new Date(),
      periodEnd: data.period_end ? new Date(data.period_end) : new Date(),
      totalEvents: data.total_events,
      uniqueEventTypes: data.unique_event_types,
      engagementScore: data.engagement_score || 0,
      growthScore: data.growth_score || 0,
      healthScore: data.health_score || 0,
      momentumScore: data.momentum_score || 0,
      eventSummary: data.event_summary || {},
      categoryBreakdown: data.category_breakdown || {}
    };
  }

  private mapInsight(data: any): BusinessInsight {
    return {
      id: data.id,
      businessId: data.business_id,
      insightType: data.insight_type,
      title: data.title,
      description: data.description,
      impactScore: data.impact_score,
      category: data.category,
      data: data.data || {},
      isDismissed: data.is_dismissed || false,
      isActedUpon: data.is_acted_upon || false,
      createdAt: data.created_at ? new Date(data.created_at) : new Date(),
      expiresAt: data.expires_at ? new Date(data.expires_at) : undefined
    };
  }

  private mapMilestone(data: any): BusinessMilestone {
    return {
      id: data.id,
      businessId: data.business_id,
      milestoneType: data.milestone_type,
      milestoneData: data.milestone_data || {},
      achievedAt: data.achieved_at ? new Date(data.achieved_at) : new Date()
    };
  }
}

let intelligenceInstance: BusinessIntelligenceEngine | null = null;

export function getBusinessIntelligenceEngine(): BusinessIntelligenceEngine {
  if (!intelligenceInstance) {
    intelligenceInstance = new BusinessIntelligenceEngine();
  }
  return intelligenceInstance;
}

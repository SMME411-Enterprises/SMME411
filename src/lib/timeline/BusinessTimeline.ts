// src/lib/timeline/BusinessTimeline.ts
//
// This used to define its own local EventBus class, name-colliding with
// the real one at src/lib/events/EventBus.ts and never actually receiving
// anything from it (different class instance, and its handlers below
// subscribed to uppercase topic strings -- 'BUSINESS_REGISTERED' etc --
// that never matched the real lowercase event-type strings EventTracker
// actually emits). Now imports the real bus and subscribes to the real
// event-type strings.
import { supabase } from '../db/supabase';
import { eventBus } from '../events/EventBus';

export interface TimelineEvent {
  id: string;
  businessId: string;
  type: 'milestone' | 'achievement' | 'action' | 'alert';
  title: string;
  description: string;
  date: Date;
  metadata: Record<string, any>;
  scoreImpact?: number;
}

export class BusinessTimeline {
  
  async addEvent(businessId: string, event: Omit<TimelineEvent, 'id' | 'date' | 'businessId'>): Promise<void> {
    const timelineEvent: TimelineEvent = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `tb-${Date.now()}-${Math.floor(Math.random() * 1000000)}`,
      businessId,
      ...event,
      date: new Date()
    };
    
    try {
      await supabase.from('business_timeline').insert({
        ...timelineEvent,
        date: timelineEvent.date.toISOString() // stringify for JSON persistence
      });
    } catch (e) {
      console.warn('Error inserting to business_timeline:', e);
    }
    
    // Check if event triggers any milestones
    await this.checkMilestones(businessId);
  }
  
  async getTimeline(businessId: string): Promise<TimelineEvent[]> {
    try {
      const { data } = await supabase
        .from('business_timeline')
        .select('*')
        .eq('business_id', businessId);
      
      const list = data || [];
      // No fabricated default timeline -- this used to seed and return a
      // fixed "CIPC Enterprise Permit Granted (CCT-991A8)" / "Sovereign
      // DNA(tm) Grade AA" timeline for one hardcoded demo business id, and
      // return the SAME fake timeline for ANY business on any real query
      // error (the catch below). An empty real timeline is the honest
      // result when there's no real business_timeline history yet.
      return list.map((item: any) => ({
        ...item,
        date: new Date(item.date)
      })).sort((a: any, b: any) => b.date.getTime() - a.date.getTime());
    } catch (e) {
      return [];
    }
  }

  async generateVisualTimeline(businessId: string): Promise<string> {
    const events = await this.getTimeline(businessId);
    
    // Generate Mermaid timeline for visualization
    let mermaid = `timeline\n    title Business Journey\n`;
    
    for (const event of events.slice(0, 10)) {
      const date = event.date.toLocaleDateString();
      // sanitize punctuation from sections to prevent mermaid parser errors
      const sanitizedTitle = event.title.replace(/[:"']/g, '');
      const sanitizedDesc = event.description.replace(/[:"']/g, '');
      mermaid += `    section ${date}\n`;
      mermaid += `        ${sanitizedTitle} : ${sanitizedDesc}\n`;
    }
    
    return mermaid;
  }

  private async checkMilestones(businessId: string): Promise<void> {
    // Check points milestone or referrals count
    console.log(`Checking automated milestones for business ${businessId}`);
  }
}

export const timeline = new BusinessTimeline();

// Automated timeline events -- subscribed to the real event bus's real
// lowercase event-type strings (src/lib/intelligence/event-tracker.ts),
// not the uppercase topics ('BUSINESS_REGISTERED' etc) this used to
// subscribe to, which never matched anything any real emitter sent.
// event.aggregateId/event.data replace the old event.businessId/event.data
// shape -- this now receives real DomainEvent objects.
export class AutomatedTimeline {

  setupEventListeners(): void {
    // Business registered
    eventBus.subscribe('business_registered', async (event) => {
      await timeline.addEvent(event.aggregateId, {
        type: 'milestone',
        title: 'Business Registered',
        description: `Your business has been officially registered with CIPC`,
        metadata: { registrationNumber: event.data?.registrationNumber }
      });
    });

    // Marketplace sale -- no distinct "first sale" event type exists in
    // EventTracker's real catalog; this is the closest real equivalent.
    eventBus.subscribe('marketplace_sale', async (event) => {
      await timeline.addEvent(event.aggregateId, {
        type: 'milestone',
        title: 'Sale Recorded',
        description: `You recorded a sale of R ${event.data?.amount}`,
        metadata: { amount: event.data?.amount }
      });
    });

    // Trust Score milestones
    eventBus.subscribe('trust_score_improved', async (event) => {
      await timeline.addEvent(event.aggregateId, {
        type: 'achievement',
        title: `Trust Score ${event.data?.score} Reached!`,
        description: `Your business achieved a Trust Score of ${event.data?.score}`,
        metadata: { score: event.data?.score }
      });
    });

    // Funding approved
    eventBus.subscribe('funding_approved', async (event) => {
      await timeline.addEvent(event.aggregateId, {
        type: 'milestone',
        title: 'Funding Approved!',
        description: `Your loan of R ${event.data?.amount} has been approved`,
        metadata: { amount: event.data?.amount }
      });
    });
  }
}

export const automatedTimeline = new AutomatedTimeline();

// setupEventListeners() previously had zero callers anywhere -- defined,
// never invoked, so these handlers never actually ran. Registering once
// at module load makes them real.
automatedTimeline.setupEventListeners();

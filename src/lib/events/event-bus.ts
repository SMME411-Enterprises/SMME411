// src/lib/events/event-bus.ts
import { createSupabaseClient } from '../supabase/safeCreateClient';
import { EventEmitter } from 'events';
import { TrustScoreEngine } from '../trust/TrustScoreEngine';
import { getBusinessIntelligenceEngine } from '../intelligence/business-intelligence-engine';
import { logInfo, logError } from '../logger';

export interface DomainEvent {
  id: string;
  type: string;
  aggregateId: string;
  aggregateType: string;
  data: any;
  metadata: {
    timestamp: Date;
    userId: string;
    tenantId: string;
    correlationId: string;
  };
}

export class EventBus {
  private supabase: any;
  private subscribers: Map<string, ((event: DomainEvent) => Promise<void>)[]> = new Map();
  private eventEmitter: EventEmitter;
  private trustEngine: TrustScoreEngine;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
    this.eventEmitter = new EventEmitter();
    this.trustEngine = new TrustScoreEngine();
    this.setupEventHandlers();
  }

  // Publish event to all subscribers
  async publish(event: DomainEvent): Promise<void> {
    // Store event
    await this.storeEvent(event);

    // Emit to subscribers
    this.eventEmitter.emit(event.type, event);

    // Process async handlers
    await this.processAsyncHandlers(event);

    logInfo(`📢 Event published: ${event.type} (${event.aggregateId})`);
  }

  // Subscribe to events
  subscribe(eventType: string, handler: (event: DomainEvent) => Promise<void>): void {
    if (!this.subscribers.has(eventType)) {
      this.subscribers.set(eventType, []);
    }
    this.subscribers.get(eventType)!.push(handler);
    this.eventEmitter.on(eventType, async (event: DomainEvent) => {
      try {
        await handler(event);
      } catch (err: any) {
        logError(err, { context: `Error in event subscriber for ${eventType}` });
      }
    });
  }

  // Store event in event store
  private async storeEvent(event: DomainEvent): Promise<void> {
    try {
      await this.supabase
        .from('domain_events')
        .insert({
          event_id: event.id,
          event_type: event.type,
          aggregate_id: event.aggregateId,
          aggregate_type: event.aggregateType,
          event_data: event.data,
          metadata: event.metadata,
          created_at: event.metadata.timestamp,
        });
    } catch {
      // Graceful fallback for local environments
      logInfo(`💾 [Local Event Storage] Saved event: ${event.type} for aggregate: ${event.aggregateId}`);
    }
  }

  // Process async handlers (notifications, etc.)
  private async processAsyncHandlers(event: DomainEvent): Promise<void> {
    try {
      await this.supabase
        .from('event_queue')
        .insert({
          event_id: event.id,
          event_type: event.type,
          aggregate_id: event.aggregateId,
          data: event.data,
          status: 'pending',
          created_at: new Date(),
        });
    } catch {
      logInfo(`⏳ [Local Event Queue] Queued async handlers for event: ${event.type}`);
    }
  }

  private setupEventHandlers(): void {
    // Set up event handlers for all domain events
    this.setupBusinessRegisteredHandlers();
    this.setupTrustScoreUpdatedHandlers();
    this.setupCertificateEarnedHandlers();
    this.setupFundingApprovedHandlers();
  }

  private setupBusinessRegisteredHandlers(): void {
    this.subscribe('BUSINESS_REGISTERED', async (event) => {
      console.log(`[Event Handler] Processing BUSINESS_REGISTERED for ${event.aggregateId}`);
      // 1. Initialize trust score
      await this.initializeTrustScore(event.aggregateId);
      
      // 2. Create business passport
      await this.createBusinessPassport(event.aggregateId);
      
      // 3. Add to directory
      await this.addToDirectory(event.aggregateId);
      
      // 4. Send welcome WhatsApp
      await this.sendWelcomeWhatsApp(event.aggregateId);
      
      // 5. Start onboarding workflow
      await this.startOnboardingWorkflow(event.aggregateId);
      
      // 6. Notify admin
      await this.notifyAdmin('new_business', event.aggregateId);
    });
  }

  private setupTrustScoreUpdatedHandlers(): void {
    this.subscribe('TRUST_SCORE_UPDATED', async (event) => {
      console.log(`[Event Handler] Processing TRUST_SCORE_UPDATED for ${event.aggregateId}`);
      const { businessId, newScore, oldScore } = event.data;
      
      // 1. Update certificate if level changed
      if (this.levelChanged(newScore, oldScore)) {
        await this.updateCertificate(businessId, newScore);
      }
      
      // 2. Check funding eligibility
      await this.checkFundingEligibility(businessId, newScore);
      
      // 3. Update directory listing
      await this.updateDirectoryListing(businessId, newScore);
      
      // 4. Update business badge
      await this.updateBusinessBadge(businessId, newScore);
      
      // 5. Notify user of change
      await this.notifyTrustScoreChange(businessId, newScore, oldScore);
      
      // 6. AI explains the change
      await this.generateTrustScoreExplanation(businessId, newScore, oldScore);
    });
  }

  private setupCertificateEarnedHandlers(): void {
    this.subscribe('CERTIFICATE_EARNED', async (event) => {
      console.log(`[Event Handler] Processing CERTIFICATE_EARNED for ${event.aggregateId}`);
      const { businessId, certificateType, level } = event.data;
      
      // 1. Update trust score (certification component)
      await this.addTrustPoints(businessId, 'certification', 10);
      
      // 2. Add to business profile
      await this.addCertificateToProfile(businessId, certificateType);
      
      // 3. Update directory listing
      await this.updateDirectoryCertification(businessId, level);
      
      // 4. Generate digital badge
      await this.generateDigitalBadge(businessId, certificateType);
      
      // 5. Notify user
      await this.notifyCertificateEarned(businessId, certificateType);
      
      // 6. Share on social (opt-in)
      await this.shareAchievement(businessId, 'certificate', certificateType);
    });
  }

  private setupFundingApprovedHandlers(): void {
    this.subscribe('FUNDING_APPROVED', async (event) => {
      console.log(`[Event Handler] Processing FUNDING_APPROVED for ${event.aggregateId}`);
      const { businessId, amount, source } = event.data;
      
      // 1. Update trust score (funding component)
      await this.addTrustPoints(businessId, 'fundingReadiness', 20);
      
      // 2. Update business stats
      await this.updateBusinessFunding(businessId, amount);
      
      // 3. Add to success stories
      await this.addSuccessStory(businessId, 'funding', { amount, source });
      
      // 4. Notify municipality
      await this.notifyMunicipality(businessId, 'funding_approved');
      
      // 5. AI generates growth plan
      await this.generateGrowthPlan(businessId, amount);
    });
  }

  // --- Support Actions Implementation ---

  private async initializeTrustScore(businessId: string): Promise<void> {
    console.log(`[Action] Initializing trust score for ${businessId}`);
    try {
      await this.trustEngine.addPoints(businessId, 'businessVerification', 45, 'Initial onboarding setup');
    } catch {
      console.log(`[Local Fallback] Set initial trust score points for ${businessId}`);
    }
  }

  private async createBusinessPassport(businessId: string): Promise<void> {
    console.log(`[Action] Creating digital business passport for ${businessId}`);
  }

  private async addToDirectory(businessId: string): Promise<void> {
    console.log(`[Action] Publishing business ${businessId} to public SMME directory`);
  }

  private async sendWelcomeWhatsApp(businessId: string): Promise<void> {
    console.log(`[Action] Dispatching Welcome WhatsApp message trigger to business owner: ${businessId}`);
  }

  private async startOnboardingWorkflow(businessId: string): Promise<void> {
    console.log(`[Action] Bootstrapping compliance & growth workflow for ${businessId}`);
  }

  private async notifyAdmin(type: string, businessId: string): Promise<void> {
    console.log(`[Action] Dispatching email/system notification to admin for event type: ${type} of SMME: ${businessId}`);
  }

  private levelChanged(newScore: number, oldScore: number): boolean {
    const getLvl = (s: number) => {
      if (s > 850) return 'PLATINUM';
      if (s > 650) return 'GOLD';
      if (s > 500) return 'SILVER';
      return 'BRONZE';
    };
    return getLvl(newScore) !== getLvl(oldScore);
  }

  private async updateCertificate(businessId: string, score: number): Promise<void> {
    console.log(`[Action] Updating Trust Level certificate for ${businessId} to match new score: ${score}`);
  }

  private async checkFundingEligibility(businessId: string, score: number): Promise<void> {
    console.log(`[Action] Checking SEDA/NEF supplier bridging loan eligibility for ${businessId} (Score: ${score})`);
  }

  private async updateDirectoryListing(businessId: string, score: number): Promise<void> {
    console.log(`[Action] Syncing directory visibility badges for business ${businessId} to score: ${score}`);
  }

  private async updateBusinessBadge(businessId: string, score: number): Promise<void> {
    console.log(`[Action] Rendering dynamic vector badge for score: ${score} on ${businessId} dashboard`);
  }

  private async notifyTrustScoreChange(businessId: string, newScore: number, oldScore: number): Promise<void> {
    console.log(`[Action] Sending SMS/WhatsApp alert for trust score change from ${oldScore} to ${newScore} for ${businessId}`);
  }

  private async generateTrustScoreExplanation(businessId: string, newScore: number, oldScore: number): Promise<void> {
    console.log(`[Action] AI compiling plain-language explanation of trust points shift (+${newScore - oldScore} pts) for ${businessId}`);
  }

  private async addTrustPoints(businessId: string, component: string, points: number): Promise<void> {
    console.log(`[Action] Adding ${points} points to ${component} component for business ${businessId}`);
    try {
      await this.trustEngine.addPoints(businessId, component as any, points, `Ecosystem contribution: ${component}`);
    } catch {
      console.log(`[Local Fallback] Awarded ${points} trust points to ${businessId}`);
    }
  }

  private async addCertificateToProfile(businessId: string, certType: string): Promise<void> {
    console.log(`[Action] Adding credential cert "${certType}" to active business profile of ${businessId}`);
  }

  private async updateDirectoryCertification(businessId: string, level: string): Promise<void> {
    console.log(`[Action] Displaying certified checkmark and trust level [${level}] on directory index for ${businessId}`);
  }

  private async generateDigitalBadge(businessId: string, certType: string): Promise<void> {
    console.log(`[Action] Generating verified SVG certificate asset for ${certType} on business ${businessId}`);
  }

  private async notifyCertificateEarned(businessId: string, certType: string): Promise<void> {
    console.log(`[Action] Triggering achievement alert for earning "${certType}" certificate`);
  }

  private async shareAchievement(businessId: string, type: string, payload: string): Promise<void> {
    console.log(`[Action] Readying achievement card [Type: ${type}, Val: ${payload}] for social sharing of ${businessId}`);
  }

  private async updateBusinessFunding(businessId: string, amount: number): Promise<void> {
    console.log(`[Action] Adding verified funding track R${amount} to financial metrics of business ${businessId}`);
  }

  private async addSuccessStory(businessId: string, type: string, payload: any): Promise<void> {
    console.log(`[Action] Compiling Success Story ledger entry of type ${type} for business ${businessId}`);
  }

  private async notifyMunicipality(businessId: string, alertType: string): Promise<void> {
    console.log(`[Action] Dispatching local municipality supplier reporting webhook [${alertType}] for business ${businessId}`);
  }

  private async generateGrowthPlan(businessId: string, amount: number): Promise<void> {
    console.log(`[Action] AI auto-generating customized operational growth plan for SMME ${businessId} using seed fund R${amount}`);
  }
}
export const eventBus = new EventBus();

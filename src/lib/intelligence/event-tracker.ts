import { api } from '../api/APIClient';
import { eventBus } from '../events/EventBus';
import { registerCoreEventHandlers } from '../events/subscribers';
import type { DomainEvent } from '../events/EventStore';

// Real subscribers (logging + metrics) on the real event bus -- see
// src/lib/events/subscribers.ts. Registering here, once, means every
// track() call below reaches them.
registerCoreEventHandlers();

// Pre-defined event tracking functions for all major actions
export class EventTracker {
  static async trackBusinessRegistered(businessId: string, data?: any) {
    return this.track(businessId, 'business_registered', 'Business Registered', 'business', data);
  }

  static async trackBusinessVerified(businessId: string, data?: any) {
    return this.track(businessId, 'business_verified', 'Business Verified', 'business', data);
  }

  static async trackCertificateEarned(businessId: string, data?: any) {
    return this.track(businessId, 'certificate_earned', 'Certificate Earned', 'certification', data);
  }

  static async trackFundingApplied(businessId: string, data?: any) {
    return this.track(businessId, 'funding_applied', 'Funding Applied', 'funding', data);
  }

  static async trackFundingApproved(businessId: string, data?: any) {
    return this.track(businessId, 'funding_approved', 'Funding Approved', 'funding', data);
  }

  static async trackFundingReceived(businessId: string, data?: any) {
    return this.track(businessId, 'funding_received', 'Funding Received', 'funding', data);
  }

  static async trackInvoiceCreated(businessId: string, data?: any) {
    return this.track(businessId, 'invoice_created', 'Invoice Created', 'financial', data);
  }

  static async trackInvoicePaid(businessId: string, data?: any) {
    return this.track(businessId, 'invoice_paid', 'Invoice Paid', 'financial', data);
  }

  static async trackRevenueIncreased(businessId: string, data?: any) {
    return this.track(businessId, 'revenue_increased', 'Revenue Increased', 'financial', data);
  }

  static async trackBankAccountConnected(businessId: string, data?: any) {
    return this.track(businessId, 'bank_account_connected', 'Bank Account Connected', 'financial', data);
  }

  static async trackTrainingCompleted(businessId: string, data?: any) {
    return this.track(businessId, 'training_completed', 'Training Completed', 'training', data);
  }

  static async trackEmployeeHired(businessId: string, data?: any) {
    return this.track(businessId, 'employee_hired', 'Employee Hired', 'growth', data);
  }

  static async trackSupplierAdded(businessId: string, data?: any) {
    return this.track(businessId, 'supplier_added', 'Supplier Added', 'growth', data);
  }

  static async trackMarketplaceSale(businessId: string, data?: any) {
    return this.track(businessId, 'marketplace_sale', 'Marketplace Sale', 'growth', data);
  }

  static async trackBadgeEarned(businessId: string, data?: any) {
    return this.track(businessId, 'badge_earned', 'Badge Earned', 'certification', data);
  }

  static async trackDnaCalculated(businessId: string, data?: any) {
    return this.track(businessId, 'dna_calculated', 'Business DNA Calculated', 'intelligence', data);
  }

  static async trackTrustScoreImproved(businessId: string, data?: any) {
    return this.track(businessId, 'trust_score_improved', 'Trust Score Improved', 'trust', data);
  }

  static async trackInventoryUpdated(businessId: string, data?: any) {
    return this.track(businessId, 'inventory_updated', 'Inventory Updated', 'commerce', data);
  }

  static async trackJobsCreated(businessId: string, data?: any) {
    return this.track(businessId, 'jobs_created', 'Local Jobs Created', 'growth', data);
  }

  static async trackReferralMade(businessId: string, data?: any) {
    return this.track(businessId, 'referral_made', 'Referral Made', 'network', data);
  }

  static async trackFundingReferralClicked(businessId: string, data?: any) {
    return this.track(businessId, 'funding_referral_clicked', 'Funding Referral Clicked', 'funding', data);
  }

  public static async track(
    businessId: string,
    eventType: string,
    eventName: string,
    eventCategory: string,
    data?: any
  ): Promise<string> {
    // BusinessIntelligenceEngine constructs a privileged (service-role)
    // Supabase client and its own TrustScoreEngine, and can only run
    // server-side, so this goes through the existing POST /api/intelligence/events
    // route instead of instantiating it here.
    const response = await api.post<{ success: boolean; eventId: string }>('/intelligence/events', {
      businessId,
      eventType,
      eventName,
      eventCategory,
      eventData: data || {},
      source: 'web'
    });

    // Real event-bus emit alongside the real business_events write above --
    // previously nothing in the app ever triggered EventBus.emit(), so a
    // fully-built pub/sub implementation sat dead next to the one event
    // pipeline that actually ran. id/version are placeholders: EventStore.
    // append() recomputes both for real before the row is written.
    // userId/ipAddress aren't reliably knowable from this browser-side
    // call, so they're marked 'unknown' rather than guessed.
    try {
      const domainEvent: DomainEvent = {
        id: '',
        version: 1,
        aggregateId: businessId,
        aggregateType: 'business',
        eventType,
        data: { eventName, eventCategory, ...(data || {}) },
        metadata: {
          userId: 'unknown',
          userRole: 'unknown',
          ipAddress: 'unknown',
          timestamp: new Date().toISOString(),
          version: 1
        }
      };
      await eventBus.emit(domainEvent);
    } catch (e) {
      // Event-bus emit is additive telemetry; a failure here must never
      // break the real business_events write that already happened above.
      console.warn('[EventTracker] eventBus emit failed:', e);
    }

    return response.eventId;
  }
}

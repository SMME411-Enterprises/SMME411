// src/lib/events/BusinessProjection.ts

import { eventStore } from './EventStore';
import { TRUST_SCORE_BASELINE, clampTrustScore, isFundingReady } from '../score/trustScale';

export interface TimelineEvent {
  id: string;
  businessId: string;
  type: 'compliance' | 'sale' | 'financial' | 'general';
  title: string;
  description: string;
  date: string;
  metadata: any;
}

export interface FundingReadiness {
  trustScore: number;
  complianceCompleted: number;
  salesCount: number;
  ready: boolean;
  recommendedAmount: number;
}

export class BusinessProjection {
  
  async getTrustScore(businessId: string): Promise<number> {
    const events = await eventStore.getEvents(businessId);
    let score = TRUST_SCORE_BASELINE; // Start value
    
    for (const event of events) {
      if (event.eventType === 'SALE_RECORDED') {
        score += Number(event.data.points) || 0;
      }
      if (event.eventType === 'COMPLIANCE_COMPLETED') {
        score += Number(event.data.points) || 0;
      }
      if (event.eventType === 'SCORE_UPDATED') {
        score = Number(event.data.newScore) || score;
      }
    }
    
    return clampTrustScore(score);
  }
  
  async getBusinessTimeline(businessId: string): Promise<TimelineEvent[]> {
    const events = await eventStore.getEvents(businessId);
    
    const mapped: TimelineEvent[] = events.map(event => ({
      id: event.id,
      businessId: event.aggregateId,
      type: this.mapEventTypeToTimelineType(event.eventType),
      title: this.getEventTitle(event),
      description: this.getEventDescription(event),
      date: event.metadata.timestamp,
      metadata: event.data
    }));

    // Prepend default historic events if empty to keep timeline rich
    if (mapped.length === 0) {
      return [
        {
          id: 'hist-1',
          businessId,
          type: 'general',
          title: 'Charter Member Portal Active 🌐',
          description: 'Township spaza established on Kasi Connected Double Ledger with initial level.',
          date: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
          metadata: {}
        }
      ];
    }

    return mapped;
  }
  
  async getFundingReadiness(businessId: string): Promise<FundingReadiness> {
    const events = await eventStore.getEvents(businessId);
    let trustScore = TRUST_SCORE_BASELINE;
    let complianceCompleted = 0;
    let salesCount = 0;
    
    for (const event of events) {
      if (event.eventType === 'SALE_RECORDED') {
        salesCount++;
        trustScore += Number(event.data.points) || 0;
      }
      if (event.eventType === 'COMPLIANCE_COMPLETED') {
        complianceCompleted++;
        trustScore += Number(event.data.points) || 0;
      }
      if (event.eventType === 'SCORE_UPDATED') {
        trustScore = Number(event.data.newScore) || trustScore;
      }
    }
    
    trustScore = clampTrustScore(trustScore);
    const ready = isFundingReady(trustScore) && complianceCompleted >= 1;
    
    return {
      trustScore,
      complianceCompleted,
      salesCount,
      ready,
      recommendedAmount: ready ? trustScore * 30 : 0
    };
  }

  private mapEventTypeToTimelineType(eventType: string): 'compliance' | 'sale' | 'financial' | 'general' {
    switch (eventType) {
      case 'SALE_RECORDED': return 'sale';
      case 'COMPLIANCE_COMPLETED': return 'compliance';
      case 'FUNDING_APPLIED':
      case 'FUNDING_APPROVED': return 'financial';
      default: return 'general';
    }
  }

  private getEventTitle(event: any): string {
    switch (event.eventType) {
      case 'SALE_RECORDED': return 'Ledger Entry Logged 🏷️';
      case 'COMPLIANCE_COMPLETED': return 'Compliance Standard Achieved 🛡️';
      case 'FUNDING_APPLIED': return 'Enterprise Credit Review Launched 🏦';
      case 'FUNDING_APPROVED': return 'Microfinance Request Approved! 🎉';
      case 'SCORE_UPDATED': return 'Trust Score Mutation Audit 📊';
      default: return 'System Lifecycle Event';
    }
  }

  private getEventDescription(event: any): string {
    switch (event.eventType) {
      case 'SALE_RECORDED': return `Spaza logged a revenue ledger of R${event.data.amount} boosting security levels by +${event.data.points || 0} points.`;
      case 'COMPLIANCE_COMPLETED': return `Registered checklist criteria [${event.data.type || 'Standard'}] completed under NYDA/SEDA rules. Added +${event.data.points || 0} points.`;
      case 'FUNDING_APPLIED': return `Application filed to ${event.data.lender || 'SEFA'} requesting R${event.data.amount?.toLocaleString()} development capital.`;
      case 'FUNDING_APPROVED': return `Cooperative matching funder approved R${event.data.amount?.toLocaleString()} loan release.`;
      case 'SCORE_UPDATED': return `Trust reputation level updated from ${event.data.oldScore} to ${event.data.newScore} because of: "${event.data.reason}".`;
      default: return 'Internal state updated.';
    }
  }
}

export const businessProjection = new BusinessProjection();

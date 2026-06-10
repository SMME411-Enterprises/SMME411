// src/lib/events/BusinessEvents.ts

// Sale Events
export const SaleRecordedEvent = (businessId: string, userId: string, amount: number, points: number) => ({
  aggregateId: businessId,
  aggregateType: 'business' as const,
  eventType: 'SALE_RECORDED',
  data: { amount, points, recordedAt: new Date().toISOString() },
  metadata: { userId, userRole: 'business_owner', ipAddress: '127.0.0.1', timestamp: new Date().toISOString() }
});

// Compliance Events
export const ComplianceCompletedEvent = (businessId: string, userId: string, type: string, points: number) => ({
  aggregateId: businessId,
  aggregateType: 'business' as const,
  eventType: 'COMPLIANCE_COMPLETED',
  data: { type, points, completedAt: new Date().toISOString() },
  metadata: { userId, userRole: 'business_owner', ipAddress: '127.0.0.1', timestamp: new Date().toISOString() }
});

// Funding Events
export const FundingAppliedEvent = (businessId: string, userId: string, amount: number, lender: string) => ({
  aggregateId: businessId,
  aggregateType: 'business' as const,
  eventType: 'FUNDING_APPLIED',
  data: { amount, lender, appliedAt: new Date().toISOString() },
  metadata: { userId, userRole: 'business_owner', ipAddress: '127.0.0.1', timestamp: new Date().toISOString() }
});

export const FundingApprovedEvent = (businessId: string, userId: string, amount: number, lender: string) => ({
  aggregateId: businessId,
  aggregateType: 'business' as const,
  eventType: 'FUNDING_APPROVED',
  data: { amount, lender, approvedAt: new Date().toISOString() },
  metadata: { userId, userRole: 'funder', ipAddress: '127.0.0.1', timestamp: new Date().toISOString() }
});

// Score Events
export const ScoreUpdatedEvent = (businessId: string, userId: string, oldScore: number, newScore: number, reason: string) => ({
  aggregateId: businessId,
  aggregateType: 'business' as const,
  eventType: 'SCORE_UPDATED',
  data: { oldScore, newScore, reason },
  metadata: { userId, userRole: 'system', ipAddress: '127.0.0.1', timestamp: new Date().toISOString() }
});

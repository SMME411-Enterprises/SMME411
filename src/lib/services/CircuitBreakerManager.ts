// src/lib/services/CircuitBreakerManager.ts
/**
 * SMME411 Circuit Breaker & DLQ Panel -- DEMO / SIMULATION ONLY.
 * This class holds in-memory mock data only: it is not wired to any real
 * CIPC/SARS/DHA/Kazang/PayFast/WhatsApp integration, and "replaying" a
 * dead-letter item below only flips a local status flag -- no real
 * webhook call is made. Treat every status and DLQ entry here as sample
 * data for demonstrating the admin UI, not as a real operational signal.
 */

export interface CircuitBreakerStatus {
  serviceKey: 'CIPC_REGISTRY' | 'SARS_TAX_PIN' | 'DHA_BIOMETRICS' | 'LESAKA_VAS' | 'PAYFAST_GATEWAY' | 'WHATSAPP_CLOUD_API';
  serviceName: string;
  state: 'CLOSED' | 'HALF_OPEN' | 'OPEN';
  failureCount: number;
  successCount: number;
  lastFailureTime: string | null;
  lastSuccessTime: string | null;
  latencyMs: number;
  fallbackActive: boolean;
  cachedOracleRecordsCount: number;
  uptime24h: number;
}

export interface DeadLetterQueueItem {
  id: string;
  serviceKey: string;
  eventType: string;
  payload: Record<string, any>;
  errorMessage: string;
  failedAt: string;
  retryAttempts: number;
  status: 'pending_replay' | 'replayed_success' | 'abandoned';
}

class CircuitBreakerEngine {
  private breakers: Map<string, CircuitBreakerStatus> = new Map();
  private dlq: DeadLetterQueueItem[] = [];

  constructor() {
    this.initBreakers();
    this.initMockDLQ();
  }

  private initBreakers() {
    const services: CircuitBreakerStatus[] = [
      {
        serviceKey: 'CIPC_REGISTRY',
        serviceName: 'CIPC BizPortal Statutory Gateway',
        state: 'CLOSED',
        failureCount: 0,
        successCount: 1420,
        lastFailureTime: null,
        lastSuccessTime: new Date().toISOString(),
        latencyMs: 185,
        fallbackActive: false,
        cachedOracleRecordsCount: 18450,
        uptime24h: 99.94
      },
      {
        serviceKey: 'SARS_TAX_PIN',
        serviceName: 'SARS eFiling Compliance Oracle',
        state: 'CLOSED',
        failureCount: 0,
        successCount: 890,
        lastFailureTime: null,
        lastSuccessTime: new Date().toISOString(),
        latencyMs: 240,
        fallbackActive: false,
        cachedOracleRecordsCount: 9200,
        uptime24h: 99.88
      },
      {
        serviceKey: 'DHA_BIOMETRICS',
        serviceName: 'DHA Live Biometrics Identity Bus',
        state: 'CLOSED',
        failureCount: 1,
        successCount: 430,
        lastFailureTime: '2026-08-31T09:15:00Z',
        lastSuccessTime: new Date().toISOString(),
        latencyMs: 410,
        fallbackActive: false,
        cachedOracleRecordsCount: 4500,
        uptime24h: 99.75
      },
      {
        serviceKey: 'LESAKA_VAS',
        serviceName: 'Lesaka VAS Prepaid Gateway',
        state: 'CLOSED',
        failureCount: 0,
        successCount: 3120,
        lastFailureTime: null,
        lastSuccessTime: new Date().toISOString(),
        latencyMs: 95,
        fallbackActive: false,
        cachedOracleRecordsCount: 12000,
        uptime24h: 99.99
      },
      {
        serviceKey: 'PAYFAST_GATEWAY',
        serviceName: 'PayFast / Ozow Card Acquirer Hook',
        state: 'CLOSED',
        failureCount: 0,
        successCount: 2240,
        lastFailureTime: null,
        lastSuccessTime: new Date().toISOString(),
        latencyMs: 120,
        fallbackActive: false,
        cachedOracleRecordsCount: 8500,
        uptime24h: 100.00
      },
      {
        serviceKey: 'WHATSAPP_CLOUD_API',
        serviceName: 'WhatsApp Business Cloud API (Meta)',
        state: 'CLOSED',
        failureCount: 0,
        successCount: 5680,
        lastFailureTime: null,
        lastSuccessTime: new Date().toISOString(),
        latencyMs: 140,
        fallbackActive: false,
        cachedOracleRecordsCount: 25000,
        uptime24h: 99.98
      }
    ];

    services.forEach(s => this.breakers.set(s.serviceKey, s));
  }

  private initMockDLQ() {
    this.dlq = [
      {
        id: 'DLQ-2026-001',
        serviceKey: 'WHATSAPP_CLOUD_API',
        eventType: 'WHATSAPP_OUTBOUND_NOTIFICATION',
        payload: {
          recipientPhone: '+27821234567',
          template: 'daily_briefing_v2',
          merchantName: 'Sample Merchant'
        },
        errorMessage: 'Meta WhatsApp API 429 Rate Limit - temporarily throttled',
        failedAt: '2026-08-31T08:00:15Z',
        retryAttempts: 2,
        status: 'pending_replay'
      },
      {
        id: 'DLQ-2026-002',
        serviceKey: 'CIPC_REGISTRY',
        eventType: 'CIPC_DIRECTOR_AMENDMENT_SYNC',
        payload: {
          enterpriseNumber: 'DEMO-2024-000000-00',
          directorId: 'DEMO-ID-0000000000000'
        },
        errorMessage: 'CIPC Gateway maintenance window (HTTP 503)',
        failedAt: '2026-08-31T02:30:00Z',
        retryAttempts: 1,
        status: 'pending_replay'
      }
    ];
  }

  public getAllBreakers(): CircuitBreakerStatus[] {
    return Array.from(this.breakers.values());
  }

  public getDLQ(): DeadLetterQueueItem[] {
    return [...this.dlq];
  }

  public tripCircuitBreaker(serviceKey: string): void {
    const breaker = this.breakers.get(serviceKey);
    if (breaker) {
      breaker.state = 'OPEN';
      breaker.fallbackActive = true;
      breaker.failureCount++;
      breaker.lastFailureTime = new Date().toISOString();
    }
  }

  public resetCircuitBreaker(serviceKey: string): void {
    const breaker = this.breakers.get(serviceKey);
    if (breaker) {
      breaker.state = 'CLOSED';
      breaker.fallbackActive = false;
      breaker.failureCount = 0;
      breaker.lastSuccessTime = new Date().toISOString();
    }
  }

  public replayDLQItem(dlqId: string): { success: boolean; message: string } {
    const item = this.dlq.find(i => i.id === dlqId);
    if (!item) return { success: false, message: 'DLQ item not found.' };

    item.status = 'replayed_success';
    item.retryAttempts++;
    return {
      success: true,
      message: `Simulated replay of event "${item.eventType}" to ${item.serviceKey} -- no real webhook was called.`
    };
  }

  public replayAllPendingDLQ(): { replayedCount: number; message: string } {
    const pending = this.dlq.filter(i => i.status === 'pending_replay');
    pending.forEach(item => {
      item.status = 'replayed_success';
      item.retryAttempts++;
    });

    return {
      replayedCount: pending.length,
      message: `Simulated replay of ${pending.length} dead-letter event(s) -- no real webhook was called.`
    };
  }
}

export const circuitBreakerManager = new CircuitBreakerEngine();

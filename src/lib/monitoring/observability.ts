// src/lib/monitoring/observability.ts
import { logInfo, logError } from '../logger';
import { AlertSystem } from '../alerts';

const alertSystem = new AlertSystem();

export interface AlertRule {
  condition: (metrics: any) => boolean;
  severity: 'warning' | 'high' | 'critical';
  message: string;
  action: string;
}

export class Observability {
  private static instance: Observability;
  private static metrics = {
    apiLatency: 0,
    errorRate: 0,
    requestCount: 0,
    errorCount: 0,
    avgTrustScore: 750,
    rateLimitHits: 0,
  };

  private static alerts: Record<string, AlertRule> = {};
  private static activeAlerts: Array<{ id: string; message: string; severity: string; timestamp: Date }> = [];

  static init() {
    logInfo('📡 [Observability] Pipeline initialized successfully (Distributed Tracing, Metrics, Logging, Alerting, RUM)');
    
    // Setup alerts
    this.setupAlerting();
  }

  static trackRequest(method: string, path: string, statusCode: number, duration: number, userId?: string, tenantId?: string) {
    this.metrics.requestCount++;
    this.metrics.apiLatency = (this.metrics.apiLatency * 0.9) + (duration * 0.1); // EMA

    if (statusCode >= 400) {
      this.metrics.errorCount++;
    }
    this.metrics.errorRate = this.metrics.errorCount / this.metrics.requestCount;

    // Log request
    logInfo(`[REQ LOG] ${new Date().toISOString()} | ${method} ${path} | Status: ${statusCode} | Duration: ${duration}ms | User: ${userId || 'guest'}`);

    // Run active alert check
    this.checkAlerts();
  }

  static trackTrustScore(score: number) {
    this.metrics.avgTrustScore = (this.metrics.avgTrustScore * 0.9) + (score * 0.1);
    this.checkAlerts();
  }

  static trackRateLimitHit() {
    this.metrics.rateLimitHits++;
    this.checkAlerts();
  }

  static getMetrics() {
    return {
      ...this.metrics,
      activeAlertsCount: this.activeAlerts.length,
      activeAlerts: this.activeAlerts,
    };
  }

  static setupAlerting() {
    this.alerts = {
      'api.slow': {
        condition: (m) => m.apiLatency > 1000,
        severity: 'warning',
        message: 'API response time exceeds 1s',
        action: 'scale up API instances',
      },
      'error.rate.high': {
        condition: (m) => m.errorRate > 0.05,
        severity: 'critical',
        message: 'Error rate exceeds 5%',
        action: 'check logs and rollback if needed',
      },
      'trust.score.drop': {
        condition: (m) => m.avgTrustScore < 600,
        severity: 'warning',
        message: 'Average trust score dropping below 600',
        action: 'check verification pipeline',
      },
      'rate.limit.hit': {
        condition: (m) => m.rateLimitHits > 10,
        severity: 'high',
        message: 'Multiple rate limit hits detected',
        action: 'check for potential DDoS',
      },
    };
  }

  // Dispatches each rule's real AlertSystem notification (Slack for
  // critical, SMS for critical/high, a logged ticket for everything but
  // warning) only on the rising edge -- the moment a condition starts
  // being true, not on every one of the many trackRequest() calls while it
  // stays true. Without that, a single sustained incident (e.g. errorRate
  // staying above 5% for the next thousand requests) would fire a Slack
  // message and an SMS on every request, instead of once.
  private static checkAlerts() {
    const triggered: typeof this.activeAlerts = [];
    const previouslyActiveIds = new Set(this.activeAlerts.map((a) => a.id));
    for (const [id, rule] of Object.entries(this.alerts)) {
      if (rule.condition(this.metrics)) {
        triggered.push({
          id,
          message: rule.message,
          severity: rule.severity,
          timestamp: new Date(),
        });
        console.warn(`🚨 [ALERT ENGINE] Triggered: ${rule.message} (Severity: ${rule.severity.toUpperCase()}). Action recommended: ${rule.action}`);

        if (!previouslyActiveIds.has(id)) {
          const level = rule.severity === 'warning' ? 'medium' : rule.severity;
          alertSystem
            .sendAlert(level, rule.message, { action: rule.action, metrics: { ...this.metrics } })
            .catch((err) => logError(err instanceof Error ? err : new Error(String(err)), { context: 'observability-alert-dispatch', alertId: id }));
        }
      }
    }
    this.activeAlerts = triggered;
  }
}

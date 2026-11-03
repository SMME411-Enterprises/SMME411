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

// How far back "recent" looks for the error-rate and rate-limit alerts
// below. Kept short deliberately -- these alerts exist to catch an
// incident happening *now*, not something that happened an hour ago.
const ROLLING_WINDOW_MS = 5 * 60 * 1000;
// Below this many requests in the window, a percentage is noise, not a
// signal -- this is exactly what used to fire "CRITICAL: error rate
// exceeds 5%" off a single legitimate 401 right after process start.
const MIN_SAMPLE_FOR_ERROR_RATE = 20;

export class Observability {
  private static instance: Observability;
  private static metrics = {
    apiLatency: 0,
    errorRate: 0,
    requestCount: 0,
    errorCount: 0,
    avgTrustScore: 750,
    rateLimitHits: 0,
    rateLimitHitsRecent: 0,
  };

  // Used to divide errorCount/requestCount cumulatively since process
  // start, so a single 4xx minutes (or requests) into a fresh process's
  // life could push errorRate over the 5% threshold and fire a
  // CRITICAL "check logs and rollback" alert for a single benign
  // rejection. requestLog/rateLimitLog hold only recent timestamps so
  // both alerts reflect what's happening right now, not the entire
  // process lifetime.
  private static requestLog: Array<{ time: number; isError: boolean }> = [];
  private static rateLimitLog: number[] = [];

  private static alerts: Record<string, AlertRule> = {};
  private static activeAlerts: Array<{ id: string; message: string; severity: string; timestamp: Date }> = [];

  static init() {
    logInfo('📡 [Observability] Pipeline initialized successfully (Distributed Tracing, Metrics, Logging, Alerting, RUM)');

    // Setup alerts
    this.setupAlerting();
  }

  // Clears accumulated metrics/logs/alerts. Exists for tests -- this
  // class holds static state for the life of the process, so without a
  // reset, one test's requests silently bleed into the next test's
  // error-rate math within the same file.
  static reset() {
    this.metrics = {
      apiLatency: 0,
      errorRate: 0,
      requestCount: 0,
      errorCount: 0,
      avgTrustScore: 750,
      rateLimitHits: 0,
      rateLimitHitsRecent: 0,
    };
    this.requestLog = [];
    this.rateLimitLog = [];
    this.activeAlerts = [];
  }

  private static pruneOld(now: number) {
    const cutoff = now - ROLLING_WINDOW_MS;
    while (this.requestLog.length && this.requestLog[0].time < cutoff) {
      this.requestLog.shift();
    }
    while (this.rateLimitLog.length && this.rateLimitLog[0] < cutoff) {
      this.rateLimitLog.shift();
    }
  }

  static trackRequest(method: string, path: string, statusCode: number, duration: number, userId?: string, tenantId?: string) {
    const now = Date.now();
    this.metrics.requestCount++;
    this.metrics.apiLatency = (this.metrics.apiLatency * 0.9) + (duration * 0.1); // EMA

    const isError = statusCode >= 400;
    if (isError) {
      this.metrics.errorCount++;
    }

    this.requestLog.push({ time: now, isError });
    this.pruneOld(now);

    const windowErrors = this.requestLog.reduce((n, r) => n + (r.isError ? 1 : 0), 0);
    this.metrics.errorRate = this.requestLog.length >= MIN_SAMPLE_FOR_ERROR_RATE
      ? windowErrors / this.requestLog.length
      : 0;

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
    const now = Date.now();
    this.metrics.rateLimitHits++;
    this.rateLimitLog.push(now);
    this.pruneOld(now);
    this.metrics.rateLimitHitsRecent = this.rateLimitLog.length;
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
        condition: (m) => m.rateLimitHitsRecent > 10,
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

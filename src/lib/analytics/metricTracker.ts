// src/lib/analytics/metricTracker.ts
import { Observability } from '../monitoring/observability';
import { ProductionMonitor } from '../monitoring/production-monitor';
import { analytics } from '../analytics';
import { supabase } from '../db/supabase';

/**
 * Unified Monitoring Metrics registry for standardizing event and telemetry keys.
 */
export const MONITORING_METRICS = {
  API_LATENCY: 'apiLatency',
  ERROR_RATE: 'errorRate',
  REQUEST_COUNT: 'requestCount',
  ERROR_COUNT: 'errorCount',
  AVG_TRUST_SCORE: 'avgTrustScore',
  RATE_LIMIT_HITS: 'rateLimitHits',
  ACTIVE_USERS: 'activeUsers',
  NEW_REGISTRATIONS: 'newRegistrations',
  VERIFICATIONS_COMPLETED: 'verificationsCompleted',
  FUNDING_APPLICATIONS: 'fundingApplications',
  KAZANG_TRANSACTIONS: 'kazangTransactions',
  REVENUE_LOGGED: 'revenueLogged',
} as const;

export type MetricType = typeof MONITORING_METRICS[keyof typeof MONITORING_METRICS];

// Metrics tracked as a running tally (each call represents one more
// occurrence, or an amount to add to a running total) rather than a point-
// in-time reading. Averaging these over the in-memory window is wrong --
// e.g. NEW_REGISTRATIONS is pushed as a flat `1` per registration, so
// averaging it always reports exactly 1.00 regardless of how many actual
// registrations happened. These are summed instead; everything else
// (latency, error rate, trust score, active users) is a gauge and stays
// averaged.
const COUNTER_METRICS = new Set<string>([
  MONITORING_METRICS.REQUEST_COUNT,
  MONITORING_METRICS.ERROR_COUNT,
  MONITORING_METRICS.RATE_LIMIT_HITS,
  MONITORING_METRICS.NEW_REGISTRATIONS,
  MONITORING_METRICS.VERIFICATIONS_COMPLETED,
  MONITORING_METRICS.FUNDING_APPLICATIONS,
  MONITORING_METRICS.KAZANG_TRANSACTIONS,
  MONITORING_METRICS.REVENUE_LOGGED,
]);

export interface TrackingEvent {
  action: string;
  category: string;
  label?: string;
  value?: number;
  metadata?: any;
  timestamp?: Date;
}

export class MetricTracker {
  private static instance: MetricTracker;
  private inMemoryMetrics: Record<string, number[]> = {};
  private debugMode: boolean = (() => {
    if (typeof process !== 'undefined' && process.env?.NODE_ENV) {
      return process.env.NODE_ENV === 'development';
    }
    try {
      const metaEnv = new Function('return typeof import.meta !== "undefined" ? import.meta.env : null')();
      return metaEnv?.DEV || false;
    } catch (e) {
      return false;
    }
  })();

  private constructor() {
    // Initialize in-memory storage for all registered monitoring metrics
    Object.values(MONITORING_METRICS).forEach((metric) => {
      this.inMemoryMetrics[metric] = [];
    });
  }

  public static getInstance(): MetricTracker {
    if (!MetricTracker.instance) {
      MetricTracker.instance = new MetricTracker();
    }
    return MetricTracker.instance;
  }

  /**
   * Tracks a numeric value for a specific system monitoring metric.
   */
  public trackMetric(metric: MetricType, value: number, metadata?: any): void {
    const timestamp = new Date();

    // 1. Maintain in-memory buffer
    if (!this.inMemoryMetrics[metric]) {
      this.inMemoryMetrics[metric] = [];
    }
    this.inMemoryMetrics[metric].push(value);
    if (this.inMemoryMetrics[metric].length > 100) {
      this.inMemoryMetrics[metric].shift();
    }

    // 2. Feed into ProductionMonitor if running
    try {
      const pm = ProductionMonitor.getInstance();
      if (pm && typeof pm.trackMetric === 'function') {
        pm.trackMetric(metric, value);
      }
    } catch (e: any) {
      if (this.debugMode) {
        console.warn('[MetricTracker] ProductionMonitor integration skipped or failed:', e.message);
      }
    }

    // 3. Coordinate with Observability alerts & tracing
    try {
      if (metric === MONITORING_METRICS.AVG_TRUST_SCORE) {
        Observability.trackTrustScore(value);
      } else if (metric === MONITORING_METRICS.RATE_LIMIT_HITS) {
        Observability.trackRateLimitHit();
      } else if (metric === MONITORING_METRICS.API_LATENCY) {
        // Observability does request-level latency tracking via trackRequest,
        // we log it as an in-memory indicator
      }
    } catch (e: any) {
      if (this.debugMode) {
        console.warn('[MetricTracker] Observability integration skipped or failed:', e.message);
      }
    }

    // 4. Debug output
    if (this.debugMode) {
      console.log(`📊 [Telemetry Metric] ${timestamp.toISOString()} | ${metric} = ${value}`, metadata || '');
    }

    // 5. Fire-and-forget logging to Supabase (if table exists)
    this.persistMetricToDb(metric, value, metadata, timestamp);
  }

  /**
   * Logs a user, business, or system event.
   */
  public trackEvent(
    action: string,
    category: string,
    label?: string,
    value?: number,
    metadata?: any
  ): void {
    const timestamp = new Date();

    // 1. Log to Client-Side Google Analytics / Web tracker
    try {
      if (analytics && typeof analytics.trackEvent === 'function') {
        analytics.trackEvent({ action, category, label, value });
      }
    } catch (e: any) {
      if (this.debugMode) {
        console.warn('[MetricTracker] Client-side analytics failed:', e.message);
      }
    }

    // 2. Log formatted output for administrative logging/DevOps tools
    console.log(`🔔 [Unified Event Logged] ${timestamp.toISOString()} | Action: ${action} | Category: ${category} | Label: ${label || 'N/A'} | Value: ${value !== undefined ? value : 'N/A'}`);

    // 3. Automatic metric progression updates
    if (category === 'auth' && action === 'register') {
      this.trackMetric(MONITORING_METRICS.NEW_REGISTRATIONS, 1);
    } else if (category === 'verification' && action === 'complete') {
      this.trackMetric(MONITORING_METRICS.VERIFICATIONS_COMPLETED, 1);
    } else if (category === 'funding' && action === 'submit') {
      this.trackMetric(MONITORING_METRICS.FUNDING_APPLICATIONS, 1);
    } else if (category === 'kazang' && action === 'transaction_success') {
      this.trackMetric(MONITORING_METRICS.KAZANG_TRANSACTIONS, 1);
      if (value) {
        this.trackMetric(MONITORING_METRICS.REVENUE_LOGGED, value);
      }
    }

    // 4. Fire-and-forget saving to the Supabase events ledger
    this.persistEventToDb({ action, category, label, value, metadata, timestamp });
  }

  /**
   * Tracks standard client-side page views or single-page-app navigation routes.
   */
  public trackPageView(pagePath: string): void {
    const timestamp = new Date();

    try {
      if (analytics && typeof analytics.trackPageView === 'function') {
        analytics.trackPageView(pagePath);
      }
    } catch (e: any) {
      if (this.debugMode) {
        console.warn('[MetricTracker] Client-side pageview tracking failed:', e.message);
      }
    }

    if (this.debugMode) {
      console.log(`🌐 [Navigation View] ${timestamp.toISOString()} | Route: ${pagePath}`);
    }

    this.trackMetric(MONITORING_METRICS.REQUEST_COUNT, 1);
  }

  /**
   * Returns a unified summary of active metrics from all tracking pipelines.
   */
  public getUnifiedMetricsSummary() {
    const obsMetrics = Observability.getMetrics();
    
    const summary: Record<string, number> = {};
    Object.entries(this.inMemoryMetrics).forEach(([metric, values]) => {
      if (values.length === 0) {
        summary[metric] = 0;
      } else {
        const sum = values.reduce((a, b) => a + b, 0);
        summary[metric] = COUNTER_METRICS.has(metric) ? Number(sum.toFixed(2)) : Number((sum / values.length).toFixed(2));
      }
    });

    return {
      timestamp: new Date(),
      unifiedMetrics: {
        ...summary,
        // Overlay standard observability records
        apiLatency: obsMetrics.apiLatency,
        errorRate: obsMetrics.errorRate,
        requestCount: obsMetrics.requestCount,
        errorCount: obsMetrics.errorCount,
        avgTrustScore: obsMetrics.avgTrustScore,
        rateLimitHits: obsMetrics.rateLimitHits,
      },
      alertsCount: obsMetrics.activeAlertsCount,
      activeAlerts: obsMetrics.activeAlerts,
    };
  }

  private async persistMetricToDb(metric: string, value: number, metadata: any, timestamp: Date) {
    try {
      await supabase
        .from('monitoring_metrics_log')
        .insert({
          metric_name: metric,
          metric_value: value,
          metadata: metadata || {},
          created_at: timestamp.toISOString()
        });
    } catch (e) {
      // Fail silently to prevent interrupting business flow
    }
  }

  private async persistEventToDb(event: TrackingEvent) {
    try {
      await supabase
        .from('unified_analytics_events')
        .insert({
          action: event.action,
          category: event.category,
          label: event.label || null,
          event_value: event.value !== undefined ? event.value : null,
          metadata: event.metadata || {},
          created_at: event.timestamp?.toISOString() || new Date().toISOString()
        });
    } catch (e) {
      // Fail silently to prevent interrupting business flow
    }
  }
}

export const metricTracker = MetricTracker.getInstance();
export default metricTracker;

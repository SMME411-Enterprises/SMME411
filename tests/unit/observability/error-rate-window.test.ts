/** @jest-environment node */
// tests/unit/observability/error-rate-window.test.ts
//
// Observability.errorRate used to be errorCount/requestCount cumulative
// since process start, so a single legitimate 4xx minutes into a
// process's life -- or even the first request it ever handled -- could
// push the ratio over 5% and fire a CRITICAL "check logs and rollback"
// alert. This locks in the fix: errorRate is now a rolling window with
// a minimum sample size, so a lone early rejection stays quiet and a
// real sustained error spike still fires.
import { Observability } from '../../../src/lib/monitoring/observability';

describe('Observability error-rate rolling window', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    Observability.reset();
    Observability.init();
  });

  test('a single early 4xx does not report a critical error rate', () => {
    Observability.trackRequest('GET', '/api/whatever', 401, 5);
    const metrics = Observability.getMetrics();
    expect(metrics.errorRate).toBe(0);
    expect(metrics.activeAlerts.some((a) => a.id === 'error.rate.high')).toBe(false);
  });

  test('a real sustained error spike with enough samples does trip the alert', () => {
    for (let i = 0; i < 20; i++) {
      Observability.trackRequest('GET', '/api/whatever', 200, 5);
    }
    for (let i = 0; i < 5; i++) {
      Observability.trackRequest('GET', '/api/whatever', 500, 5);
    }
    const metrics = Observability.getMetrics();
    expect(metrics.errorRate).toBeGreaterThan(0.05);
    expect(metrics.activeAlerts.some((a) => a.id === 'error.rate.high')).toBe(true);
  });

  test('a handful of early requests below the minimum sample size never reports a nonzero rate, even if all failed', () => {
    for (let i = 0; i < 5; i++) {
      Observability.trackRequest('GET', '/api/whatever', 500, 5);
    }
    const metrics = Observability.getMetrics();
    expect(metrics.errorRate).toBe(0);
  });

  test('rateLimitHits alert uses the recent window, not the lifetime total', () => {
    for (let i = 0; i < 11; i++) {
      Observability.trackRateLimitHit();
    }
    const metrics = Observability.getMetrics();
    expect(metrics.rateLimitHits).toBe(11);
    expect(metrics.activeAlerts.some((a) => a.id === 'rate.limit.hit')).toBe(true);
  });
});

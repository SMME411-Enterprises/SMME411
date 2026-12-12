// src/lib/performance/monitor.ts
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Record<string, number[]> = {};

  static getInstance() {
    if (!this.instance) {
      this.instance = new PerformanceMonitor();
    }
    return this.instance;
  }

  track(metric: string, value: number) {
    if (!this.metrics[metric]) {
      this.metrics[metric] = [];
    }
    this.metrics[metric].push(value);
    
    // Log performance metrics occasionally to console for developer audit
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[PerformanceMonitor] Tracked "${metric}": ${value.toFixed(2)}ms (Average: ${this.getAverage(metric).toFixed(2)}ms)`);
    }
  }

  getAverage(metric: string) {
    const values = this.metrics[metric] || [];
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  // Key metrics to track
  trackPageLoad(page: string, duration: number) {
    this.track(`page_${page}_load`, duration);
  }

  trackAPI(endpoint: string, duration: number) {
    this.track(`api_${endpoint}_duration`, duration);
  }

  trackTrustScoreCalculation(businessId: string, duration: number) {
    this.track(`trust_score_calculation`, duration);
  }
}

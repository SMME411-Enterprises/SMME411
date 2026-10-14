// src/lib/performance/monitor.ts
import React from 'react';

export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Record<string, number[]> = {};
  
  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }
  
  trackMetric(name: string, value: number): void {
    if (!this.metrics[name]) {
      this.metrics[name] = [];
    }
    this.metrics[name].push(value);
    
    // Keep only last 100 measurements
    if (this.metrics[name].length > 100) {
      this.metrics[name].shift();
    }
  }
  
  getMetrics(name: string): { avg: number; min: number; max: number; p95: number } {
    const values = this.metrics[name] || [];
    if (values.length === 0) {
      return { avg: 0, min: 0, max: 0, p95: 0 };
    }
    
    const sorted = [...values].sort((a, b) => a - b);
    const sum = values.reduce((a, b) => a + b, 0);
    const p95Index = Math.floor(sorted.length * 0.95);
    
    return {
      avg: sum / values.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      p95: sorted[p95Index] || sorted[sorted.length - 1],
    };
  }
  
  // Track API response time
  trackAPI(endpoint: string, duration: number): void {
    this.trackMetric(`api:${endpoint}`, duration);
  }
  
  // Track page load time
  trackPageLoad(page: string, duration: number): void {
    this.trackMetric(`page:${page}`, duration);
  }
  
  // Track component render time
  trackRender(component: string, duration: number): void {
    this.trackMetric(`render:${component}`, duration);
  }
}

// Performance HOC
export function withPerformanceTracking<T extends object>(
  Component: React.ComponentType<T>,
  name: string
): React.ComponentType<T> {
  return function PerformanceTrackedComponent(props: T) {
    const startTime = React.useRef(performance.now());
    
    React.useEffect(() => {
      const duration = performance.now() - startTime.current;
      PerformanceMonitor.getInstance().trackRender(name, duration);
    }, []);
    
    return <Component {...props} />;
  };
}

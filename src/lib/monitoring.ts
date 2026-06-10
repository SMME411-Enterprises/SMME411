import { getSafeEnv } from './env/safeEnv';

// BetterStack Uptime & Log Telemetry Integration for Township Trader OS
class BetterStackMonitor {
  private sourceToken: string = getSafeEnv('BETTERSTACK_TOKEN') || getSafeEnv('VITE_BETTERSTACK_TOKEN');
  
  log(message: string, level: 'info' | 'warn' | 'error' = 'info', context: Record<string, any> = {}) {
    const logObj = {
      message,
      level,
      context,
      timestamp: new Date().toISOString(),
      platform: 'Township-Trader-OS',
      url: window.location.href,
    };

    console.log(`[BetterStack Log - ${level}] ${message}`, context);

    if (this.sourceToken) {
      // Stream directly to BetterStack Ingest endpoints asynchronously
      fetch('https://in.logs.betterstack.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.sourceToken}`,
        },
        body: JSON.stringify(logObj),
      }).catch(err => {
        console.warn('BetterStack logging failed:', err);
      });
    }
  }

  // Record Core performance web vitals like FCP, LCP to monitor app speed
  monitorWebVitals() {
    window.addEventListener('load', () => {
      setTimeout(() => {
        const perf = window.performance;
        if (perf) {
          const navEntries = perf.getEntriesByType('navigation');
          if (navEntries.length > 0) {
            const nav = navEntries[0] as PerformanceNavigationTiming;
            const loadTime = nav.loadEventEnd - nav.startTime;
            const domReady = nav.domContentLoadedEventEnd - nav.startTime;
            
            this.log('Web Performance Vitals logged', 'info', {
              page_load_ms: Math.round(loadTime),
              dom_content_loaded_ms: Math.round(domReady),
              connection_rtt_estimate_ms: (navigator as any).connection?.rtt || 0,
            });
          }
        }
      }, 1000);
    });
  }
}

export const monitor = new BetterStackMonitor();

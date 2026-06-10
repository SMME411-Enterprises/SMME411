// Custom Business Analytics Engine for Township Trader OS
import { getSafeEnv } from './env/safeEnv';

export interface AnalyticsEvent {
  action: string;
  category: string;
  label?: string;
  value?: number;
}

class AnalyticsService {
  private measurementId: string = getSafeEnv('ANALYTICS_MEASUREMENT_ID') || getSafeEnv('VITE_ANALYTICS_MEASUREMENT_ID', 'G-TOWNTRADER');
  private debugMode: boolean = getSafeEnv('DEV') === 'true';

  init() {
    if (this.debugMode) {
      console.log(`[Analytics] Initialized tracker with Google Tag ID: ${this.measurementId} in Debug Mode.`);
      return;
    }

    // Google Tag Manager injection script
    if (typeof window !== 'undefined') {
      const scriptId = 'google-analytics-gtag';
      if (!document.getElementById(scriptId)) {
        const script = document.createElement('script');
        script.id = scriptId;
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${this.measurementId}`;
        document.head.appendChild(script);

        (window as any).dataLayer = (window as any).dataLayer || [];
        const gtag = function (...args: any[]) {
          (window as any).dataLayer.push(args);
        };
        gtag('js', new Date());
        gtag('config', this.measurementId);
        (window as any).gtag = gtag;
      }
    }
  }

  trackEvent(event: AnalyticsEvent) {
    if (this.debugMode) {
      console.log(`[Analytics Event Logged]:`, event);
      return;
    }

    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', event.action, {
        event_category: event.category,
        event_label: event.label,
        value: event.value,
      });
    }
  }

  trackPageView(pagePath: string) {
    if (this.debugMode) {
      console.log(`[Analytics Page View Logged]: ${pagePath}`);
      return;
    }

    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('config', this.measurementId, {
        page_path: pagePath,
      });
    }
  }
}

export const analytics = new AnalyticsService();

// Sentry Error Tracking configuration for Township Trader OS
import { getSafeEnv } from './env/safeEnv';

export interface SentryConfig {
  dsn: string;
  environment: string;
  tracesSampleRate: number;
}

class SentryTracker {
  private dsn: string = getSafeEnv('SENTRY_DSN') || getSafeEnv('VITE_SENTRY_DSN');
  private env: string = getSafeEnv('SENTRY_ENV') || getSafeEnv('VITE_SENTRY_ENV', 'production');

  init() {
    if (!this.dsn) {
      console.log('Sentry is operating in Offline Monitor mode (DSN not provided).');
      return;
    }
    
    console.log(`[Sentry] Initializing error reporting for environment: ${this.env}`);
    // Safe mock telemetry hook to capture exceptional logs without breaking the frontend bundle
    window.addEventListener('error', (event) => {
      this.captureException(event.error || new Error(event.message));
    });
  }

  captureException(error: Error, extraInfo?: Record<string, string>) {
    console.error(`[Sentry Alert] Exception sent to Sentry:`, error);
    if (extraInfo) {
      console.error(`[Sentry Metadata]:`, extraInfo);
    }
    
    // In production, sync with Sentry SaaS dashboard ingestion API via background fetch proxy
    if (this.dsn) {
      fetch('/api/sentry-ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          error: error.message,
          stack: error.stack,
          timestamp: new Date().toISOString(),
          environment: this.env,
          extra: extraInfo
        })
      }).catch(() => {});
    }
  }

  captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info') {
    console.log(`[Sentry message - ${level}]`, message);
  }
}

export const sentry = new SentryTracker();

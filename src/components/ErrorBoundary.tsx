// src/components/ErrorBoundary.tsx
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { sentry } from '../lib/sentry';

// import.meta.env.PROD isn't statically analyzable the normal way here
// without risking a parse error under ts-jest for any file that ends up
// importing this one -- same guarded indirection used for the same reason
// in src/lib/revenue/PaymentGateways.ts and FunderHub.tsx.
const isProductionEnv = (() => {
  try {
    return (new Function('return import.meta.env.PROD'))();
  } catch (e) {
    return false;
  }
})();

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error inside components:', error, errorInfo);
    // React render-tree errors caught here don't reliably reach the
    // window 'error' listener sentry.init() registers -- this is the
    // one place that must report them directly, otherwise the fallback
    // copy's "diagnostic team has been notified" claim was never true.
    sentry.captureException(error, { componentStack: errorInfo.componentStack || '' });
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="error-container p-8 m-4 bg-slate-900 border border-rose-900/50 rounded-2xl text-center shadow-xl">
          <h2 className="text-xl font-bold text-rose-400 mb-2">Something went wrong</h2>
          <p className="text-slate-400 mb-4 text-sm max-w-md mx-auto">
            Our diagnostic team has been notified. Let's try reloading the main interface.
          </p>
          {!isProductionEnv && this.state.error && (
            <p className="text-rose-300/80 mb-4 text-xs max-w-md mx-auto font-mono break-words" id="error-boundary-debug-message">
              {this.state.error.name}: {this.state.error.message}
            </p>
          )}
          <button
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-lg shadow-sm transition-colors text-sm cursor-pointer"
            onClick={() => window.location.reload()}
          >
            Refresh Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

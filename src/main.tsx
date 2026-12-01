import React from 'react';
import ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.tsx';
import { AuthProvider } from './lib/AuthContext.tsx';
import { ThemeProvider } from './lib/ThemeContext.tsx';
import { sentry } from './lib/sentry';
import './index.css';

sentry.init();

// public/sw.js (Workbox: NetworkFirst for /api/*, CacheFirst for images) was
// fully configured but never registered anywhere -- meaning offline reads
// of a user's own already-loaded data (trust score, business profile,
// certificates) never actually worked, the one thing the offline-first
// write queue (src/lib/offline-first.ts) doesn't cover. Production
// only: a dev-mode service worker would serve stale bundles across Vite's
// own HMR reloads.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HelmetProvider>
      <ThemeProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>
    </HelmetProvider>
  </React.StrictMode>,
);

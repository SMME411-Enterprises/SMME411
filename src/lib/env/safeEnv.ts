// src/lib/env/safeEnv.ts

/**
 * Accesses environment variables with total safety, protecting against env resolution exceptions.
 */
export function getSafeEnv(name: string, fallback: string = ''): string {
  try {
    // Define an explicit, statically analyzable lookup function/table for Webpack's dotenv-webpack plugin.
    // We check typeof process first to avoid TypeError/ReferenceError in browser environments.
    const getStaticEnv = (key: string): string | undefined => {
      try {
        switch (key) {
          case 'NODE_ENV':
            return typeof process !== 'undefined' && process.env ? process.env.NODE_ENV : undefined;
          case 'SUPABASE_URL':
          case 'VITE_SUPABASE_URL':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) 
              : undefined;
          case 'SUPABASE_ANON_KEY':
          case 'VITE_SUPABASE_ANON_KEY':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY) 
              : undefined;
          case 'WHATSAPP_API_KEY':
          case 'VITE_WHATSAPP_API_KEY':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.WHATSAPP_API_KEY || process.env.VITE_WHATSAPP_API_KEY) 
              : undefined;
          case 'SENDGRID_API_KEY':
          case 'VITE_SENDGRID_API_KEY':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.SENDGRID_API_KEY || process.env.VITE_SENDGRID_API_KEY) 
              : undefined;
          case 'STRIPE_PUBLIC_KEY':
          case 'VITE_STRIPE_PUBLIC_KEY':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.STRIPE_PUBLIC_KEY || process.env.VITE_STRIPE_PUBLIC_KEY) 
              : undefined;
          case 'GOOGLE_ANALYTICS_ID':
          case 'VITE_GOOGLE_ANALYTICS_ID':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.GOOGLE_ANALYTICS_ID || process.env.VITE_GOOGLE_ANALYTICS_ID) 
              : undefined;
          case 'SENTRY_DSN':
          case 'VITE_SENTRY_DSN':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.SENTRY_DSN || process.env.VITE_SENTRY_DSN) 
              : undefined;
          case 'SENTRY_ENV':
          case 'VITE_SENTRY_ENV':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.SENTRY_ENV || process.env.VITE_SENTRY_ENV) 
              : undefined;
          case 'ANALYTICS_MEASUREMENT_ID':
          case 'VITE_ANALYTICS_MEASUREMENT_ID':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.ANALYTICS_MEASUREMENT_ID || process.env.VITE_ANALYTICS_MEASUREMENT_ID) 
              : undefined;
          case 'BETTERSTACK_TOKEN':
          case 'VITE_BETTERSTACK_TOKEN':
            return typeof process !== 'undefined' && process.env 
              ? (process.env.BETTERSTACK_TOKEN || process.env.VITE_BETTERSTACK_TOKEN) 
              : undefined;
          case 'API_URL':
          case 'VITE_API_URL':
            return typeof process !== 'undefined' && process.env
              ? (process.env.API_URL || process.env.VITE_API_URL)
              : undefined;
          case 'CERT_SIGNING_PUBLIC_KEY':
          case 'VITE_CERT_SIGNING_PUBLIC_KEY':
            // The public half of the certificate signing keypair -- not a
            // secret (see backend/lib/certificate-signing.js), safe to ship
            // in the browser bundle so OfflineQRVerifier.ts can verify a
            // certificate's signature with zero network access.
            return typeof process !== 'undefined' && process.env
              ? (process.env.CERT_SIGNING_PUBLIC_KEY || process.env.VITE_CERT_SIGNING_PUBLIC_KEY)
              : undefined;
          case 'PUBLIC_SITE_URL':
          case 'VITE_PUBLIC_SITE_URL':
            // Base URL of the public-facing Next.js site (public-site/),
            // whose /verify/[id] page is the real human-facing certificate
            // verification page (backed by GET /api/public/verify/:hash).
            // Falls back to the real production domain also hardcoded in
            // public-site/app/{robots,sitemap}.ts, so an unconfigured
            // deployment still points somewhere real rather than breaking.
            return typeof process !== 'undefined' && process.env
              ? (process.env.PUBLIC_SITE_URL || process.env.VITE_PUBLIC_SITE_URL)
              : undefined;
          case 'DEV':
            return typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'development' ? 'true' : 'false';
          default:
            return undefined;
        }
      } catch (e) {
        return undefined;
      }
    };

    const staticValue = getStaticEnv(name);
    if (staticValue !== undefined) {
      return staticValue;
    }

    // Fallbacks for dynamic lookups
    if (typeof process !== 'undefined' && process.env) {
      const val = (process.env as Record<string, string | undefined>)[name];
      if (val !== undefined) return val;
    }

    if (typeof window !== 'undefined') {
      const win = (window as any);
      if (win.process && win.process.env) {
        const val = win.process.env[name];
        if (val !== undefined) return val;
      }
    }

    return fallback;
  } catch (error) {
    console.warn(`[SafeEnv Warning] Failed to securely read env ${name}, using fallback.`, error);
    return fallback;
  }
}

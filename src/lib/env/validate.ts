// src/lib/env/validate.ts

import { getSafeEnv } from './safeEnv';

const requiredEnvVars = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'GEMINI_API_KEY',
  'WHATSAPP_API_KEY',
  'SENDGRID_API_KEY'
];

const optionalEnvVars = [
  'STRIPE_PUBLIC_KEY',
  'GOOGLE_ANALYTICS_ID',
  'SENTRY_DSN'
];

export function validateEnvironment(): void {
  const missing: string[] = [];
  
  for (const envVar of requiredEnvVars) {
    if (!getSafeEnv(envVar)) {
      missing.push(envVar);
    }
  }
  
  if (missing.length > 0) {
    console.warn('⚠️ [SMME411 Env Diagnostic] Missing required integration variables in environment:');
    missing.forEach(v => console.warn(`   - ${v}`));
    console.warn('Configure these values in your workspace settings to activate premium backend connectors.');
    
    // Log environment readiness warning to aid developers, but do not crash startup
    console.warn(`[SMME411 Environment Diagnostic] Running in PROD/Preview mode with fallback settings.`);
  } else {
    console.log('✅ SMME411 Environment validation success: All connectors pre-vetted.');
  }
}

#!/usr/bin/env node
/**
 * scripts/verify-server-security-integrity.js
 * 
 * CI/Prebuild verification script that ensures critical security layers
 * (fail-fast webhook check, CORS allowlist, Helmet CSP, CSRF middleware, and rate limiters)
 * are intact and properly wired in backend/server.js.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const serverPath = path.join(rootDir, 'backend', 'server.js');
const csrfPath = path.join(rootDir, 'backend', 'middleware', 'csrf.js');

console.log('🔒 Verifying server security configuration integrity...');

if (!fs.existsSync(serverPath)) {
  console.error('❌ backend/server.js not found!');
  process.exit(1);
}

const serverCode = fs.readFileSync(serverPath, 'utf8');
const csrfCode = fs.existsSync(csrfPath) ? fs.readFileSync(csrfPath, 'utf8') : '';

const checks = [
  {
    name: 'Fail-fast Webhook Secrets Validation',
    pattern: /checkFailFastWebhookSecrets\s*\(\s*\)/,
    errorMessage: 'checkFailFastWebhookSecrets() call is missing from server startup'
  },
  {
    name: 'Helmet Security Headers & CSP Directives',
    pattern: /app\.use\(\s*helmet\(/,
    errorMessage: 'helmet() security headers middleware is not mounted'
  },
  {
    name: 'Content Security Policy Configuration',
    pattern: /contentSecurityPolicy:\s*\{/,
    errorMessage: 'Content Security Policy configuration is missing inside helmet setup'
  },
  {
    name: 'CORS Allowlist Validation',
    pattern: /app\.use\(\s*cors\(/,
    errorMessage: 'CORS middleware is missing or unconfigured'
  },
  {
    name: 'CSRF Protection Middleware Wiring',
    pattern: /app\.use\(\s*csrfMiddleware\s*\)/,
    errorMessage: 'csrfMiddleware is not mounted on the express pipeline'
  },
  {
    name: 'Dedicated CSRF Token Endpoint',
    pattern: /app\.get\(\s*['"]\/api\/csrf-token['"]/,
    errorMessage: '/api/csrf-token endpoint is missing'
  },
  {
    name: 'Global API Rate Limiter (300 req/15min)',
    pattern: /app\.use\(\s*['"]\/api['"],\s*apiLimiter\s*\)/,
    errorMessage: 'apiLimiter is not mounted on /api'
  },
  {
    name: 'Sensitive Route Rate Limiter (60 req/15min for banking & verification)',
    pattern: /app\.use\(\s*['"]\/api\/banking['"],\s*sensitiveLimiter\s*\)/,
    errorMessage: 'sensitiveLimiter is not mounted on /api/banking'
  },
  {
    name: 'Sensitive Route Rate Limiter for verification',
    pattern: /app\.use\(\s*['"]\/api\/verification['"],\s*sensitiveLimiter\s*\)/,
    errorMessage: 'sensitiveLimiter is not mounted on /api/verification'
  },
  {
    name: 'CSRF Webhook Path Prefix Restriction (No blind prefix trust)',
    validate: () => {
      if (csrfCode.includes("req.path.startsWith('/api/whatsapp')") || csrfCode.includes("req.path.startsWith('/api/make')")) {
        return false;
      }
      return true;
    },
    errorMessage: 'CSRF middleware contains broad path prefix bypass for /api/whatsapp or /api/make'
  }
];

let failed = false;

for (const check of checks) {
  let passed = false;
  if (check.pattern) {
    passed = check.pattern.test(serverCode);
  } else if (typeof check.validate === 'function') {
    passed = check.validate();
  }

  if (passed) {
    console.log(`  ✓ ${check.name}`);
  } else {
    console.error(`  ❌ ${check.name}: ${check.errorMessage}`);
    failed = true;
  }
}

if (failed) {
  console.error('\n❌ Server security integrity check failed! Regression prevented.');
  process.exit(1);
} else {
  console.log('✅ All server security checks passed successfully.\n');
  process.exit(0);
}

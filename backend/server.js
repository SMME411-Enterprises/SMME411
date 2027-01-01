import express from 'express';
import cors from 'cors';
import path from 'path';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { csrfMiddleware, csrfTokenEndpoint } from './middleware/csrf.js';
import { publicRateLimit } from '../src/middleware/rate-limit.ts';
import { pool } from './shared.js';

// dotenv.config() with no path loads a file literally named `.env`, which
// this repo doesn't have -- local/dev credentials live in `.env.local`
// (see .env.example, scripts/validate-env.js). Loading it explicitly first
// means its values win; the bare call after still loads `.env` for any
// deployment that uses that name instead, without overriding what
// `.env.local` already set.
//
// Skipped under Jest: `.env.local` is untracked and developer-specific --
// whatever real secrets a developer has saved there (API keys, SMTP
// credentials, etc.) would otherwise leak into every test run via this
// import, silently changing "not configured" tests into "really try to
// call the real service" tests depending on who/where they run. Tests
// that need a value set it explicitly on process.env themselves.
if (!process.env.JEST_WORKER_ID) {
  dotenv.config({ path: '.env.local' });
}
dotenv.config();

// Fail-fast startup check for required webhook and security secrets
export function getMissingSecrets() {
  const requiredWebhookSecrets = ['WHATSAPP_WEBHOOK_SECRET', 'MAKE_WEBHOOK_SECRET', 'ADMIN_API_KEY', 'INTERNAL_SIGNING_KEY'];
  return requiredWebhookSecrets.filter(secret => !process.env[secret]);
}

export function checkFailFastWebhookSecrets() {
  const strictMode = process.env.STRICT_WEBHOOK_SECRETS === 'true' || process.env.FAIL_FAST === 'true';
  const missingSecrets = getMissingSecrets();

  if (missingSecrets.length > 0) {
    if (strictMode) {
      const errorMessage = `🚨 [FAIL-FAST STARTUP CHECK] Missing required webhook & admin security secrets in strict mode: ${missingSecrets.join(', ')}. Server deployment halted. Refusing to boot with unconfigured secrets.`;
      console.error(errorMessage);
      if (process.env.NODE_ENV !== 'test' && !process.env.JEST_WORKER_ID) {
        process.exit(1);
      }
      throw new Error(errorMessage);
    } else if (process.env.NODE_ENV === 'production') {
      // Never install a hardcoded, publicly-readable-from-the-repo fallback secret in
      // production -- that would let anyone forge a valid webhook signature or CSRF
      // token by reading this file. Fail closed instead: endpoints that need these
      // secrets reject unauthenticated calls (their own per-route checks already
      // handle "secret missing"), rather than silently accepting a known value.
      console.error(`🚨 [PRODUCTION STARTUP] Missing webhook/admin secrets in production: ${missingSecrets.join(', ')}. Refusing to install insecure fallback values -- configure these before traffic is trusted.`);

      // INTERNAL_SIGNING_KEY can't rely on that same "reject unauthenticated
      // calls" fallback: it's used directly as the CSRF HMAC signing secret
      // (csrf.js's getSecret()), which always signs/verifies against *some*
      // string -- there's no per-route "secret missing" check to fail
      // closed through. Falling back to the hardcoded dev secret here would
      // let anyone who can read this source forge a valid CSRF token in
      // production, silently, with the server reporting healthy. Unlike the
      // other webhook secrets above, this one can't be allowed to degrade:
      // refuse to boot instead, same as strict mode.
      if (missingSecrets.includes('INTERNAL_SIGNING_KEY')) {
        const errorMessage = `🚨 [FAIL-FAST STARTUP CHECK] INTERNAL_SIGNING_KEY is required in production (it signs CSRF tokens) and was not set. Server deployment halted. Refusing to boot with a forgeable CSRF secret.`;
        console.error(errorMessage);
        if (process.env.NODE_ENV !== 'test' && !process.env.JEST_WORKER_ID) {
          process.exit(1);
        }
        throw new Error(errorMessage);
      }
    } else {
      console.warn(`⚠️ [STARTUP NOTICE] Missing optional webhook/admin secrets: ${missingSecrets.join(', ')}. Webhook endpoints will reject unauthenticated calls until configured, and CSRF tokens will be signed with an insecure fallback key.`);
      if (!process.env.WHATSAPP_WEBHOOK_SECRET) process.env.WHATSAPP_WEBHOOK_SECRET = 'dev_whatsapp_secret_fallback_smme411';
      if (!process.env.MAKE_WEBHOOK_SECRET) process.env.MAKE_WEBHOOK_SECRET = 'dev_make_secret_fallback_smme411';
      if (!process.env.ADMIN_API_KEY) process.env.ADMIN_API_KEY = 'dev_admin_api_key_fallback_smme411';
      if (!process.env.INTERNAL_SIGNING_KEY) process.env.INTERNAL_SIGNING_KEY = 'dev_csrf_secret_fallback_smme411_do_not_use_in_production';
    }
  } else {
    console.log('✅ [STARTUP CHECK] All required webhook and admin secrets verified.');
  }
}

checkFailFastWebhookSecrets();

// Separate from the webhook/CSRF secrets above: these are not security
// secrets whose absence creates a forgeable-signature hole, so missing
// one never blocks boot or installs an insecure fallback -- each
// feature already degrades honestly on its own at the point of use
// (e.g. backend/lib/business-advisor.js throws a clear error if
// GEMINI_API_KEY is missing; backend/routes/trust/verification.js
// returns "not configured for production" if SMILE_ID_API_KEY is
// missing). Documented in .env.example but previously checked nowhere
// at startup, so a misconfigured deploy only discovered a dead
// AI-advisor or ID-verification feature when a real user hit it live,
// with nothing in the boot logs to say so. Listed here purely so an
// admin sees it immediately in the startup logs instead.
export function getMissingOptionalIntegrationKeys() {
  const optionalIntegrationKeys = {
    GEMINI_API_KEY: 'AI-generated content (blog posts, Agency-in-a-Box, business advisor briefings)',
    SMILE_ID_API_KEY: 'Smile ID biometric identity verification'
  };
  return Object.entries(optionalIntegrationKeys)
    .filter(([key]) => !process.env[key])
    .map(([key, feature]) => ({ key, feature }));
}

export function checkOptionalIntegrationKeys() {
  const missing = getMissingOptionalIntegrationKeys();
  if (missing.length > 0) {
    for (const { key, feature } of missing) {
      console.warn(`⚠️ [STARTUP NOTICE] ${key} is not configured -- ${feature} will be unavailable until it's set.`);
    }
  }
}

checkOptionalIntegrationKeys();

// Express Rate Limit middleware setup
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per 15-minute window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Rate limit exceeded. Please wait before making further requests.'
  },
  validate: { trustProxy: false, xForwardedForHeader: false }
});

// Tighter rate limiter for high-sensitivity actions (Banking, Verification, Outbound WhatsApp dispatches)
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 60, // Limit sensitive operations to 60 requests per 15-minute window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Rate limit exceeded for sensitive operations. Please wait before retrying.'
  },
  validate: { trustProxy: false, xForwardedForHeader: false }
});

// generate-blog has no auth (it backs the public, unauthenticated /blog
// page -- see src/components/blog/BlogPage.tsx), and each request is a
// real, billed Gemini call. sensitiveLimiter's 60-per-15-min ceiling is
// sized for authenticated/admin-gated operations above and is far too
// generous for an anonymous-reachable AI-generation endpoint.
//
// This used to be its own bare express-rate-limit instance with no shared
// backing store -- it reset on every deploy/restart and wouldn't be shared
// across horizontal replicas, which matters specifically here since this
// is the one anonymous, money-costing AI endpoint in the app. Reuses
// src/middleware/rate-limit.ts's publicRateLimit instead, which is backed
// by Upstash Redis when UPSTASH_REDIS_REST_URL/TOKEN are configured (same
// durability every other real rate limiter in this codebase gets), falling
// back to the same in-memory behaviour only when Redis isn't configured.
const aiGenerationLimiter = publicRateLimit('/api/agency/generate-blog');

// Import modular route controllers
import { healthRoutes } from './routes/health.js';
import { whatsappRoutes } from './routes/whatsapp.js';
import { makeRoutes } from './routes/make.js';
import { aiRoutes } from './routes/ai.js';
import { agencyRoutes } from './routes/agency.js';
import { onboardingRoutes } from './routes/onboarding.js';
import { intelligenceRoutes } from './routes/intelligence.js';
import { sponsorRoutes } from './routes/sponsors.js';
import { certificateRoutes } from './routes/certificates.js';
import { emailRoutes } from './routes/email.js';
import { kazangRoutes } from './routes/kazang.js';
import { awardsRoutes } from './routes/awards.js';
import { trustRoutes, scoringRoutes, paymentsRoutes } from './routes/trust.js';
import { verificationRoutes } from './routes/verification.js';
import { businessRoutes } from './routes/business.js';
import { mentorshipRoutes } from './routes/mentorship.js';
import { stokvelRoutes } from './routes/stokvels.js';
import { peerReferralRoutes } from './routes/peer-referrals.js';
import { zoneCaptainRoutes } from './routes/zone-captains.js';
import { forumRoutes } from './routes/forum.js';
import { bankingRoutes } from './routes/banking.js';
import { investorRoutes } from './routes/investors.js';
import { smsRoutes, processScheduledSms } from './routes/sms.js';
import { smmeRoutes } from './routes/smmes.js';
import { automationRoutes } from './routes/automation.js';
import { commandCentreRoutes } from './routes/command-centre.js';
import { advisorBusinessRoutes } from './routes/advisor-business.js';
import { scheduledEmailsRoutes } from './routes/scheduled-emails.js';
import { scheduledAgentOperationsRoutes } from './routes/scheduled-agent-operations.js';
import { benchmarkSnapshotsRoutes } from './routes/benchmark-snapshots.js';
import { adminVerificationReviewRoutes } from './routes/admin/verification-review.js';
import { adminBusinessGraphRoutes } from './routes/admin/business-graph.js';
import { adminBusinessRulesRoutes } from './routes/admin/business-rules.js';
import { adminSystemAlertsRoutes } from './routes/admin/system-alerts.js';
import { adminIntegrationHealthRoutes } from './routes/admin/integration-health.js';
import { crmRoutes } from './routes/crm.js';
import coreLegacyRoutes from './routes/core-legacy.js';
import { agentRoutes } from './routes/agents.js';
import { partnershipsRoutes } from './routes/partnerships.js';
import { municipalRoutes } from './routes/municipal.js';
import { impactRoutes } from './routes/impact.js';
import { analyticsRoutes } from './routes/analytics.js';
import { fundingRoutes } from './routes/funding.js';
import { disbursementRoutes } from './routes/disbursements.js';
import { fundersRoutes } from './routes/funders.js';
import { partnerRoutes } from './routes/partners.js';
import { posGatewayRoutes } from './routes/pos-gateway.js';
import { posTransactionsRoutes } from './routes/pos-transactions.js';
import { walletRoutes } from './routes/wallet.js';
import { investorCommitmentRoutes } from './routes/investor-commitments.js';
import { coachRoutes } from './routes/coach.js';
import { publicRoutes } from './routes/public.js';
import { captureException } from './lib/sentry.js';
import { Observability } from '../src/lib/monitoring/observability.ts';

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

Observability.init();

// Request/error-rate tracking -- first middleware in the chain so every
// request is counted exactly once (including ones later rejected by CORS
// or CSRF), and feeds the real numbers behind GET /api/command-centre/health
// instead of that endpoint reporting requestsPerMinute/errorRate as null.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    Observability.trackRequest(req.method, req.originalUrl || req.path, res.statusCode, Date.now() - start, req.user?.id);
  });
  next();
});

// Security Headers with active Content Security Policy
//
// scriptSrc/styleSrc used to carry 'unsafe-inline'/'unsafe-eval'
// unconditionally in both dev and production -- a real OWASP ZAP scan
// flagged this as a Medium-severity finding (it significantly weakens
// CSP's XSS mitigation). 'unsafe-eval' was never actually needed by any
// real browser code: every src/ call site that appeared to need it was
// hiding a plain `import.meta.env.PROD`/`import.meta.env` read inside
// `new Function(...)` solely to dodge a ts-jest parse error (see
// src/lib/env/isProd.ts and viteImportMetaEnv.ts, which replace that
// trick without eval). 'unsafe-inline' on script-src was likewise unused
// in the shipped bundle (index.html's one inline <script> is
// type="application/ld+json", which browsers never execute, so it isn't
// subject to script-src at all). The only two real inline <style> tags
// in the app (InteractiveVisitsMap.tsx, src/app/verify/certificate/[id]/
// page.tsx) are both fully static, so they're allowlisted by SHA-256
// hash instead of needing 'unsafe-inline' for style-src either. In dev,
// Vite's own HMR/Fast Refresh client needs both, so they stay there --
// dev is never internet-exposed, unlike this same config applying to
// production unconditionally before.
const isProductionNodeEnv = process.env.NODE_ENV === 'production';
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: isProductionNodeEnv
        ? ["'self'", "https://www.googletagmanager.com"]
        : ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://www.googletagmanager.com"],
      styleSrc: [
        "'self'",
        "https://fonts.googleapis.com",
        // InteractiveVisitsMap.tsx's route-glow-anim keyframes
        "'sha256-8rNbAlVVB/P+RTNMF8z1eZK73ujtBcdLeE0TVSeilxY='",
        // src/app/verify/certificate/[id]/page.tsx's print stylesheet
        "'sha256-QBQn5PGTSAWhsnVxcSag2e24jlzTJbNqZbio1BYX6FI='",
        ...(isProductionNodeEnv ? [] : ["'unsafe-inline'"])
      ],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      // imgSrc/connectSrc used to wildcard https:/http:/wss:/ws: entirely
      // (another Medium-severity ZAP finding) -- that's wide enough to let
      // an XSS payload exfiltrate data to literally any host over TLS. The
      // frontend's own API calls never need a cross-origin entry here:
      // APIClient.ts always targets the relative '/api' path (same-origin)
      // even in production, never an absolute host. What's actually
      // reached cross-origin from the browser is: Supabase (REST/Storage
      // over https, Realtime over wss -- src/lib/supabase/client.ts),
      // BetterStack's log ingest endpoint (src/lib/monitoring.ts, only
      // when BETTERSTACK_TOKEN is configured), and Google Analytics' gtag
      // beacons (src/lib/analytics.ts, only once a real measurement ID is
      // configured and debugMode is off -- its script tag is already
      // allowlisted on scriptSrc). PayFast/Ozow URLs built in
      // PaymentGateways.ts/WhatsAppFirstDashboard.tsx are navigation
      // targets (an <a href>/redirect to their hosted checkout pages), not
      // fetch()/XHR calls, so they're outside connectSrc's scope entirely.
      // Supabase's project host is only known at deploy time (it's
      // "<project-ref>.supabase.co", not a fixed literal), so it's
      // allowlisted by wildcard subdomain rather than hardcoding one
      // project's ref -- still a fixed, narrow pattern, not an open
      // wildcard across all of https.
      imgSrc: ["'self'", "data:", "blob:", "https://*.supabase.co"],
      connectSrc: [
        "'self'",
        "https://*.supabase.co",
        "wss://*.supabase.co",
        "https://in.logs.betterstack.com",
        "https://www.google-analytics.com",
        "https://*.google-analytics.com",
        "https://*.analytics.google.com"
      ],
      // Both real <iframe> usages in the app (EmailDashboard.tsx's
      // template preview, the certificate verify page's QR scan) point
      // at same-origin paths -- no external host is actually framed.
      frameSrc: ["'self'"],
      // EmbeddableBadge.tsx's generated <iframe> embed code points at a
      // different domain entirely and is meant to be pasted into a
      // THIRD PARTY's own site, where it renders under that site's own
      // CSP -- it has no bearing on frameAncestors here, which instead
      // governs who may frame *this* app. Nothing in this app needs to
      // be iframed by another site, so this closes what was otherwise a
      // clickjacking gap wide enough to let any http(s) site frame it.
      frameAncestors: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: isProductionNodeEnv ? [] : null
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" }
}));

// Strict CORS Allowlist Validation
//
// This repo's own production domain (smme411.biz / www.smme411.biz --
// referenced throughout email templates, SEO meta tags, canonical links)
// was missing from here entirely, relying solely on the ALLOWED_ORIGINS
// env var being set -- which it never was on the real Fly.io deployment.
// Every real browser visit sends an Origin/Referer header on asset
// requests, which the cors() callback below rejects with an Error for any
// origin not in this list; Express's default error handling then returns
// a bare 500 for every single asset request, leaving the page blank for
// every real visitor while curl (which sends no Origin header by default)
// falsely looked healthy. Hardcoded here the same way localhost is for
// dev, rather than depending on an easy-to-forget env var for the one
// domain this app is actually deployed at.
// localhost/127.0.0.1 are intentionally NOT listed here -- they used to
// be hardcoded into this unconditional array, which meant they stayed
// CORS-trusted even in production. The regex fallback below already
// covers both (any port) but only when NODE_ENV !== 'production', which
// is the real dev-only gate; this array should only ever hold origins
// that must be trusted in production too.
const defaultAllowedOrigins = [
  'https://smme411.biz',
  'https://www.smme411.biz',
  'https://smme411.fly.dev'
];
const envAllowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
  : [];
const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...envAllowedOrigins])];

// Was also trusting *.google.com unconditionally -- Google sign-in here
// goes through supabase.auth.signInWithOAuth (GoogleOAuthButton.tsx),
// which redirects through Supabase's own auth endpoint and back to this
// app's own origin; no google.com page ever makes a direct cross-origin
// request to this backend, so that wildcard had no legitimate purpose
// and, combined with credentials: true, let any Google-hosted page send
// this backend credentialed requests. Removed outright. *.run.app
// (a Cloud Run preview/sandbox convenience, same as localhost/127.0.0.1)
// is kept but now gated to non-production, matching this codebase's
// established pattern of dev-only fallbacks that never apply in prod --
// previously it applied unconditionally, so a production deployment
// still trusted every Cloud Run app on the platform, not just its own.
// Read fresh per-request (not hoisted to a module-level const) since
// NODE_ENV is only fixed for the lifetime of a real deployed process --
// tests mutate it per-case and expect this check to follow.
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);

    const isAllowed =
      allowedOrigins.includes(origin) ||
      (process.env.NODE_ENV !== 'production' && (
        origin.endsWith('.run.app') ||
        /^https?:\/\/localhost(:\d+)?$/.test(origin) ||
        /^https?:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)
      ));

    if (isAllowed) {
      return callback(null, origin);
    }
    return callback(new Error(`CORS policy error: Origin ${origin} not allowed`), false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'x-csrf-token',
    'x-signature',
    'x-make-signature',
    'x-hub-signature-256',
    'x-idempotency-key'
  ]
}));

app.use(compression());
app.use(express.json({
  // Captures the exact bytes Express received, before JSON.parse runs,
  // so webhook signature verification (make.js, whatsapp.js, kazang.js)
  // can HMAC the same bytes the sender actually signed instead of
  // re-serializing the already-parsed req.body -- JSON.stringify(
  // JSON.parse(x)) is not guaranteed to reproduce x byte-for-byte (key
  // order, number formatting, whitespace), so the old approach could
  // silently reject a legitimate webhook, and more importantly never
  // proved the verified bytes were the same bytes that got processed.
  verify: (req, res, buf) => {
    req.rawBody = buf;
  },
  // Was left at Express's 100kb default, which a real base64-encoded
  // selfie photo (POST /verify/smile-identity's `selfie` field -- a
  // compressed phone-camera JPEG is typically 200KB-1.5MB raw, ~33%
  // larger again once base64-encoded) would exceed, getting rejected
  // with a 413 before ever reaching that route's own handler. Raised
  // again for POST /bank-statement/upload, which now also takes raw
  // base64 file bytes (to actually store them in Tigris) rather than
  // just a documentUrl reference string -- its own UI advertises "up to
  // 10MB", which is ~13.3MB once base64-encoded. Kept as one shared
  // global limit (rather than fragmenting body-parser configuration per
  // route) so this single parser stays the one place that decides it.
  limit: '15mb'
}));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(cookieParser());
app.use(csrfMiddleware);

// Apply express-rate-limit to API Routes
app.use('/api', apiLimiter);

// Apply tighter rate limits to sensitive operations
app.use('/api/banking', sensitiveLimiter);
app.use('/api/verification', sensitiveLimiter);
// verificationRoutes is also mounted bare at /api below (see that mount's
// own comment -- /api/verify, /api/verify/manual and /api/verify/smile-identity
// are the real, documented/tested public paths), which only matches the
// /api/verification prefix above when accessed via that longer path. The
// bare /api/verify/* path -- the one actually used/tested, and the one
// that can trigger a real, billed third-party biometric API call on
// sensitive ID/biometric data -- was falling through to only the generic
// apiLimiter (300/15min) instead of this tighter limit.
app.use('/api/verify', sensitiveLimiter);
app.use('/api/whatsapp/send-compliance', sensitiveLimiter);
app.use('/api/whatsapp/whatchimp/send', sensitiveLimiter);
app.use('/api/whatsapp/whatchimp/broadcast', sensitiveLimiter);
app.use('/api/crm/campaigns', sensitiveLimiter);
app.use('/api/agency/generate-blog', aiGenerationLimiter);
// Was '/api/ai/advisor/chat' -- aiRoutes (./routes/ai.js) is mounted at
// '/api', not '/api/ai', so the real path is '/api/advisor/chat'. The old
// path never matched a single incoming request, so this limiter never ran.
app.use('/api/advisor/chat', sensitiveLimiter);
// Business Advisor "generate" calls are real, billed Gemini requests too.
app.use('/api/advisor/business', sensitiveLimiter);
// /api/email/send-test and /enqueue can relay real SMTP mail from the
// platform's real domain to arbitrary external addresses -- admin-gated
// already, but that alone has no per-recipient/day throttle beyond the
// generic apiLimiter ceiling above.
app.use('/api/email', sensitiveLimiter);
// Each real call is billed by Exa and admin-gated already
// (requireAdminRole in funders.js) -- this adds defense-in-depth against
// an admin session being used to run up external search costs.
app.use('/api/funders/business-research', sensitiveLimiter);
// Each call can enqueue a real email per business -- cron-secret-gated
// already, same defense-in-depth as /api/advisor/business above.
app.use('/api/scheduled-emails', sensitiveLimiter);
// Triggers real, billed Gemini calls across every business -- cron-secret-gated
// already, same defense-in-depth as the two routes above.
app.use('/api/scheduled-agent-operations', sensitiveLimiter);
// API-key-authenticated (not session-gated) -- the generic apiLimiter
// ceiling alone would let a leaked/guessed key be hammered as fast as the
// IP limit allows.
app.use('/api/partners/me-by-key', sensitiveLimiter);

// --- MOUNT MODULAR API ROUTERS ---
app.use('/api/banking', bankingRoutes);
app.use('/api/investor', investorRoutes);
app.use('/api/investors', investorRoutes);
app.use('/api/sms', smsRoutes);
app.use('/api/smmes', smmeRoutes);
app.use('/api/smme', smmeRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/webhooks/whatsapp', whatsappRoutes);
app.use('/api/make', makeRoutes);
app.use('/api/webhooks/make', makeRoutes);
app.use('/api/agency', agencyRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/intelligence', intelligenceRoutes);
app.use('/api/sponsor', sponsorRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/kazang', kazangRoutes);
app.use('/api/awards', awardsRoutes);
app.use('/api/trust', trustRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/partnerships', partnershipsRoutes);
app.use('/api/mentorship', mentorshipRoutes);
app.use('/api/stokvels', stokvelRoutes);
app.use('/api/peer-referrals', peerReferralRoutes);
app.use('/api/zone-captains', zoneCaptainRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api/automation', automationRoutes);
app.use('/api/municipal', municipalRoutes);
app.use('/api/impact', impactRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/funding', fundingRoutes);
app.use('/api/funding/disbursements', disbursementRoutes);
app.use('/api/funders', fundersRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/pos-gateway', posGatewayRoutes);
app.use('/api/pos-transactions', posTransactionsRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/investor-commitments', investorCommitmentRoutes);
app.use('/api/coach', coachRoutes);
app.use('/api/command-centre', commandCentreRoutes);
app.use('/api/advisor/business', advisorBusinessRoutes);
app.use('/api/scheduled-emails', scheduledEmailsRoutes);
app.use('/api/scheduled-agent-operations', scheduledAgentOperationsRoutes);
app.use('/api/benchmark-snapshots', benchmarkSnapshotsRoutes);
app.use('/api/admin/verification', adminVerificationReviewRoutes);
app.use('/api/admin/business-graph', adminBusinessGraphRoutes);
app.use('/api/admin/business-rules', adminBusinessRulesRoutes);
app.use('/api/admin/system-alerts', adminSystemAlertsRoutes);
app.use('/api/admin/integration-health', adminIntegrationHealthRoutes);
app.use('/api/crm', crmRoutes);

// Dedicated CSRF Token endpoint
app.get('/api/csrf-token', csrfTokenEndpoint);

// Catch-all un-prefixed router mounts -- health.js, ai.js, and agents.js
// have no dedicated /api/<name> mount elsewhere, so this bare /api mount
// is their only one.
app.use('/api', healthRoutes);
app.use('/api', aiRoutes);
app.use('/api', agentRoutes);

// scoring.js and payments.js (both composed into trustRoutes, which is
// also mounted at /api/trust above) additionally need to answer at a
// handful of bare /api/<path> URLs that predate the /api/trust/<path>
// prefix and are still what real callers use:
//   - GET  /api/verification/logs                 (src/components/verification/AuditLog.tsx)
//   - POST /api/financial/recommendations/dismiss  (src/components/financial/FinancialTrustCentre.tsx)
//   - POST /api/financial/recommendations/complete (src/components/financial/FinancialTrustCentre.tsx)
//   - POST /api/payments/ozow/notify               (src/lib/payments/payment-verification.ts, and
//                                                    Ozow's own externally-configured webhook URL --
//                                                    see backend/middleware/csrf.js's exemption for
//                                                    this exact path)
// This used to mount the whole combined trustRoutes (plus a fully
// redundant second mount of verificationRoutes, already composed inside
// trustRoutes) at bare /api and rely on Express falling through
// unmatched prefixed mounts to find these -- functionally equivalent,
// but invisible without tracing router composition across 3 files.
// Mounting the two specific sub-routers that actually need bare
// reachability, explicitly, makes the dependency visible here instead.
app.use('/api', scoringRoutes);
app.use('/api', paymentsRoutes);

// verification.js's own routes DO need bare reachability too -- these
// are the real, documented public API contract (see docs/api.md and
// src/components/docs/DeveloperDocsPage.tsx), not an incidental
// fallthrough:
//   - POST /api/verify                 (public submission entry point)
//   - POST /api/verify/manual          (session-authenticated)
//   - POST /api/verify/smile-identity  (fail-closed biometric gateway;
//                                        tests/integration/api/verification-api.test.ts
//                                        exercises this exact bare path)
app.use('/api', verificationRoutes);

// businessRoutes' own routes are deliberately NOT also mounted bare
// here (confirmed no real caller depends on that -- every caller uses
// the /api/business prefix already mounted above). Bare-mounting
// business.js used to silently shadow core-legacy.js's own POST
// /register below, since business.js defines a catch-all GET /:id and
// GET / that absorbed any single-segment or root /api request not
// claimed by an earlier, more-specific mount.
app.use('/api', coreLegacyRoutes);

// CSRF error handler middleware
app.use((err, req, res, next) => {
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({
      error: 'EBADCSRFTOKEN',
      message: 'Invalid or missing CSRF token. Please refresh the page and include the CSRF token in your request.'
    });
  }
  return next(err);
});

// Catch-all error handler -- previously there was no generic error-handling
// middleware at all, so an error thrown (not caught by a route's own
// try/catch) fell through to Express's built-in default handler: a bare
// stack trace sent to the client and nothing captured anywhere structured,
// let alone reported to Sentry. Every unexpected route error now gets a
// real captured event and a consistent JSON response.
app.use((err, req, res, next) => {
  captureException(err, { path: req.path, method: req.method }).catch(() => {});
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

// Previously nothing caught process-level failures either -- an unhandled
// promise rejection or a genuinely uncaught synchronous exception outside
// any request context (a timer callback, a background job) would only ever
// hit stderr, invisible to any real monitoring.
process.on('unhandledRejection', (reason) => {
  captureException(reason instanceof Error ? reason : new Error(String(reason)), { context: 'unhandledRejection' }).catch(() => {});
});
process.on('uncaughtException', (err) => {
  captureException(err, { context: 'uncaughtException' }).catch(() => {});
});

// Serve frontend index.html/static files
const distPath = path.join(process.cwd(), 'dist');

async function startServer() {
  if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      console.log('[Dev] Programmatic Vite server initialized in Express');
    } catch (err) {
      console.log('[Dev] Vite middleware load skipped:', err.message);
      app.use(express.static(distPath));
      app.use((_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else if (process.env.NODE_ENV === 'production') {
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('[Prod] Serving static folder: dist');
  }

  if (process.env.NODE_ENV !== 'test' && !process.env.JEST_WORKER_ID) {
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`SMME Hub consolidated full-stack server running on http://0.0.0.0:${PORT}`);
    });

    // Scheduled SMS campaigns (POST /api/sms/scheduled) used to just sit in
    // scheduled-sms.json forever -- nothing ever sent them. Check once a
    // minute for anything due.
    const smsInterval = setInterval(() => {
      processScheduledSms().catch((err) => console.error('[Scheduled SMS] processing failed:', err.message));
    }, 60 * 1000);

    // Previously there was no SIGTERM/SIGINT handler at all -- every
    // Fly.io deploy or restart sends SIGTERM first, which with no handler
    // just hard-kills the process: in-flight requests get dropped with no
    // response, and the pg Pool's open connections leak rather than being
    // released cleanly. Drain instead: stop accepting new connections,
    // let in-flight ones finish, stop the SMS poll, close the pool, then
    // exit -- with a hard timeout so a connection that never completes
    // can't block the deploy forever.
    let shuttingDown = false;
    async function gracefulShutdown(signal) {
      if (shuttingDown) return;
      shuttingDown = true;
      console.log(`[Shutdown] ${signal} received, draining connections...`);

      const forceExitTimer = setTimeout(() => {
        console.error('[Shutdown] Graceful drain timed out after 10s, forcing exit.');
        process.exit(1);
      }, 10_000);
      forceExitTimer.unref();

      clearInterval(smsInterval);

      server.close(async (err) => {
        if (err) {
          console.error('[Shutdown] Error closing HTTP server:', err.message);
        }
        try {
          await pool.end();
          console.log('[Shutdown] Database pool closed. Exiting cleanly.');
        } catch (poolErr) {
          console.error('[Shutdown] Error closing database pool:', poolErr.message);
        } finally {
          clearTimeout(forceExitTimer);
          process.exit(0);
        }
      });
    }
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // The AI agent workforce (src/lib/agents/*) previously only ever ran
    // when an admin clicked "Daily Operations" in Command Centre (POST
    // /api/agents/daily-operations) -- nothing invoked it automatically,
    // despite agent-workforce.ts labeling these agents' duties "Daily"/
    // "Weekly". This used to be fixed with an in-process setTimeout/
    // setInterval right here, making it the one scheduled task in this
    // codebase not driven by the same GitHub Actions cron every other
    // scheduled job uses (.github/workflows/scheduled-jobs.yml) -- an
    // in-process timer only fires if this same Node process stays running
    // continuously, so on any restart-heavy host it would silently stop
    // firing with no failure signal, unlike a GitHub Actions run (which
    // goes red and is visible in the Actions tab). Moved to
    // POST /api/scheduled-agent-operations/run (backend/routes/
    // scheduled-agent-operations.js), triggered by activate-cron-jobs.sh
    // the same way the Business Advisor/certificate-expiry/monthly-report
    // tasks already are.
  }
}

startServer();

export { app };
export default app;

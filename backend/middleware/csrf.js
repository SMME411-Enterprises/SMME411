import crypto from 'crypto';
import { doubleCsrf } from 'csrf-csrf';

// csurf is archived/unmaintained upstream, so CSRF protection here is built
// on csrf-csrf's Double Submit Cookie Pattern instead. This app has no
// server-side session store (auth is a Supabase JWT sent as a Bearer
// token, which is itself immune to CSRF and already exempted below), so
// the double-submit token is bound to a random, httpOnly, per-browser
// identifier cookie rather than a session id.
const CSRF_SESSION_COOKIE = 'smme_csid';
const isProd = process.env.NODE_ENV === 'production';

function ensureCsrfSessionId(req, res) {
  let csid = req.cookies && req.cookies[CSRF_SESSION_COOKIE];
  if (!csid) {
    csid = crypto.randomUUID();
    res.cookie(CSRF_SESSION_COOKIE, csid, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      maxAge: 365 * 24 * 60 * 60 * 1000,
    });
    req.cookies = req.cookies || {};
    req.cookies[CSRF_SESSION_COOKIE] = csid;
  }
  return csid;
}

// Read lazily (not captured at module load) because this module is
// imported before backend/server.js calls dotenv.config() — a top-level
// `const` here would permanently see an empty value even when
// INTERNAL_SIGNING_KEY is set via .env.local. By request time,
// checkFailFastWebhookSecrets() in server.js has already run: it exits
// the process if INTERNAL_SIGNING_KEY is still unset in production, so
// the dev fallback below can only ever be reached in local/dev/test, not
// in production (see backend/server.js).
const { generateCsrfToken, doubleCsrfProtection } = doubleCsrf({
  getSecret: () => process.env.INTERNAL_SIGNING_KEY || 'dev_csrf_secret_fallback_smme411_do_not_use_in_production',
  getSessionIdentifier: (req) => ensureCsrfSessionId(req, req.res || req),
  cookieName: isProd ? '__Host-smme.csrf-token' : 'smme.csrf-token',
  cookieOptions: {
    sameSite: 'lax',
    path: '/',
    secure: isProd,
    httpOnly: true,
  },
  // Deliberately a single, explicit source — csrf-csrf's own docs warn
  // against falling back across header/body/query with ||/?? chains, since
  // that reintroduces the class of bug that hurt csurf. The frontend
  // (src/lib/api/APIClient.ts) always sends the token via this header.
  getCsrfTokenFromRequest: (req) => req.headers['x-csrf-token'],
});

/**
 * Strict CSRF Middleware
 *
 * Protects state-changing operations against CSRF.
 * Webhook integrations with HMAC signature validation or requests using custom
 * Authorization Bearer headers (immune to ambient browser credential forgery)
 * are securely excluded.
 */
export function csrfMiddleware(req, res, next) {
  // Express doesn't expose req.res, so hand doubleCsrf's getSessionIdentifier
  // a way to reach the response for cookie-setting via a temporary back-ref.
  req.res = res;

  // 1. Safe HTTP methods - generate token and set client-readable XSRF-TOKEN cookie
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return doubleCsrfProtection(req, res, (err) => {
      if (err) return next(err);
      const token = generateCsrfToken(req, res);
      res.cookie('XSRF-TOKEN', token, {
        httpOnly: false,
        sameSite: 'lax',
        secure: isProd,
      });
      return next();
    });
  }

  // 2. Automated test runner bypass (unless explicitly running CSRF security tests)
  if ((process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID !== undefined) && !process.env.TEST_CSRF) {
    return next();
  }

  // 3. Authenticated API requests using custom Authorization: Bearer token
  // Bearer tokens are immune to CSRF because browsers do not attach them automatically with ambient credentials.
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ') && authHeader.length > 15) {
    return next();
  }

  // 3b. Server-to-server cron calls using the custom x-cron-secret header
  // (backend/middleware/cronAuth.js's requireCronSecret, used by every
  // /api/scheduled-emails/* and /api/advisor/business/* route activate-
  // cron-jobs.sh triggers). Same reasoning as the Bearer-token exemption
  // above: a browser never attaches a custom header like this with ambient
  // credentials, so it can't be forged cross-site. The secret's actual
  // validity is still checked downstream by requireCronSecret -- this only
  // establishes the request isn't a CSRF'd browser request, exactly like
  // the Bearer check above doesn't itself validate the token either.
  const cronSecretHeader = req.headers['x-cron-secret'];
  if (cronSecretHeader) {
    return next();
  }

  // 4. Server-to-server Webhooks & callbacks that have dedicated incoming receiver routes
  // ONLY explicitly designated incoming webhook receiver endpoints with internal signature verification are exempt.
  // Action/dispatch routes (e.g. /api/whatsapp/send-compliance, /whatchimp/send, /whatchimp/broadcast) MUST enforce CSRF or valid Bearer/HMAC auth.
  const isExplicitSignedWebhookReceiver =
    req.path === '/api/whatsapp/webhook' ||
    req.path === '/api/webhooks/whatsapp/webhook' ||
    req.path === '/api/whatsapp/webhook/whatchimp/incoming' ||
    req.path === '/api/webhooks/whatsapp/webhook/whatchimp/incoming' ||
    req.path === '/api/make/webhook' ||
    req.path === '/api/webhooks/make/webhook' ||
    req.path === '/api/kazang/webhook' ||
    req.path === '/api/certificates/payfast-itn' ||
    req.path === '/api/pos-gateway/payfast-itn' ||
    req.path === '/api/sponsor/payments/payfast-itn' ||
    // trust.js's router is mounted both at /api/trust (server.js:266) and,
    // for legacy reasons, bare /api (server.js:297), so Ozow's real notify
    // webhook is reachable at both paths. Without this, Payfast's/Ozow's
    // server-to-server POST (which carries no CSRF cookie/token) was
    // rejected by doubleCsrfProtection before the handler's own HMAC/hash
    // signature check ever ran -- silently breaking real bank-account EFT
    // verification and sponsor payment confirmation despite both handlers'
    // signature logic being correct.
    req.path === '/api/trust/payments/ozow/notify' ||
    req.path === '/api/payments/ozow/notify';

  if (isExplicitSignedWebhookReceiver) {
    return next();
  }

  // 5. Enforce CSRF protection on all other state-changing routes
  return doubleCsrfProtection(req, res, next);
}

/**
 * Dedicated endpoint for frontend clients to obtain active CSRF token
 */
export function csrfTokenEndpoint(req, res) {
  const token = generateCsrfToken(req, res);
  res.json({ success: true, csrfToken: token });
}

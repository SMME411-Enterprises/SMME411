import csrf from 'csurf';

export const csrfProtection = csrf({ 
  cookie: {
    key: '_csrf',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  },
  value: (req) => {
    return (
      (req.body && req.body._csrf) ||
      (req.query && req.query._csrf) ||
      req.headers['csrf-token'] ||
      req.headers['xsrf-token'] ||
      req.headers['x-csrf-token'] ||
      req.headers['x-xsrf-token']
    );
  }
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
  // 1. Safe HTTP methods - generate token and set client-readable XSRF-TOKEN cookie
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return csrfProtection(req, res, (err) => {
      if (err) return next(err);
      if (typeof req.csrfToken === 'function') {
        const token = req.csrfToken();
        res.cookie('XSRF-TOKEN', token, {
          httpOnly: false,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production'
        });
      }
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
    req.path === '/api/kazang/callback' ||
    req.path === '/api/kazang/notify';

  if (isExplicitSignedWebhookReceiver) {
    return next();
  }

  // 5. Enforce CSRF protection on all other state-changing routes
  return csrfProtection(req, res, next);
}

/**
 * Dedicated endpoint for frontend clients to obtain active CSRF token
 */
export function csrfTokenEndpoint(req, res) {
  const token = typeof req.csrfToken === 'function' ? req.csrfToken() : '';
  res.json({ success: true, csrfToken: token });
}


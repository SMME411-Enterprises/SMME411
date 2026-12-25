// src/middleware/rate-limit.ts
import type { Request, Response, NextFunction } from 'express';

// Robust fallback memory-store for rate limits if Redis isn't configured
const localMemoryStore = new Map<string, { count: number; resetAt: number }>();

// Loaded lazily via require(), not a static top-level `import` -- @upstash/redis
// pulls in uncrypto, which ships an ESM-only build that Jest's CommonJS
// transform can't load statically (this broke every integration test that
// transitively imports backend/server.js once this module got a caller).
// src/lib/rate-limit/RateLimiter.ts already uses this same lazy-require
// pattern for the same reason.
let redisClient: any = null;

try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const { Redis } = require('@upstash/redis');
    redisClient = Redis.fromEnv();
  }
} catch (e) {
  console.warn("⚠️ Upstash Redis connection failed to initialize, falling back to local memory store:", e);
}

// These keys used to be placeholder paths ('/api/directory/search',
// '/api/directory/submit', '/api/certificate/validate', '/api/public-profile')
// that never matched any route actually mounted in backend/server.js -- a
// 'directory/submit' endpoint never existed at all (directory listings are
// created via onboarding, not a dedicated submit route), so this limiter
// had zero callers AND its own config didn't line up with real routes even
// if something had called it. Renamed to the real paths in
// backend/routes/public.js, which is where this is now actually wired in.
const rateLimits: Record<string, { windowMs: number; maxRequests: number }> = {
  '/api/public/directory': { windowMs: 60 * 1000, maxRequests: 20 },
  '/api/public/directory/:slug': { windowMs: 60 * 1000, maxRequests: 30 },
  '/api/public/verify/:hash': { windowMs: 60 * 1000, maxRequests: 60 },
  '/api/public/stats': { windowMs: 60 * 1000, maxRequests: 60 },
  '/api/public/success-stories': { windowMs: 60 * 1000, maxRequests: 30 },
  // Same 5-per-15-min ceiling backend/server.js's old express-rate-limit
  // instance used, but backed by this module's Redis sliding window (when
  // UPSTASH_REDIS_REST_URL/TOKEN are configured) instead of a bare
  // in-memory Map -- the previous instance reset on every deploy/restart
  // and wasn't shared across instances, which matters here specifically
  // because this is the one anonymous, unauthenticated, money-costing
  // (real billed Gemini call) AI endpoint in the app.
  '/api/agency/generate-blog': { windowMs: 15 * 60 * 1000, maxRequests: 5 },
  // Public, unauthenticated business-profile read (backend/routes/public.js)
  // and the public partner-application submission (backend/routes/
  // partners.js) -- the same anonymous-abuse concern as the directory/
  // verify endpoints above.
  '/api/public/business/:id': { windowMs: 60 * 1000, maxRequests: 30 },
  '/api/partners/applications': { windowMs: 15 * 60 * 1000, maxRequests: 5 },
  // Make.com event bridge (backend/lib/make-dispatcher.js): /test triggers
  // a real outbound fetch per call (admin-gated, but still real I/O an
  // admin could otherwise hammer); /webhook inserts a row per call and is
  // the one inbound route in this app with no idempotency guard on its
  // own insert, so a cap here limits how fast an unbounded-growth or
  // retry-storm scenario can run even before that's fixed at the DB layer.
  '/api/automation/test': { windowMs: 60 * 1000, maxRequests: 10 },
  '/api/make/webhook': { windowMs: 60 * 1000, maxRequests: 30 },
  // Partner API (requirePartnerApiKey, backend/routes/partners.js) --
  // these previously had no limiter of their own beyond the blanket
  // Express-level sensitiveLimiter on the whole /me-by-key path, which
  // can't tell one partner's traffic from another's. Keyed by partner id
  // (see partnerRateLimit below), not IP, so one partner's volume never
  // throttles another's.
  '/api/partners/me-by-key/business-lookup/:id': { windowMs: 60 * 1000, maxRequests: 30 },
  '/api/partners/me-by-key/referrals': { windowMs: 60 * 1000, maxRequests: 20 }
};

export async function checkRateLimit(endpoint: string, ip: string): Promise<{ allowed: boolean; remaining: number }> {
  const config = rateLimits[endpoint];
  if (!config) return { allowed: true, remaining: Infinity };
  
  const key = `rate_limit:${endpoint}:${ip}`;
  
  if (redisClient) {
    try {
      const current = await redisClient.incr(key);
      if (current === 1) {
        await redisClient.expire(key, config.windowMs / 1000);
      }
      const remaining = Math.max(0, config.maxRequests - current);
      const allowed = current <= config.maxRequests;
      return { allowed, remaining };
    } catch (err) {
      console.warn("⚠️ Upstash Redis error, falling back to local memory store:", err);
    }
  }

  // Local memory store rate-limiting fallback
  const now = Date.now();
  const record = localMemoryStore.get(key);

  if (!record || now > record.resetAt) {
    localMemoryStore.set(key, {
      count: 1,
      resetAt: now + config.windowMs
    });
    return { allowed: true, remaining: config.maxRequests - 1 };
  }

  record.count += 1;
  const remaining = Math.max(0, config.maxRequests - record.count);
  const allowed = record.count <= config.maxRequests;
  return { allowed, remaining };
}

// Express middleware wrapper -- actually calls checkRateLimit() per request
// instead of leaving it a function nothing invokes. Keyed by IP (not user
// id) because this targets anonymous public endpoints (backend/routes/public.js)
// where there's no authenticated user to key on.
export function publicRateLimit(endpoint: string) {
  return async (req: any, res: any, next: any) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const { allowed, remaining } = await checkRateLimit(endpoint, ip);
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    if (!allowed) {
      return res.status(429).json({ success: false, error: 'Too many requests. Please try again shortly.' });
    }
    next();
  };
}

// Same checkRateLimit() budget tracking as publicRateLimit, but keyed by
// the authenticated caller's own id (e.g. req.apiKeyPartner.id) instead of
// IP -- for routes behind a per-caller credential (like requirePartnerApiKey
// in backend/routes/partners.js) where IP is the wrong dimension: several
// partners can legitimately share an IP (same office/NAT), and one
// partner's own traffic can come from many IPs. Must run AFTER the auth
// middleware that sets the id, since it reads it from the request.
export function keyedRateLimit(endpoint: string, getCallerId: (req: Request) => string | null | undefined) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const callerId = getCallerId(req) || 'unknown';
    const { allowed, remaining } = await checkRateLimit(endpoint, callerId);
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    if (!allowed) {
      return res.status(429).json({ success: false, error: 'Too many requests. Please try again shortly.' });
    }
    next();
  };
}

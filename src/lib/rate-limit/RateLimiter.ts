// src/lib/rate-limit/RateLimiter.ts

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export const ENDPOINT_LIMITS: Record<string, RateLimitConfig> = {
  '/api/chat': { windowMs: 60 * 1000, maxRequests: 60 },      // 1 per second average
  '/api/gemini/generate': { windowMs: 60 * 1000, maxRequests: 10 }, // 10 per minute
  '/api/funding': { windowMs: 60 * 1000, maxRequests: 30 },   // 30 per minute
  '/api/compliance': { windowMs: 60 * 1000, maxRequests: 30 },
  '/api/sales': { windowMs: 60 * 1000, maxRequests: 100 },
  '/api/score': { windowMs: 60 * 1000, maxRequests: 60 },
  '/api/whatsapp': { windowMs: 60 * 1000, maxRequests: 50 },
  '/api/auth': { windowMs: 60 * 1000, maxRequests: 15 },
  '/api/verify': { windowMs: 60 * 1000, maxRequests: 10 },
  '/api/advisor': { windowMs: 60 * 1000, maxRequests: 20 },
  '/api/default': { windowMs: 60 * 1000, maxRequests: 100 },
  // Real paths this is now actually wired to (backend/routes/ai.js) --
  // every one of these calls out to Gemini, so per-user limits here are
  // what actually caps one account's ability to run up the Gemini bill.
  '/api/chat/fast': { windowMs: 60 * 1000, maxRequests: 30 },
  '/api/chat/complex': { windowMs: 60 * 1000, maxRequests: 10 },
  '/api/advisor/chat': { windowMs: 60 * 1000, maxRequests: 15 },
  '/api/copilot': { windowMs: 60 * 1000, maxRequests: 20 },
  '/api/copilot/voice': { windowMs: 60 * 1000, maxRequests: 10 },
  '/api/ideas/validate': { windowMs: 60 * 1000, maxRequests: 10 },
  '/api/ideas/generate': { windowMs: 60 * 1000, maxRequests: 10 },
  '/api/gemini/search': { windowMs: 60 * 1000, maxRequests: 20 },
  '/api/gemini/ask': { windowMs: 60 * 1000, maxRequests: 20 },
  '/api/gemini/index': { windowMs: 60 * 1000, maxRequests: 10 },
  // AgentOrchestrator.processRequest's real, billed Gemini calls --
  // previously only sat behind the generic per-IP apiLimiter (300/15min),
  // far looser than every other Gemini-calling route above.
  '/api/agents/request': { windowMs: 60 * 1000, maxRequests: 10 }
};

export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private redis: any = null;

  constructor() {
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.REDIS_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (url && token) {
      try {
        const { Redis } = require('@upstash/redis');
        this.redis = new Redis({ url, token });
        console.log('⚡ [RateLimiter] Distributed Upstash Redis rate limiter initialized.');
      } catch (e: any) {
        console.warn('⚠️ [RateLimiter] Failed to initialize Redis client, falling back to local memory store:', e?.message || e);
      }
    }
  }

  async checkLimit(userId: string, endpoint: string): Promise<boolean> {
    const config = ENDPOINT_LIMITS[endpoint] || ENDPOINT_LIMITS['/api/default'];
    if (!config) return true;

    const key = `ratelimit:${endpoint}:${userId}`;

    // 1. Redis Sliding Window Counter Rate Limiting
    if (this.redis) {
      try {
        const count = await this.redis.incr(key);
        if (count === 1) {
          await this.redis.expire(key, Math.ceil(config.windowMs / 1000));
        }
        if (count > config.maxRequests) {
          console.warn(`🚨 [Redis RateLimiter] Rate limit exceeded for "${userId}" on "${endpoint}" (${count}/${config.maxRequests}).`);
          return false;
        }
        return true;
      } catch (err: any) {
        console.warn('⚠️ [RateLimiter] Redis operation failed, using fallback memory store:', err.message);
      }
    }

    // 2. Local In-Memory Sliding Window Fallback
    const now = Date.now();
    const userRequests = this.requests.get(key) || [];
    const recentRequests = userRequests.filter(t => now - t < config.windowMs);

    if (recentRequests.length >= config.maxRequests) {
      console.warn(`🚨 [Memory RateLimiter] Rate limit exceeded for entity "${userId}" on "${endpoint}" module.`);
      return false;
    }

    recentRequests.push(now);
    this.requests.set(key, recentRequests);

    return true;
  }

  // Get current consumption as percentage to render on debug panel and stats
  getConsumption(userId: string, endpoint: string): { count: number; limit: number; percent: number } {
    const config = ENDPOINT_LIMITS[endpoint] || ENDPOINT_LIMITS['/api/default'];
    if (!config) return { count: 0, limit: 1, percent: 0 };

    const now = Date.now();
    const key = `ratelimit:${endpoint}:${userId}`;
    const userRequests = this.requests.get(key) || [];
    const recentRequests = userRequests.filter(t => now - t < config.windowMs);

    return {
      count: recentRequests.length,
      limit: config.maxRequests,
      percent: Math.round((recentRequests.length / config.maxRequests) * 100)
    };
  }
}

export const rateLimiter = new RateLimiter();

// Express middleware -- this class had real Redis-backed sliding-window
// logic and a passing unit test (tests/security/rate-limiting.test.ts) but
// zero callers anywhere in backend/, so no request ever actually went
// through it. Keyed by the authenticated user's id (these routes all sit
// behind requireAuthenticatedUser), not IP, since the thing worth limiting
// here is "how many expensive Gemini calls can one account make", not
// "how many requests come from one IP" (see src/middleware/rate-limit.ts
// for the IP-keyed anonymous-endpoint version of this).
export function rateLimitMiddleware(endpoint: string) {
  return async (req: any, res: any, next: any) => {
    const userId = req.user?.id || req.ip || 'anonymous';
    const allowed = await rateLimiter.checkLimit(userId, endpoint);
    if (!allowed) {
      return res.status(429).json({ success: false, error: 'Rate limit exceeded. Please slow down and try again shortly.' });
    }
    next();
  };
}


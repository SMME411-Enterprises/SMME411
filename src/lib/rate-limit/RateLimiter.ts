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
  '/api/default': { windowMs: 60 * 1000, maxRequests: 100 }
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


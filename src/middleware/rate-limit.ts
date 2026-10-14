// src/middleware/rate-limit.ts

import { Redis } from '@upstash/redis';

// Robust fallback memory-store for rate limits if Redis isn't configured
const localMemoryStore = new Map<string, { count: number; resetAt: number }>();

let redisClient: Redis | null = null;

try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    redisClient = Redis.fromEnv();
  }
} catch (e) {
  console.warn("⚠️ Upstash Redis connection failed to initialize, falling back to local memory store:", e);
}

const rateLimits: Record<string, { windowMs: number; maxRequests: number }> = {
  '/api/directory/search': { windowMs: 60 * 1000, maxRequests: 20 },
  '/api/directory/submit': { windowMs: 60 * 1000, maxRequests: 5 },
  '/api/verify': { windowMs: 60 * 1000, maxRequests: 60 },
  '/api/certificate/validate': { windowMs: 60 * 1000, maxRequests: 30 },
  '/api/public-profile': { windowMs: 60 * 1000, maxRequests: 30 }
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

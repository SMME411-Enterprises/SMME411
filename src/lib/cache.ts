// src/lib/cache.ts
import Redis from 'ioredis';

let redis: Redis | null = null;
try {
  const redisUrl = typeof process !== 'undefined' ? process.env.REDIS_URL : undefined;
  if (redisUrl) {
    redis = new Redis(redisUrl);
  }
} catch (e) {
  console.warn('[CacheService] Failed to initialize Redis. Falling back to in-memory storage.', e);
}

export class CacheService {
  private readonly DEFAULT_TTL = 300; // 5 minutes
  private memoryCache = new Map<string, { value: string; expiresAt: number }>();
  
  async get<T>(key: string): Promise<T | null> {
    if (redis) {
      try {
        const data = await redis.get(key);
        return data ? JSON.parse(data) : null;
      } catch (e) {
        console.warn(`[CacheService] Redis get failed for key "${key}", using memory fallback.`, e);
      }
    }
    
    const entry = this.memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }
    try {
      return JSON.parse(entry.value);
    } catch {
      return null;
    }
  }
  
  async set(key: string, value: any, ttl: number = this.DEFAULT_TTL): Promise<void> {
    if (redis) {
      try {
        await redis.setex(key, ttl, JSON.stringify(value));
        return;
      } catch (e) {
        console.warn(`[CacheService] Redis set failed for key "${key}".`, e);
      }
    }
    
    const expiresAt = Date.now() + (ttl * 1000);
    this.memoryCache.set(key, { value: JSON.stringify(value), expiresAt });
  }
  
  async delete(key: string): Promise<void> {
    if (redis) {
      try {
        await redis.del(key);
        return;
      } catch (e) {
        console.warn(`[CacheService] Redis delete failed for key "${key}".`, e);
      }
    }
    this.memoryCache.delete(key);
  }
  
  async deletePattern(pattern: string): Promise<void> {
    if (redis) {
      try {
        const keys = await redis.keys(pattern);
        if (keys.length) {
          await redis.del(...keys);
        }
        return;
      } catch (e) {
        console.warn(`[CacheService] Redis deletePattern failed for "${pattern}".`, e);
      }
    }
    
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    for (const key of this.memoryCache.keys()) {
      if (regex.test(key)) {
        this.memoryCache.delete(key);
      }
    }
  }
  
  // Cache wrapper for expensive operations
  async memoize<T>(
    key: string,
    fn: () => Promise<T>,
    ttl: number = this.DEFAULT_TTL
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached) return cached;
    
    const fresh = await fn();
    await this.set(key, fresh, ttl);
    return fresh;
  }
}

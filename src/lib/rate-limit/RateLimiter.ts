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
  '/api/whatsapp': { windowMs: 60 * 1000, maxRequests: 50 }
};

export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  
  async checkLimit(userId: string, endpoint: string): Promise<boolean> {
    const config = ENDPOINT_LIMITS[endpoint];
    if (!config) return true; // No limit for unknown endpoints
    
    const now = Date.now();
    const key = `${userId}:${endpoint}`;
    const userRequests = this.requests.get(key) || [];
    
    // Filter requests within the specified window
    const recentRequests = userRequests.filter(t => now - t < config.windowMs);
    
    if (recentRequests.length >= config.maxRequests) {
      console.warn(`🚨 Rate limit exceeded for entity "${userId}" on "${endpoint}" module.`);
      return false; // Rate limit exceeded!
    }
    
    // Add current request stamp
    recentRequests.push(now);
    this.requests.set(key, recentRequests);
    
    return true;
  }

  // Get current consumption as percentage to render on debug panel and stats
  getConsumption(userId: string, endpoint: string): { count: number; limit: number; percent: number } {
    const config = ENDPOINT_LIMITS[endpoint];
    if (!config) return { count: 0, limit: 1, percent: 0 };

    const now = Date.now();
    const key = `${userId}:${endpoint}`;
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

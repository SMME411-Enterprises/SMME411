// src/lib/rate-limit/PublicRateLimiter.ts

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export const PUBLIC_ENDPOINT_LIMITS: Record<string, RateLimitConfig> = {
  '/api/verify': { windowMs: 60 * 1000, maxRequests: 15 },       // Max 15 verification lookups per minute
  '/api/business/search': { windowMs: 60 * 1000, maxRequests: 30 } // Max 30 public searches per minute
};

export class PublicRateLimiter {
  private ipRequests: Map<string, number[]> = new Map();

  async checkLimit(ipAddress: string, endpoint: string): Promise<boolean> {
    const config = PUBLIC_ENDPOINT_LIMITS[endpoint];
    if (!config) return true; // No limit configured

    const now = Date.now();
    const key = `${ipAddress}:${endpoint}`;
    const requests = this.ipRequests.get(key) || [];

    // Filter requests within current window
    const recentRequests = requests.filter(t => now - t < config.windowMs);

    if (recentRequests.length >= config.maxRequests) {
      console.warn(`🚨 Anonymous Rate limit exceeded for IP: "${ipAddress}" on public endpoint "${endpoint}".`);
      return false;
    }

    recentRequests.push(now);
    this.ipRequests.set(key, recentRequests);
    return true;
  }
}

export const publicRateLimiter = new PublicRateLimiter();

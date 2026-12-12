// tests/security/rate-limiting.test.ts
import { RateLimiter } from '../../src/lib/rate-limit/RateLimiter';

describe('API rate limiting rules verification', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter();
  });

  test('should allow requests within limit', async () => {
    // '/api/gemini/generate' limit is 10 per minute
    for (let i = 0; i < 10; i++) {
      const allowed = await limiter.checkLimit('user_123', '/api/gemini/generate');
      expect(allowed).toBe(true);
    }
  });

  test('should block requests above limit', async () => {
    // '/api/gemini/generate' limit is 10 per minute
    for (let i = 0; i < 10; i++) {
      await limiter.checkLimit('user_456', '/api/gemini/generate');
    }
    
    // The 11th request should be blocked
    const allowed = await limiter.checkLimit('user_456', '/api/gemini/generate');
    expect(allowed).toBe(false);
  });

  test('should track consumption percentage correctly', async () => {
    const endpoint = '/api/gemini/generate';
    const userId = 'user_789';
    
    // Initial consumption
    let stats = limiter.getConsumption(userId, endpoint);
    expect(stats.count).toBe(0);
    expect(stats.limit).toBe(10);
    expect(stats.percent).toBe(0);

    // After 5 requests
    for (let i = 0; i < 5; i++) {
      await limiter.checkLimit(userId, endpoint);
    }

    stats = limiter.getConsumption(userId, endpoint);
    expect(stats.count).toBe(5);
    expect(stats.limit).toBe(10);
    expect(stats.percent).toBe(50);
  });
});


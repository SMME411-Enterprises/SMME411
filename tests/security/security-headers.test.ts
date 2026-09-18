// tests/security/security-headers.test.ts
import { securityMiddleware } from '../../src/middleware/security';

const mockHeadersMap = new Map<string, string>();

jest.mock('next/server', () => {
  return {
    NextRequest: jest.fn(),
    NextResponse: {
      next: jest.fn().mockImplementation(() => ({
        headers: {
          set: (key: string, val: string) => mockHeadersMap.set(key, val),
          get: (key: string) => mockHeadersMap.get(key)
        }
      }))
    }
  };
}, { virtual: true });

describe('Security Headers verification', () => {
  beforeEach(() => {
    mockHeadersMap.clear();
  });

  test('should ensure standard security headers are applied by middleware', () => {
    // Invoke middleware with a dummy request
    securityMiddleware({} as any);

    // Verify all critical security headers are configured correctly
    expect(mockHeadersMap.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(mockHeadersMap.get('X-Content-Type-Options')).toBe('nosniff');
    expect(mockHeadersMap.get('X-XSS-Protection')).toBe('1; mode=block');
    expect(mockHeadersMap.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    
    const csp = mockHeadersMap.get('Content-Security-Policy');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");

    const hsts = mockHeadersMap.get('Strict-Transport-Security');
    expect(hsts).toContain('max-age=63072000');
  });
});


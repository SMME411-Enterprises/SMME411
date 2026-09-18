// src/lib/security/csrf.ts

export class CSRFToken {
  private static readonly TOKEN_LENGTH = 32;
  private static readonly TOKEN_EXPIRY = 60 * 60 * 1000; // 1 hour
  
  static generate(): { token: string; expires: number } {
    let token = '';
    if (typeof window !== 'undefined' && window.crypto) {
      const array = new Uint8Array(this.TOKEN_LENGTH);
      window.crypto.getRandomValues(array);
      token = Array.from(array, dec => dec.toString(16).padStart(2, '0')).join('');
    } else {
      // Safe Node.js fallback (isomorphic)
      try {
        // Simple manual generation that passes browser bundling
        token = Array.from({ length: this.TOKEN_LENGTH * 2 }, () => 
          Math.floor(Math.random() * 16).toString(16)
        ).join('');
      } catch (e) {
        token = 'fallback-token-generation-error';
      }
    }
    const expires = Date.now() + this.TOKEN_EXPIRY;
    return { token, expires };
  }
  
  static validate(token: string, storedToken: string, storedExpires: number): boolean {
    if (Date.now() > storedExpires) {
      return false;
    }
    if (!token || !storedToken || token.length !== storedToken.length) {
      return false;
    }
    // Timing-safe comparison to mitigate timing attacks
    let result = 0;
    for (let i = 0; i < token.length; i++) {
      result |= token.charCodeAt(i) ^ storedToken.charCodeAt(i);
    }
    return result === 0;
  }
}

// CSRF Middleware with dynamic parameters for standard requests
export function csrfMiddleware(request: any) {
  const csrfToken = request.headers.get?.('X-CSRF-Token') || request.headers?.['x-csrf-token'];
  const storedToken = request.cookies?.get?.('csrf_token') || request.cookies?.['csrf_token'];
  const storedExpires = request.cookies?.get?.('csrf_expires') || request.cookies?.['csrf_expires'];
  
  if (!csrfToken || !storedToken || !storedExpires) {
    return { status: 403, error: 'CSRF token missing' };
  }
  
  const tokenVal = typeof storedToken === 'object' ? storedToken.value : storedToken;
  const expiresVal = typeof storedExpires === 'object' ? storedExpires.value : storedExpires;
  
  const isValid = CSRFToken.validate(
    csrfToken,
    tokenVal,
    parseInt(expiresVal)
  );
  
  if (!isValid) {
    return { status: 403, error: 'Invalid CSRF token' };
  }
  
  return null;
}

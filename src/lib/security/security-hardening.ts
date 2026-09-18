export class SecurityHardening {
  // Configures security headers for HTTP responses
  static getSecurityHeaders(): Record<string, string> {
    return {
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https: wss:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests;",
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Content-Type-Options': 'nosniff',
      'X-XSS-Protection': '1; mode=block'
    };
  }

  // Schema input validation helper
  static validateInput(data: any, schema: { parse: (val: any) => any }): { valid: boolean; data?: any; error?: string } {
    try {
      const validated = schema.parse(data);
      return { valid: true, data: validated };
    } catch (error: any) {
      return { valid: false, error: error.message || 'Validation error' };
    }
  }

  // Header verification for requests
  static async checkSecurityHeaders(request: Request): Promise<boolean> {
    const headers = request.headers;
    const requiredHeaders = [
      'user-agent',
      'accept'
    ];

    for (const header of requiredHeaders) {
      if (!headers.get(header)) {
        return false;
      }
    }

    return true;
  }

  // Scans input parameters for sensitive leak patterns (like exposed JWTs or private API keys)
  static async scanForSecrets(text: string): Promise<string[]> {
    const patterns = [
      /eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/, // JWT
      /sk-[a-zA-Z0-9_-]+/, // API keys
      /GHSA-[a-zA-Z0-9]+/, // GitHub secrets
      /[a-f0-9]{32,}/, // Likely API keys
    ];

    const found: string[] = [];
    for (const pattern of patterns) {
      const matches = text.match(pattern);
      if (matches) {
        found.push(...matches);
      }
    }

    return found;
  }

  static generateCSRFToken(): string {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint8Array(32);
      window.crypto.getRandomValues(arr);
      return Array.from(arr, b => b.toString(16).padStart(2, '0')).join('');
    }
    return Math.random().toString(36).substring(2) + Date.now().toString(36) + Math.random().toString(36).substring(2);
  }

  static validateCSRFToken(token: string, storedToken: string): boolean {
    if (!token || !storedToken || token.length !== storedToken.length) return false;
    let result = 0;
    for (let i = 0; i < token.length; i++) {
      result |= token.charCodeAt(i) ^ storedToken.charCodeAt(i);
    }
    return result === 0;
  }
}

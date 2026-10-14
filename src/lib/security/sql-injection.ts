// src/lib/security/sql-injection.ts
export class SQLInjectionProtection {
  private static readonly SQL_PATTERNS = [
    /(\b)(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|TRUNCATE|EXEC|EXECUTE)(\b)/i,
    /(\b)(OR|AND)\s+['"]?\w+['"]?\s*=\s*['"]?\w+['"]?/i,
    /(\b)(UNION)(\b)\s+(\b)(SELECT)(\b)/i,
    /--/
  ];
  
  static detectSQLInjection(input: string): boolean {
    if (typeof input !== 'string') return false;
    
    // Check each pattern
    for (const pattern of this.SQL_PATTERNS) {
      if (pattern.test(input)) {
        return true;
      }
    }
    
    // Check for SQL comment syntax
    if (input.includes('/*') || input.includes('*/')) {
      return true;
    }
    
    // Check for stacked queries
    if (input.includes(';') && input.split(';').length > 2) {
      const parts = input.split(';').filter(p => p.trim().length > 0);
      if (parts.length > 1) {
        return true;
      }
    }
    
    return false;
  }
  
  static sanitize(input: any): any {
    if (typeof input === 'string') {
      // Remove potentially dangerous characters
      return input
        .replace(/['"\\]/g, '')
        .replace(/;/g, '')
        .replace(/--/g, '');
    }
    
    if (typeof input === 'object' && input !== null) {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(input)) {
        sanitized[key] = this.sanitize(value);
      }
      return sanitized;
    }
    
    return input;
  }
}
export default SQLInjectionProtection;

// tests/security/sql-injection.test.ts
import { SQLInjectionProtection } from '../../src/lib/security/sql-injection';

describe('SQL Injection sanitization verification', () => {
  test('should detect various SQL injection patterns', () => {
    // Standard SQL injection tautologies
    expect(SQLInjectionProtection.detectSQLInjection("1' OR '1'='1")).toBe(true);
    expect(SQLInjectionProtection.detectSQLInjection('1" OR "1"="1')).toBe(true);
    expect(SQLInjectionProtection.detectSQLInjection("admin' --")).toBe(true);
    
    // Command stacking
    expect(SQLInjectionProtection.detectSQLInjection("1; DROP TABLE users;--")).toBe(true);
    
    // SQL comments
    expect(SQLInjectionProtection.detectSQLInjection("SELECT * FROM users /* comment */")).toBe(true);
    
    // UNION based injection
    expect(SQLInjectionProtection.detectSQLInjection("1 UNION SELECT username, password FROM users")).toBe(true);
    
    // Safe inputs
    expect(SQLInjectionProtection.detectSQLInjection("john.doe@example.com")).toBe(false);
    expect(SQLInjectionProtection.detectSQLInjection("just a standard search term")).toBe(false);
  });

  test('should sanitize input objects and strings securely', () => {
    const rawInput = "1' OR 1=1;--";
    const sanitized = SQLInjectionProtection.sanitize(rawInput);
    
    // Sanitized string should not contain ', ", \, ;, or --
    expect(sanitized).not.toContain("'");
    expect(sanitized).not.toContain(";");
    expect(sanitized).not.toContain("--");
    expect(sanitized).toBe("1 OR 1=1");
    
    // Nested object sanitization
    const maliciousObject = {
      username: "admin'--",
      profile: {
        bio: "Just an ordinary user; DROP TABLE profiles;--"
      },
      age: 30
    };
    
    const sanitizedObject = SQLInjectionProtection.sanitize(maliciousObject);
    expect(sanitizedObject.username).toBe("admin");
    expect(sanitizedObject.profile.bio).toBe("Just an ordinary user DROP TABLE profiles");
    expect(sanitizedObject.age).toBe(30);
  });
});


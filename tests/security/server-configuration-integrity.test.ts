// tests/security/server-configuration-integrity.test.ts
import fs from 'fs';
import path from 'path';

describe('Server Security Configuration Integrity Checks', () => {
  const rootDir = path.resolve(__dirname, '../..');
  const serverPath = path.join(rootDir, 'backend', 'server.js');
  const csrfPath = path.join(rootDir, 'backend', 'middleware', 'csrf.js');
  const whatsappRoutePath = path.join(rootDir, 'backend', 'routes', 'whatsapp.js');

  test('server.js must retain fail-fast startup check for webhook secrets', () => {
    const serverCode = fs.readFileSync(serverPath, 'utf8');
    expect(serverCode).toMatch(/checkFailFastWebhookSecrets\s*\(\s*\)/);
  });

  test('server.js must retain Helmet and Content Security Policy directives', () => {
    const serverCode = fs.readFileSync(serverPath, 'utf8');
    expect(serverCode).toMatch(/app\.use\(\s*helmet\(/);
    expect(serverCode).toMatch(/contentSecurityPolicy:\s*\{/);
    expect(serverCode).toMatch(/defaultSrc:\s*\["'self'"\]/);
  });

  test('server.js must retain strict CORS configuration', () => {
    const serverCode = fs.readFileSync(serverPath, 'utf8');
    expect(serverCode).toMatch(/app\.use\(\s*cors\(/);
    expect(serverCode).toMatch(/credentials:\s*true/);
  });

  test('server.js must retain CSRF protection and CSRF token endpoint', () => {
    const serverCode = fs.readFileSync(serverPath, 'utf8');
    expect(serverCode).toMatch(/app\.use\(\s*csrfMiddleware\s*\)/);
    expect(serverCode).toMatch(/app\.get\(\s*['"]\/api\/csrf-token['"]/);
  });

  test('server.js must retain multi-tiered rate limiting (global + sensitive)', () => {
    const serverCode = fs.readFileSync(serverPath, 'utf8');
    expect(serverCode).toMatch(/app\.use\(\s*['"]\/api['"],\s*apiLimiter\s*\)/);
    expect(serverCode).toMatch(/app\.use\(\s*['"]\/api\/banking['"],\s*sensitiveLimiter\s*\)/);
    expect(serverCode).toMatch(/app\.use\(\s*['"]\/api\/verification['"],\s*sensitiveLimiter\s*\)/);
  });

  test('server.js must rate-limit the public, unauthenticated generate-blog AI endpoint more tightly than sensitiveLimiter', () => {
    const serverCode = fs.readFileSync(serverPath, 'utf8');
    expect(serverCode).toMatch(/app\.use\(\s*['"]\/api\/agency\/generate-blog['"],\s*aiGenerationLimiter\s*\)/);
    // Backed by src/middleware/rate-limit.ts's Redis-capable publicRateLimit
    // (not a bare in-memory express-rate-limit instance) -- see that
    // module's rateLimits map for the actual 5-per-15-min ceiling.
    expect(serverCode).toMatch(/const aiGenerationLimiter = publicRateLimit\(\s*['"]\/api\/agency\/generate-blog['"]\s*\)/);
    const rateLimitTsPath = path.join(rootDir, 'src', 'middleware', 'rate-limit.ts');
    const rateLimitTsCode = fs.readFileSync(rateLimitTsPath, 'utf8');
    const limiterDef = rateLimitTsCode.match(/'\/api\/agency\/generate-blog':\s*\{[\s\S]*?\}/);
    expect(limiterDef).toBeTruthy();
    expect(limiterDef![0]).toMatch(/maxRequests:\s*5\b/);
  });

  test('csrf.js must not exempt routes simply based on /api/whatsapp or /api/make path prefixes', () => {
    const csrfCode = fs.readFileSync(csrfPath, 'utf8');
    expect(csrfCode).not.toContain("req.path.startsWith('/api/whatsapp')");
    expect(csrfCode).not.toContain("req.path.startsWith('/api/make')");
  });

  test('whatsapp.js must protect outbound compliance and broadcast endpoints with auth guards', () => {
    const whatsappCode = fs.readFileSync(whatsappRoutePath, 'utf8');
    expect(whatsappCode).toMatch(/router\.post\(\s*['"]\/send-compliance['"],\s*requireWhatsAppAdminOrAuth/);
    expect(whatsappCode).toMatch(/router\.post\(\s*['"]\/whatchimp\/send['"],\s*requireWhatsAppAdminOrAuth/);
    expect(whatsappCode).toMatch(/router\.post\(\s*['"]\/whatchimp\/broadcast['"],\s*requireWhatsAppAdminOrAuth/);
  });
});

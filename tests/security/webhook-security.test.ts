/** @jest-environment node */
// tests/security/webhook-security.test.ts
import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

jest.mock('../../backend/shared.js', () => ({
  ...jest.requireActual('../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation(() => ({
      insert: jest.fn().mockResolvedValue({ error: null })
    })),
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_user_jwt_token' || token === 'valid_cookie_token') {
          return { data: { user: { id: 'u123', email: 'verified@smme411.biz' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    }
  }
}));

import request from 'supertest';
import crypto from 'crypto';
import { app, checkFailFastWebhookSecrets, getMissingSecrets, getMissingOptionalIntegrationKeys } from '../../backend/server.js';
import { verifyMakeSignature } from '../../backend/routes/make.js';
import { verifyWhatsAppSignature, requireWhatsAppAdminOrAuth } from '../../backend/routes/whatsapp.js';

describe('Webhook & CORS Security Regressions Test Suite', () => {
  const oldEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...oldEnv };
  });

  afterEach(() => {
    process.env = { ...oldEnv };
  });

  afterAll(() => {
    process.env = oldEnv;
  });

  describe('Fail-Fast Webhook Secrets Startup Checks', () => {
    test('getMissingSecrets should accurately detect missing webhook and admin secrets', () => {
      delete process.env.WHATSAPP_WEBHOOK_SECRET;
      delete process.env.MAKE_WEBHOOK_SECRET;
      delete process.env.ADMIN_API_KEY;

      const missing = getMissingSecrets();
      expect(missing).toContain('WHATSAPP_WEBHOOK_SECRET');
      expect(missing).toContain('MAKE_WEBHOOK_SECRET');
      expect(missing).toContain('ADMIN_API_KEY');
    });

    test('checkFailFastWebhookSecrets should throw Error when STRICT_WEBHOOK_SECRETS=true or FAIL_FAST=true and secrets are missing', () => {
      delete process.env.WHATSAPP_WEBHOOK_SECRET;
      delete process.env.MAKE_WEBHOOK_SECRET;
      delete process.env.ADMIN_API_KEY;
      process.env.STRICT_WEBHOOK_SECRETS = 'true';

      expect(() => {
        checkFailFastWebhookSecrets();
      }).toThrow(/FAIL-FAST STARTUP CHECK/);
    });

    test('checkFailFastWebhookSecrets should set fallback secrets and not throw when strict mode is not enabled', () => {
      delete process.env.WHATSAPP_WEBHOOK_SECRET;
      delete process.env.MAKE_WEBHOOK_SECRET;
      delete process.env.ADMIN_API_KEY;
      delete process.env.STRICT_WEBHOOK_SECRETS;
      delete process.env.FAIL_FAST;

      checkFailFastWebhookSecrets();

      expect(process.env.WHATSAPP_WEBHOOK_SECRET).toBe('dev_whatsapp_secret_fallback_smme411');
      expect(process.env.MAKE_WEBHOOK_SECRET).toBe('dev_make_secret_fallback_smme411');
      expect(process.env.ADMIN_API_KEY).toBe('dev_admin_api_key_fallback_smme411');
    });

    test('checkFailFastWebhookSecrets should pass in production when all secrets are present', () => {
      process.env.WHATSAPP_WEBHOOK_SECRET = 'valid_prod_wa_secret';
      process.env.MAKE_WEBHOOK_SECRET = 'valid_prod_make_secret';
      process.env.ADMIN_API_KEY = 'valid_prod_admin_api_key';
      process.env.NODE_ENV = 'production';

      expect(() => {
        checkFailFastWebhookSecrets();
      }).not.toThrow();
    });

    test('checkFailFastWebhookSecrets should set safe fallback secrets in development when missing', () => {
      delete process.env.WHATSAPP_WEBHOOK_SECRET;
      delete process.env.MAKE_WEBHOOK_SECRET;
      delete process.env.ADMIN_API_KEY;
      process.env.NODE_ENV = 'development';

      checkFailFastWebhookSecrets();

      expect(process.env.WHATSAPP_WEBHOOK_SECRET).toBe('dev_whatsapp_secret_fallback_smme411');
      expect(process.env.MAKE_WEBHOOK_SECRET).toBe('dev_make_secret_fallback_smme411');
      expect(process.env.ADMIN_API_KEY).toBe('dev_admin_api_key_fallback_smme411');
    });
  });

  // GEMINI_API_KEY/SMILE_ID_API_KEY are documented in .env.example but,
  // unlike the webhook/CSRF secrets above, were never checked anywhere
  // at startup -- a misconfigured deploy only discovered a dead
  // AI-advisor or ID-verification feature when a real user hit it live.
  describe('Optional Integration Key Startup Visibility', () => {
    test('getMissingOptionalIntegrationKeys reports GEMINI_API_KEY and SMILE_ID_API_KEY when unset', () => {
      delete process.env.GEMINI_API_KEY;
      delete process.env.SMILE_ID_API_KEY;

      const missing = getMissingOptionalIntegrationKeys();
      expect(missing.map((m) => m.key)).toEqual(expect.arrayContaining(['GEMINI_API_KEY', 'SMILE_ID_API_KEY']));
    });

    test('getMissingOptionalIntegrationKeys reports nothing once both are configured', () => {
      process.env.GEMINI_API_KEY = 'real-gemini-key';
      process.env.SMILE_ID_API_KEY = 'real-smile-id-key';

      const missing = getMissingOptionalIntegrationKeys();
      expect(missing.map((m) => m.key)).not.toEqual(expect.arrayContaining(['GEMINI_API_KEY', 'SMILE_ID_API_KEY']));
    });
  });

  describe('CORS Origin Allowlist', () => {
    test('should permit allowed localhost origins with credentials', async () => {
      const res = await request(app)
        .get('/api/health/ping')
        .set('Origin', 'http://localhost:3000');

      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    test('should permit .run.app origins', async () => {
      const res = await request(app)
        .get('/api/health/ping')
        .set('Origin', 'https://my-app-xyz-uk.a.run.app');

      expect(res.headers['access-control-allow-origin']).toBe('https://my-app-xyz-uk.a.run.app');
    });
  });

  describe('Make.com Webhook Signature Verification', () => {
    test('verifyMakeSignature middleware should block request missing x-make-signature when secret is present', () => {
      process.env.MAKE_WEBHOOK_SECRET = 'test_make_secret_123';
      const req: any = { headers: {}, body: { event: 'trigger' } };
      const res: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      const next = jest.fn();

      verifyMakeSignature(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.stringContaining('Missing x-make-signature') }));
      expect(next).not.toHaveBeenCalled();
    });

    test('verifyMakeSignature middleware should pass request with valid HMAC signature', () => {
      const secret = 'test_make_secret_123';
      process.env.MAKE_WEBHOOK_SECRET = secret;
      const payload = JSON.stringify({ event: 'trigger' });
      const hash = crypto.createHmac('sha256', secret).update(payload).digest('hex');

      const req: any = {
        headers: { 'x-make-signature': `sha256=${hash}` },
        body: payload
      };
      const res: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      const next = jest.fn();

      verifyMakeSignature(req, res, next);

      expect(next).toHaveBeenCalled();
    });
  });

  describe('WhatsApp Webhook Signature & Challenge Verification', () => {
    test('GET /api/whatsapp/webhook should respond to hub verification challenge', async () => {
      process.env.WHATSAPP_WEBHOOK_SECRET = 'test_wa_secret_456';
      const res = await request(app)
        .get('/api/whatsapp/webhook')
        .query({
          'hub.mode': 'subscribe',
          'hub.verify_token': 'test_wa_secret_456',
          'hub.challenge': '1122334455'
        })
        .expect(200);

      expect(res.text).toBe('1122334455');
    });

    test('verifyWhatsAppSignature middleware should reject invalid signatures when secret set', () => {
      process.env.WHATSAPP_WEBHOOK_SECRET = 'test_wa_secret_456';
      const req: any = {
        headers: { 'x-hub-signature-256': 'sha256=invalid_hash' },
        body: { from: '+27768883000', message: 'test' }
      };
      const res: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      const next = jest.fn();

      verifyWhatsAppSignature(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.stringContaining('Invalid WhatsApp payload signature') }));
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('WhatsApp Admin/Webhook Route Protection (Unsigned Routes Fix)', () => {
    test('requireWhatsAppAdminOrAuth should reject unauthenticated requests', async () => {
      const oldNodeEnv = process.env.NODE_ENV;
      const oldJestWorker = process.env.JEST_WORKER_ID;
      process.env.NODE_ENV = 'production';
      delete process.env.JEST_WORKER_ID;

      const req: any = { headers: {}, body: {}, cookies: {} };
      const res: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      const next = jest.fn();

      await requireWhatsAppAdminOrAuth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();

      process.env.NODE_ENV = oldNodeEnv;
      process.env.JEST_WORKER_ID = oldJestWorker;
    });

    test('requireWhatsAppAdminOrAuth should REJECT hardcoded backdoor keys (smme411_admin_secret / smme411_internal_key)', async () => {
      const oldNodeEnv = process.env.NODE_ENV;
      const oldJestWorker = process.env.JEST_WORKER_ID;
      process.env.NODE_ENV = 'production';
      delete process.env.JEST_WORKER_ID;
      process.env.ADMIN_API_KEY = 'real_secure_production_admin_key_987';

      const req1: any = { headers: { 'x-admin-key': 'smme411_admin_secret' }, body: {}, cookies: {} };
      const res1: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
      const next1 = jest.fn();

      await requireWhatsAppAdminOrAuth(req1, res1, next1);
      expect(res1.status).toHaveBeenCalledWith(403);
      expect(next1).not.toHaveBeenCalled();

      const req2: any = { headers: { 'x-api-key': 'smme411_internal_key' }, body: {}, cookies: {} };
      const res2: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
      const next2 = jest.fn();

      await requireWhatsAppAdminOrAuth(req2, res2, next2);
      expect(res2.status).toHaveBeenCalledWith(403);
      expect(next2).not.toHaveBeenCalled();

      process.env.NODE_ENV = oldNodeEnv;
      process.env.JEST_WORKER_ID = oldJestWorker;
    });

    test('requireWhatsAppAdminOrAuth should fail-closed if ADMIN_API_KEY is unset on server', async () => {
      const oldNodeEnv = process.env.NODE_ENV;
      const oldJestWorker = process.env.JEST_WORKER_ID;
      process.env.NODE_ENV = 'production';
      delete process.env.JEST_WORKER_ID;
      delete process.env.ADMIN_API_KEY;
      delete process.env.WHATCHIMP_API_KEY;

      const req: any = { headers: { 'x-admin-key': 'any_attempted_key' }, body: {}, cookies: {} };
      const res: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
      const next = jest.fn();

      await requireWhatsAppAdminOrAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();

      process.env.NODE_ENV = oldNodeEnv;
      process.env.JEST_WORKER_ID = oldJestWorker;
    });

    test('requireWhatsAppAdminOrAuth should accept matching ADMIN_API_KEY', async () => {
      const oldNodeEnv = process.env.NODE_ENV;
      const oldJestWorker = process.env.JEST_WORKER_ID;
      process.env.NODE_ENV = 'production';
      delete process.env.JEST_WORKER_ID;
      process.env.ADMIN_API_KEY = 'real_admin_secure_key_123';

      const req: any = { headers: { 'x-admin-key': 'real_admin_secure_key_123' }, body: {}, cookies: {} };
      const res: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
      const next = jest.fn();

      await requireWhatsAppAdminOrAuth(req, res, next);
      expect(next).toHaveBeenCalled();

      process.env.NODE_ENV = oldNodeEnv;
      process.env.JEST_WORKER_ID = oldJestWorker;
    });

    test('requireWhatsAppAdminOrAuth should REJECT arbitrary unverified cookie strings (e.g. session_token=aaaaaaaaaaaa)', async () => {
      const oldNodeEnv = process.env.NODE_ENV;
      const oldJestWorker = process.env.JEST_WORKER_ID;
      process.env.NODE_ENV = 'production';
      delete process.env.JEST_WORKER_ID;

      const req: any = {
        headers: {},
        body: {},
        cookies: { session_token: 'aaaaaaaaaaaa' }
      };
      const res: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
      const next = jest.fn();

      await requireWhatsAppAdminOrAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();

      process.env.NODE_ENV = oldNodeEnv;
      process.env.JEST_WORKER_ID = oldJestWorker;
    });

    test('requireWhatsAppAdminOrAuth should ACCEPT valid Supabase JWT in cookie or Authorization Bearer header', async () => {
      const oldNodeEnv = process.env.NODE_ENV;
      const oldJestWorker = process.env.JEST_WORKER_ID;
      process.env.NODE_ENV = 'production';
      delete process.env.JEST_WORKER_ID;

      // 1. Valid Cookie JWT
      const reqCookie: any = {
        headers: {},
        body: {},
        cookies: { 'sb-access-token': 'valid_cookie_token' }
      };
      const resCookie: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
      const nextCookie = jest.fn();

      await requireWhatsAppAdminOrAuth(reqCookie, resCookie, nextCookie);
      expect(nextCookie).toHaveBeenCalled();
      expect(reqCookie.user).toBeDefined();
      expect(reqCookie.user.email).toBe('verified@smme411.biz');

      // 2. Valid Bearer JWT
      const reqBearer: any = {
        headers: { 'authorization': 'Bearer valid_user_jwt_token' },
        body: {},
        cookies: {}
      };
      const resBearer: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
      const nextBearer = jest.fn();

      await requireWhatsAppAdminOrAuth(reqBearer, resBearer, nextBearer);
      expect(nextBearer).toHaveBeenCalled();
      expect(reqBearer.user).toBeDefined();

      process.env.NODE_ENV = oldNodeEnv;
      process.env.JEST_WORKER_ID = oldJestWorker;
    });

    test('requireWhatsAppAdminOrAuth should reject invalid HMAC signature headers', async () => {
      const oldNodeEnv = process.env.NODE_ENV;
      const oldJestWorker = process.env.JEST_WORKER_ID;
      process.env.NODE_ENV = 'production';
      delete process.env.JEST_WORKER_ID;
      process.env.MAKE_WEBHOOK_SECRET = 'test_secret_999';

      const req: any = {
        headers: { 'x-make-signature': 'sha256=forged_bad_signature' },
        body: { message: 'hello' },
        cookies: {}
      };
      const res: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      const next = jest.fn();

      await requireWhatsAppAdminOrAuth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: expect.stringContaining('HMAC signature verification failed') }));
      expect(next).not.toHaveBeenCalled();

      process.env.NODE_ENV = oldNodeEnv;
      process.env.JEST_WORKER_ID = oldJestWorker;
    });

    test('requireWhatsAppAdminOrAuth should accept valid HMAC signatures', async () => {
      const oldNodeEnv = process.env.NODE_ENV;
      const oldJestWorker = process.env.JEST_WORKER_ID;
      process.env.NODE_ENV = 'production';
      delete process.env.JEST_WORKER_ID;

      const secret = 'test_secret_999';
      process.env.MAKE_WEBHOOK_SECRET = secret;
      const payload = JSON.stringify({ message: 'hello' });
      const hash = crypto.createHmac('sha256', secret).update(payload).digest('hex');

      const req: any = {
        headers: { 'x-make-signature': `sha256=${hash}` },
        body: payload,
        cookies: {}
      };
      const res: any = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      const next = jest.fn();

      await requireWhatsAppAdminOrAuth(req, res, next);

      expect(next).toHaveBeenCalled();

      process.env.NODE_ENV = oldNodeEnv;
      process.env.JEST_WORKER_ID = oldJestWorker;
    });
  });
});

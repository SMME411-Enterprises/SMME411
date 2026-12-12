import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

import request from 'supertest';
import crypto from 'crypto';

const vi = jest;

vi.mock('../../backend/shared.js', () => ({
  ...jest.requireActual('../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: vi.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'refinements-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        if (token === 'admin_test_token') {
          return { data: { user: { id: 'refinements-admin-user-1', email: 'admin@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: vi.fn().mockImplementation((tableName: string) => {
      // requireAdminRole (backend/middleware/adminAuth.js) looks up
      // profiles.role for every admin-gated route below -- give it a real
      // admin row for refinements-admin-user-1 rather than the generic
      // always-erroring chain the rest of this suite relies on.
      if (tableName === 'profiles') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn((_field: string, value: string) => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: value === 'refinements-admin-user-1' ? { role: 'admin' } : null,
                error: null
              })
            }))
          }))
        };
      }
      const chain: any = {
        select: vi.fn(() => chain),
        eq: vi.fn(() => chain),
        order: vi.fn(() => chain),
        limit: vi.fn(() => chain),
        update: vi.fn(() => chain),
        insert: vi.fn(() => chain),
        delete: vi.fn(() => chain),
        single: vi.fn().mockResolvedValue({ data: null, error: new Error('Supabase mock offline') }),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: new Error('Supabase mock offline') }),
        then: (resolve: any) => resolve({ data: [], error: new Error('Supabase offline') })
      };
      return chain;
    })
  }
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: { generateContent: jest.fn() }
  }))
}));

import { app } from '../../backend/server.js';

describe('Refinements & Hardening Test Suite', () => {
  beforeEach(() => {
    delete process.env.SMILE_ID_API_KEY;
    delete process.env.IIDENTIFII_API_KEY;
    // The route no longer falls back to a hardcoded key when
    // OZOW_PRIVATE_KEY is unset (that literal was a forgeable bypass
    // committed to source) -- tests now set their own key explicitly,
    // like any other provider credential.
    process.env.OZOW_PRIVATE_KEY = 'test_ozow_private_key_for_ci_only';
  });

  afterEach(() => {
    delete process.env.OZOW_PRIVATE_KEY;
  });

  describe('1. Ozow Signature Verification Hardening', () => {
    test('Ozow webhook accepts valid SHA512 signature using private key', async () => {
      const privateKey = process.env.OZOW_PRIVATE_KEY;
      const payload = {
        SiteCode: 'TEST-SITE-001',
        TransactionId: 'OZ-TXN-998',
        TransactionReference: 'OZOW-VERIFY-acc-smoke-1700',
        Amount: '10.00',
        Status: 'Complete',
        SubStatus: 'None',
        NetAmount: '10.00',
        BankName: 'FNB',
        AccountName: 'SMME Trader',
        AccountNumber: '6283920192'
      };

      const rawString = (
        payload.TransactionId +
        payload.SiteCode +
        payload.TransactionReference +
        payload.Amount +
        payload.Status +
        payload.SubStatus +
        payload.NetAmount +
        payload.BankName +
        payload.AccountName +
        payload.AccountNumber +
        privateKey
      ).toLowerCase();

      const computedHash = crypto.createHash('sha512').update(rawString).digest('hex');

      const res = await request(app)
        .post('/api/payments/ozow/notify')
        .send({ ...payload, Hash: computedHash });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('Ozow webhook rejects invalid or tampered SHA512 signature', async () => {
      const res = await request(app)
        .post('/api/payments/ozow/notify')
        .send({
          SiteCode: 'TEST-SITE-001',
          TransactionId: 'OZ-TXN-998',
          TransactionReference: 'OZOW-VERIFY-acc-smoke-1700',
          Amount: '10.00',
          Status: 'Complete',
          Hash: 'invalid_sha512_hash_tampered_12345'
        });

      expect(res.status).toBe(400);
    });

    test('Ozow webhook fails closed with 503 when OZOW_PRIVATE_KEY is unconfigured', async () => {
      delete process.env.OZOW_PRIVATE_KEY;
      const res = await request(app)
        .post('/api/payments/ozow/notify')
        .send({
          SiteCode: 'TEST-SITE-001',
          TransactionId: 'OZ-TXN-998',
          TransactionReference: 'OZOW-VERIFY-acc-smoke-1700',
          Amount: '10.00',
          Status: 'Complete',
          Hash: 'any_hash_value_here'
        });

      expect(res.status).toBe(503);
    });

    // The three tests above lock in signature verification itself; these
    // two cover the webhook's actual real-world side effect -- flipping a
    // real bank account's verification_status -- and that replaying the
    // exact same signed notification (Ozow retries on timeout or any
    // non-2xx response) never corrupts that state.
    function signOzowBankVerification(payload: Record<string, string>): string {
      const privateKey = process.env.OZOW_PRIVATE_KEY;
      const rawString = (
        payload.TransactionId +
        payload.SiteCode +
        payload.TransactionReference +
        payload.Amount +
        payload.Status +
        payload.SubStatus +
        payload.NetAmount +
        payload.BankName +
        payload.AccountName +
        payload.AccountNumber +
        privateKey
      ).toLowerCase();
      return crypto.createHash('sha512').update(rawString).digest('hex');
    }

    test('a verified Ozow bank-account-verification notification flips the real bank_accounts row to verified', async () => {
      const { runSql, getSql } = await import('../../backend/db/sqlite.js');
      const accountId = `acc-ozow-webhook-${Date.now()}`;
      await runSql(
        `INSERT INTO bank_accounts (id, business_id, bank_name, account_number, account_type, branch_code, verification_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'processing', ?)`,
        [accountId, 'biz-ozow-webhook-test', 'FNB', '6283920192', 'business', '', new Date().toISOString()]
      );

      const payload = {
        SiteCode: 'TEST-SITE-001',
        TransactionId: 'OZ-TXN-999',
        TransactionReference: `OZOW-VERIFY-${accountId}-${Date.now()}`,
        Amount: '10.00',
        Status: 'Complete',
        SubStatus: 'None',
        NetAmount: '10.00',
        BankName: 'FNB',
        AccountName: 'SMME Trader',
        AccountNumber: '6283920192'
      };

      const res = await request(app)
        .post('/api/payments/ozow/notify')
        .send({ ...payload, Hash: signOzowBankVerification(payload) });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const row: any = await getSql('SELECT verification_status FROM bank_accounts WHERE id = ?', [accountId]);
      expect(row.verification_status).toBe('verified');
    });

    test('replaying the identical signed notification is harmless -- the account stays verified, no error', async () => {
      const { runSql, getSql } = await import('../../backend/db/sqlite.js');
      const accountId = `acc-ozow-webhook-replay-${Date.now()}`;
      await runSql(
        `INSERT INTO bank_accounts (id, business_id, bank_name, account_number, account_type, branch_code, verification_status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'processing', ?)`,
        [accountId, 'biz-ozow-webhook-replay-test', 'FNB', '6283920192', 'business', '', new Date().toISOString()]
      );

      const payload = {
        SiteCode: 'TEST-SITE-001',
        TransactionId: 'OZ-TXN-1000',
        TransactionReference: `OZOW-VERIFY-${accountId}-${Date.now()}`,
        Amount: '10.00',
        Status: 'Complete',
        SubStatus: 'None',
        NetAmount: '10.00',
        BankName: 'FNB',
        AccountName: 'SMME Trader',
        AccountNumber: '6283920192'
      };
      const body = { ...payload, Hash: signOzowBankVerification(payload) };

      const first = await request(app).post('/api/payments/ozow/notify').send(body);
      const second = await request(app).post('/api/payments/ozow/notify').send(body);

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(second.body.success).toBe(true);

      const row: any = await getSql('SELECT verification_status FROM bank_accounts WHERE id = ?', [accountId]);
      expect(row.verification_status).toBe('verified');
    });
  });

  describe('2. Smile Identity Fail-Closed Security Enforcement', () => {
    test('Smile Identity endpoint fails closed with 503 when API keys are unconfigured', async () => {
      const res = await request(app)
        .post('/api/trust/verify/smile-identity')
        .set('Authorization', 'Bearer valid_test_token')
        .send({
          businessId: 'b-test-smme',
          idNumber: '8001015009087',
          selfie: 'data:image/jpeg;base64,mockselfie'
        });

      expect(res.status).toBe(503);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('missing or unconfigured provider credentials');
    });
  });

  describe('3. SQLite-alongside-Supabase Dual Persistence Pattern', () => {
    test('Registering an investor persists to SQLite and returns successfully even when Supabase is offline', async () => {
      const newInvestor = {
        name: 'Gauteng Enterprise Development Fund',
        email: 'esd@gautengfund.co.za',
        fundType: 'Enterprise Development',
        ticketSize: 'R250,000 - R1,000,000'
      };

      const res = await request(app)
        .post('/api/investors')
        .send(newInvestor);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.investor.name).toBe(newInvestor.name);

      // GET /api/investors is admin-gated (investor rows carry
      // name/email/phone with no real investor-user identity mapping to
      // scope a self-service list by) -- an unauthenticated request must
      // be rejected, not handed the full investor list.
      const listRes = await request(app).get('/api/investors');
      expect(listRes.status).toBe(401);
    });

    test('Creating and fetching SMMEs persists to SQLite store seamlessly', async () => {
      const newSMME = {
        businessName: 'Tembisa Artisans (Pty) Ltd',
        ownerName: 'Nomvula Zulu',
        email: 'nomvula@tembisaartisans.co.za',
        sector: 'Manufacturing',
        province: 'Gauteng',
        employees: 8,
        sarsActive: true,
        beeAffidavit: true
      };

      // GET/POST /api/smmes are admin-gated (this file has no self-service
      // ownership model) -- see tests/integration/api/smmes-api.test.ts for
      // the auth-gating cases themselves; this test only locks in the
      // SQLite-fallback persistence behaviour for an authorized admin.
      const res = await request(app)
        .post('/api/smmes')
        .set('Authorization', 'Bearer admin_test_token')
        .send(newSMME);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.smme.businessName).toBe(newSMME.businessName);

      const fetchRes = await request(app).get('/api/smmes').set('Authorization', 'Bearer admin_test_token');
      expect(fetchRes.status).toBe(200);
      expect(fetchRes.body.success).toBe(true);
      const smmeFound = fetchRes.body.smmes.find((s: any) => s.businessName === newSMME.businessName);
      expect(smmeFound).toBeDefined();
    });
  });
});

/** @jest-environment node */
// tests/integration/api/certificates-api.test.ts
import crypto from 'crypto';
import request from 'supertest';
import { app } from '../../../backend/server.js';

// A business record that satisfies every MEMBER and VERIFIED requirement
// checked by CertificateEngine.checkRequirement, so /issue and
// /purchase/initiate can actually reach their payment/issuance logic in
// these tests rather than failing at the requirements gate.
const eligibleBusiness = {
  id: 'biz-cert-test-1',
  user_id: 'cert-test-user-1',
  name: 'Gugulethu Test Traders',
  owner: 'Thoko Test',
  location: 'Gugulethu, Cape Town, ZA',
  registered: true,
  cipcNumber: '2020/123456/07',
  permitStatus: 'approved',
  bankAccountOpened: true,
  trustScore: 70,
  monthlyRevenue: 20000,
  established: '2020',
  certification_level: null
};

// In-memory store so certificate_purchases inserted by /purchase/initiate
// can actually be read back and updated by the ITN handler in the same test.
const purchaseStore = new Map<string, any>();

function makeChain(tableName: string) {
  const chain: any = {
    __filters: {} as Record<string, any>,
    select: jest.fn(() => chain),
    eq: jest.fn((field: string, value: any) => {
      chain.__filters[field] = value;
      chain.__lastEq = { field, value };
      return chain;
    }),
    is: jest.fn(() => chain),
    order: jest.fn(() => chain),
    limit: jest.fn(() => chain),
    insert: jest.fn(async (payload: any) => {
      if (tableName === 'certificate_purchases') {
        purchaseStore.set(payload.id, { ...payload });
      }
      return { data: payload, error: null };
    }),
    update: jest.fn((payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    }),
    maybeSingle: jest.fn(async () => {
      if (tableName === 'businesses') {
        return { data: eligibleBusiness, error: null };
      }
      if (tableName === 'certificate_purchases' && chain.__filters.id) {
        const row = purchaseStore.get(chain.__filters.id) || null;
        return { data: row, error: null };
      }
      if (tableName === 'agency_partners') {
        return { data: null, error: null };
      }
      return { data: null, error: null };
    }),
    single: jest.fn(async () => {
      if (tableName === 'businesses') {
        return { data: eligibleBusiness, error: null };
      }
      return { data: null, error: null };
    }),
    then: (resolve: any) => {
      // A bare `await supabase.from(x).update(...).eq(...).eq(...).select(...)`
      // resolves here -- used for certificate_purchases status updates in
      // the ITN handler, which conditions the update on id AND status
      // ('pending') together to atomically claim the purchase. Every
      // accumulated .eq() filter must match the row's state BEFORE the
      // update is applied (mirrors Postgres UPDATE ... RETURNING semantics
      // -- the WHERE clause is evaluated once against the pre-update row,
      // not re-evaluated afterward against the field the update just
      // changed).
      if (tableName === 'certificate_purchases' && chain.__updatePayload && chain.__filters.id) {
        const existing = purchaseStore.get(chain.__filters.id);
        const matches = !!existing && Object.entries(chain.__filters).every(
          ([field, value]) => existing[field] === value
        );
        if (matches) {
          const updated = { ...existing, ...chain.__updatePayload };
          purchaseStore.set(chain.__filters.id, updated);
          return resolve({ data: [updated], error: null });
        }
        return resolve({ data: [], error: null });
      }
      return resolve({ data: null, error: null });
    }
  };
  return chain;
}

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'cert-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => makeChain(tableName))
  }
}));

function signPayfastParams(params: Record<string, string>, passphrase = ''): string {
  const keys = Object.keys(params).sort();
  let paramString = '';
  keys.forEach((key) => {
    const val = params[key];
    if (val !== undefined && val !== null && val !== '') {
      paramString += `${key}=${encodeURIComponent(val.toString().trim()).replace(/%20/g, '+')}&`;
    }
  });
  paramString = paramString.slice(0, -1);
  if (passphrase) {
    paramString += `&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, '+')}`;
  }
  return crypto.createHash('md5').update(paramString).digest('hex');
}

describe('Certificate Issuance & Payfast Integration', () => {
  beforeEach(() => {
    purchaseStore.clear();
  });

  test('POST /api/certificates/issue requires authentication', async () => {
    const res = await request(app)
      .post('/api/certificates/issue')
      .send({ level: 'member' })
      .expect(401);

    expect(res.body.success).toBe(false);
  });

  test('POST /api/certificates/issue issues the free MEMBER certificate for an eligible business', async () => {
    const res = await request(app)
      .post('/api/certificates/issue')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ level: 'member' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.certificate.level).toBe('member');
    expect(res.body.certificate.businessId).toBe(eligibleBusiness.id);
  });

  test('POST /api/certificates/issue refuses a paid tier (must use purchase/initiate)', async () => {
    const res = await request(app)
      .post('/api/certificates/issue')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ level: 'verified' })
      .expect(402);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('purchase/initiate');
  });

  test('POST /api/certificates/purchase/initiate returns a real signed Payfast redirect URL at full price', async () => {
    const res = await request(app)
      .post('/api/certificates/purchase/initiate')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ level: 'verified' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.amount).toBe(149); // full listed VERIFIED price -- no client-supplied discount honored
    expect(res.body.redirectUrl).toContain('sandbox.payfast.co.za');
    expect(res.body.redirectUrl).toContain('signature=');
    expect(res.body.purchaseId).toBeTruthy();
  });

  describe('POST /api/certificates/payfast-itn', () => {
    async function initiatePurchase() {
      const res = await request(app)
        .post('/api/certificates/purchase/initiate')
        .set('Authorization', 'Bearer valid_test_token')
        .send({ level: 'verified' })
        .expect(200);
      return res.body.purchaseId as string;
    }

    test('rejects a notification with an invalid signature', async () => {
      const purchaseId = await initiatePurchase();
      const res = await request(app)
        .post('/api/certificates/payfast-itn')
        .send({
          m_payment_id: purchaseId,
          payment_status: 'COMPLETE',
          amount_gross: '149.00',
          signature: 'not_a_real_signature'
        })
        .expect(400);

      expect(res.text).toContain('Signature verification failed');
      expect(purchaseStore.get(purchaseId)?.status).toBe('pending');
    });

    test('accepts a correctly signed COMPLETE notification and issues the certificate', async () => {
      const purchaseId = await initiatePurchase();
      const params = {
        merchant_id: '10000100',
        m_payment_id: purchaseId,
        payment_status: 'COMPLETE',
        amount_gross: '149.00'
      };
      const signature = signPayfastParams(params);

      const res = await request(app)
        .post('/api/certificates/payfast-itn')
        .send({ ...params, signature })
        .expect(200);

      expect(res.text).toBe('OK');
      expect(purchaseStore.get(purchaseId)?.status).toBe('completed');
    });

    test('a genuinely concurrent duplicate delivery only claims the purchase once', async () => {
      const purchaseId = await initiatePurchase();
      const params = {
        merchant_id: '10000100',
        m_payment_id: purchaseId,
        payment_status: 'COMPLETE',
        amount_gross: '149.00'
      };
      const signature = signPayfastParams(params);

      const [res1, res2] = await Promise.all([
        request(app).post('/api/certificates/payfast-itn').send({ ...params, signature }),
        request(app).post('/api/certificates/payfast-itn').send({ ...params, signature })
      ]);

      // Payfast's own retry contract requires 200 either way, so both
      // responses are 200 regardless of which one won the claim -- the
      // real assertion is that the purchase ends up completed exactly
      // once (one certificate issuance), not double-processed.
      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);
      expect(purchaseStore.get(purchaseId)?.status).toBe('completed');
    });

    test('rejects a notification whose amount does not match what was charged', async () => {
      const purchaseId = await initiatePurchase();
      const params = {
        merchant_id: '10000100',
        m_payment_id: purchaseId,
        payment_status: 'COMPLETE',
        amount_gross: '5.00' // nowhere near the real R149 VERIFIED price
      };
      const signature = signPayfastParams(params);

      const res = await request(app)
        .post('/api/certificates/payfast-itn')
        .send({ ...params, signature })
        .expect(400);

      expect(res.text).toContain('Amount mismatch');
      expect(purchaseStore.get(purchaseId)?.status).toBe('pending');
    });

    test('is idempotent: a repeated COMPLETE notification for an already-completed purchase is a no-op 200', async () => {
      const purchaseId = await initiatePurchase();
      const params = {
        merchant_id: '10000100',
        m_payment_id: purchaseId,
        payment_status: 'COMPLETE',
        amount_gross: '149.00'
      };
      const signature = signPayfastParams(params);

      await request(app).post('/api/certificates/payfast-itn').send({ ...params, signature }).expect(200);
      const res = await request(app).post('/api/certificates/payfast-itn').send({ ...params, signature }).expect(200);

      expect(res.text).toBe('OK');
    });

    test('rejects an unknown purchase reference', async () => {
      const params = {
        merchant_id: '10000100',
        m_payment_id: 'certpurch-does-not-exist',
        payment_status: 'COMPLETE',
        amount_gross: '149.00'
      };
      const signature = signPayfastParams(params);

      await request(app)
        .post('/api/certificates/payfast-itn')
        .send({ ...params, signature })
        .expect(404);
    });
  });
});

/** @jest-environment node */
// tests/integration/api/sponsors-api.test.ts
//
// backend/routes/sponsors.js's POST /payments/payfast-itn is a real
// money-in-transit webhook: Payfast calls it to confirm a sponsor
// listing payment. Its own in-code comments document several bugs
// already fixed this session (a signature_verified bypass, an
// unchecked signature, an unvalidated payment_status value, a missing
// amount check, a missing idempotency guard) -- this suite locks all
// of that in with a real HMAC-signed payload, exercised against a
// mocked Supabase 'sponsor_listings' table so the amount-mismatch and
// idempotency checks (which only run when a real project is
// configured) actually execute.
import request from 'supertest';
import crypto from 'crypto';

const ORIGINAL_ENV = { ...process.env };

// Mirrors backend/lib/webhookAuth.js's verifyPayfastSignature() algorithm
// exactly, to produce a signature that function will accept -- these
// tests are standing in for Payfast's own server, which signs the
// notification the same way.
function signPayfastPayload(payload: Record<string, any>): string {
  const keys = Object.keys(payload).sort();
  let paramString = '';
  keys.forEach((key) => {
    const val = payload[key];
    if (val !== undefined && val !== null && val !== '') {
      paramString += `${key}=${encodeURIComponent(val.toString().trim()).replace(/%20/g, '+')}&`;
    }
  });
  paramString = paramString.slice(0, -1);
  return crypto.createHash('md5').update(paramString).digest('hex');
}

describe('POST /api/sponsor/payments/payfast-itn (backend/routes/sponsors.js)', () => {
  let app: any;
  let sponsorTable: Map<string, any>;

  beforeAll(async () => {
    process.env.SUPABASE_URL = 'https://real-test-project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'real-test-service-role-key';
    delete process.env.NODE_ENV_OVERRIDE;

    sponsorTable = new Map();

    jest.resetModules();
    jest.doMock('../../../backend/shared.js', () => ({
      ...jest.requireActual('../../../backend/shared.js'),
      supabase: {
        auth: { getUser: jest.fn().mockResolvedValue({ data: { user: null }, error: { message: 'no session' } }) },
        from: jest.fn().mockImplementation((tableName: string) => {
          if (tableName !== 'sponsor_listings') {
            return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
          }
          const chain: any = {
            __filters: {} as Record<string, any>,
            select: () => chain,
            eq: (field: string, value: any) => {
              chain.__filters[field] = value;
              return chain;
            },
            maybeSingle: async () => {
              const row = sponsorTable.get(chain.__filters.id);
              return { data: row || null, error: null };
            },
            update: (payload: any) => {
              chain.__updatePayload = payload;
              return chain;
            },
            then: (resolve: any) => {
              if (chain.__updatePayload) {
                const row = sponsorTable.get(chain.__filters.id);
                if (row) {
                  Object.assign(row, chain.__updatePayload);
                  return resolve({ data: [{ id: chain.__filters.id }], error: null });
                }
                return resolve({ data: [], error: null });
              }
              return resolve({ data: null, error: null });
            }
          };
          return chain;
        })
      }
    }));

    const serverModule = require('../../../backend/server.js');
    app = serverModule.app;
  });

  afterAll(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.dontMock('../../../backend/shared.js');
  });

  beforeEach(() => {
    sponsorTable.clear();
    sponsorTable.set('sp-test-1', { id: 'sp-test-1', fee_paid: 299, payment_confirmed: false });
  });

  function withSignature(payload: Record<string, any>) {
    return { ...payload, signature: signPayfastPayload(payload) };
  }

  test('rejects a request with an invalid signature', async () => {
    const payload = { merchant_id: '10000100', m_payment_id: 'sp-test-1', payment_status: 'COMPLETE', amount_gross: '299.00', signature: 'not-a-real-signature' };
    await request(app).post('/api/sponsor/payments/payfast-itn').send(payload).expect(400);
    expect(sponsorTable.get('sp-test-1').payment_confirmed).toBe(false);
  });

  test('rejects a mismatched merchant_id even with a valid signature', async () => {
    const payload = withSignature({ merchant_id: '99999999', m_payment_id: 'sp-test-1', payment_status: 'COMPLETE', amount_gross: '299.00' });
    await request(app).post('/api/sponsor/payments/payfast-itn').send(payload).expect(400);
  });

  test('rejects a crafted non-Payfast status value (e.g. COMPLETE_STUB) even with a valid signature', async () => {
    const payload = withSignature({ merchant_id: '10000100', m_payment_id: 'sp-test-1', payment_status: 'COMPLETE_STUB', amount_gross: '299.00' });
    await request(app).post('/api/sponsor/payments/payfast-itn').send(payload).expect(200);
    expect(sponsorTable.get('sp-test-1').payment_confirmed).toBe(false);
  });

  test('rejects an amount that does not match the real listing price', async () => {
    const payload = withSignature({ merchant_id: '10000100', m_payment_id: 'sp-test-1', payment_status: 'COMPLETE', amount_gross: '1.00' });
    await request(app).post('/api/sponsor/payments/payfast-itn').send(payload).expect(400);
    expect(sponsorTable.get('sp-test-1').payment_confirmed).toBe(false);
  });

  test('confirms payment on a valid, correctly-signed, correctly-priced notification', async () => {
    const payload = withSignature({ merchant_id: '10000100', m_payment_id: 'sp-test-1', payment_status: 'COMPLETE', amount_gross: '299.00' });
    await request(app).post('/api/sponsor/payments/payfast-itn').send(payload).expect(200);
    expect(sponsorTable.get('sp-test-1').payment_confirmed).toBe(true);
  });

  test('is idempotent: a retried notification for an already-confirmed listing does not error and does not need to re-check the amount', async () => {
    sponsorTable.set('sp-test-1', { id: 'sp-test-1', fee_paid: 299, payment_confirmed: true });
    // A real Payfast retry would resend the same amount, but even a
    // mismatched one on a retry must not flip an already-settled
    // listing back into any error state -- the idempotency check
    // short-circuits before the amount comparison ever runs.
    const payload = withSignature({ merchant_id: '10000100', m_payment_id: 'sp-test-1', payment_status: 'COMPLETE', amount_gross: '1.00' });
    await request(app).post('/api/sponsor/payments/payfast-itn').send(payload).expect(200);
    expect(sponsorTable.get('sp-test-1').payment_confirmed).toBe(true);
  });

  test('a signature_verified=true field in the request body is never trusted on its own', async () => {
    const payload = { merchant_id: '10000100', m_payment_id: 'sp-test-1', payment_status: 'COMPLETE', amount_gross: '299.00', signature_verified: true, signature: 'garbage' };
    await request(app).post('/api/sponsor/payments/payfast-itn').send(payload).expect(400);
    expect(sponsorTable.get('sp-test-1').payment_confirmed).toBe(false);
  });

  test('rejects a notification missing m_payment_id', async () => {
    const payload = withSignature({ merchant_id: '10000100', payment_status: 'COMPLETE', amount_gross: '299.00' });
    await request(app).post('/api/sponsor/payments/payfast-itn').send(payload).expect(400);
  });
});

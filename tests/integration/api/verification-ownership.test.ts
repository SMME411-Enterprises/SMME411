/** @jest-environment node */
// tests/integration/api/verification-ownership.test.ts
//
// backend/routes/trust/verification.js's /verify/manual, /verify/cipc,
// /verify/sars, /verify/bank, /verify/identity used to take `businessId`
// straight from the request body and award real trust-score points to
// whatever business id was sent, with no check that the authenticated
// caller actually owned that business -- any signed-in user could boost
// an arbitrary business's trust score. They now always resolve the
// caller's own business server-side (getOrCreateOwnBusiness) and ignore
// any businessId in the body entirely.
//
// Also covers: /verify/cipc and /verify/sars now fail closed (503) in
// production for the same format-only check /verify/manual already
// blocks there, and the leftover 'timeout' test hack that shipped to
// production is gone.
import request from 'supertest';

const OWN_BUSINESS = { id: 'own-biz-1', user_id: 'verification-owner-test-1' };
const ATTACKER_TARGET_BUSINESS_ID = 'victim-biz-999';

const verifyElementMock = jest.fn().mockResolvedValue({ success: true, newScore: 600, level: 'SILVER', pointsAwarded: 20 });

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'verification-owner-test-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      insert: jest.fn().mockResolvedValue({ data: null, error: null }),
      single: jest.fn().mockResolvedValue({ data: null, error: null })
    }))
  }
}));

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  getOrCreateOwnBusiness: jest.fn().mockResolvedValue(OWN_BUSINESS)
}));

jest.mock('../../../src/lib/trust/trust-stack-service.js', () => ({
  TrustStackService: jest.fn().mockImplementation(() => ({
    verifyElement: (...args: any[]) => verifyElementMock(...args)
  }))
}));

import { app } from '../../../backend/server.js';

describe('Verification route ownership (backend/routes/trust/verification.js)', () => {
  const ORIGINAL_ENV = process.env.NODE_ENV;

  beforeEach(() => {
    verifyElementMock.mockClear();
    process.env.NODE_ENV = 'test';
  });

  afterAll(() => {
    process.env.NODE_ENV = ORIGINAL_ENV;
  });

  test('/verify/manual (CIPC) ignores a client-supplied businessId and awards points to the caller\'s own business', async () => {
    await request(app)
      .post('/api/trust/verify/manual')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ businessId: ATTACKER_TARGET_BUSINESS_ID, type: 'CIPC', value: '2021/123456/07' })
      .expect(200);

    expect(verifyElementMock).toHaveBeenCalledWith(OWN_BUSINESS.id, 'cipc', expect.anything());
  });

  test('/verify/bank ignores a client-supplied businessId and awards points to the caller\'s own business', async () => {
    await request(app)
      .post('/api/trust/verify/bank')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ businessId: ATTACKER_TARGET_BUSINESS_ID, bankName: 'FNB', accountNumber: '1234567890' })
      .expect(200);

    expect(verifyElementMock).toHaveBeenCalledWith(OWN_BUSINESS.id, 'bank', expect.anything());
  });

  test('/verify/identity ignores a client-supplied businessId and awards points to the caller\'s own business', async () => {
    await request(app)
      .post('/api/trust/verify/identity')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ businessId: ATTACKER_TARGET_BUSINESS_ID, idNumber: '8804125089083' })
      .expect(200);

    expect(verifyElementMock).toHaveBeenCalledWith(OWN_BUSINESS.id, 'identity', expect.anything());
  });

  test('/verify/cipc ignores a client-supplied businessId and awards points to the caller\'s own business', async () => {
    await request(app)
      .post('/api/trust/verify/cipc')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ businessId: ATTACKER_TARGET_BUSINESS_ID, registrationNumber: '2021/123456/07' })
      .expect(200);

    expect(verifyElementMock).toHaveBeenCalledWith(OWN_BUSINESS.id, 'cipc', expect.anything());
  });

  test('/verify/sars ignores a client-supplied businessId and awards points to the caller\'s own business', async () => {
    await request(app)
      .post('/api/trust/verify/sars')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ businessId: ATTACKER_TARGET_BUSINESS_ID, taxNumber: '9012345678' })
      .expect(200);

    expect(verifyElementMock).toHaveBeenCalledWith(OWN_BUSINESS.id, 'sars', expect.anything());
  });

  test('/verify/cipc fails closed (503) in production instead of awarding points for a format-only check', async () => {
    process.env.NODE_ENV = 'production';
    const res = await request(app)
      .post('/api/trust/verify/cipc')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ registrationNumber: '2021/123456/07' })
      .expect(503);

    expect(res.body.success).toBe(false);
    expect(verifyElementMock).not.toHaveBeenCalled();
  });

  test('/verify/sars fails closed (503) in production instead of awarding points for a format-only check', async () => {
    process.env.NODE_ENV = 'production';
    const res = await request(app)
      .post('/api/trust/verify/sars')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ taxNumber: '9012345678' })
      .expect(503);

    expect(res.body.success).toBe(false);
    expect(verifyElementMock).not.toHaveBeenCalled();
  });

  test('the leftover "timeout" test hack no longer short-circuits /verify/cipc with a fake 504', async () => {
    const res = await request(app)
      .post('/api/trust/verify/cipc')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ registrationNumber: 'timeout' })
      .expect(400);

    // Falls through to real format validation (the string "timeout" is
    // not a valid CIPC number) instead of a fabricated gateway timeout.
    expect(res.status).not.toBe(504);
    expect(res.body.success).toBe(false);
  });

  test('the leftover "timeout" test hack no longer short-circuits /verify/sars with a fake 504', async () => {
    const res = await request(app)
      .post('/api/trust/verify/sars')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ taxNumber: 'timeout' })
      .expect(400);

    expect(res.status).not.toBe(504);
    expect(res.body.success).toBe(false);
  });
});

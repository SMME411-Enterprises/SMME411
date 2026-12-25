/** @jest-environment node */
// tests/integration/api/funding-api.test.ts
//
// backend/routes/funding.js is the real two-step SEFA quick-funding
// flow (POST /apply then POST /:applicationId/review) that
// AIBusinessManager.tsx's "Prepare SEFA Funding Package" high-stakes
// action drives. The decision logic itself (approve/refer/decline from
// a frozen trust-score snapshot) is already unit-tested in
// tests/unit/funding/ApplicationSnapshot.test.ts; this suite covers
// the HTTP route layer around it -- auth gating, request validation,
// and that each caller's own business (never a client-supplied id) is
// what the application gets scoped to, since this route decides real
// funding offers.
import request from 'supertest';

const OWN_BUSINESS_ID = 'biz-funding-test-1';

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_trader_token') {
          return { data: { user: { id: 'trader-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    }
  }
}));

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  getOrCreateOwnBusiness: jest.fn().mockResolvedValue({ id: OWN_BUSINESS_ID, business_name: 'Test Funding Biz' })
}));

const mockSubmitApplication = jest.fn();
const mockReviewApplication = jest.fn();
jest.mock('../../../src/lib/funding/ApplicationSnapshot.js', () => ({
  fundingApplicationService: {
    submitApplication: (...args: any[]) => mockSubmitApplication(...args),
    reviewApplication: (...args: any[]) => mockReviewApplication(...args)
  }
}));

import { app } from '../../../backend/server.js';
import { getOrCreateOwnBusiness } from '../../../backend/lib/business-ownership.js';
import { internalEventBus } from '../../../src/lib/events/internalEventBus';

const AUTH = { Authorization: 'Bearer valid_trader_token' };

describe('POST /api/funding/apply (backend/routes/funding.js)', () => {
  beforeEach(() => {
    mockSubmitApplication.mockReset();
    mockReviewApplication.mockReset();
    (getOrCreateOwnBusiness as jest.Mock).mockClear();
  });

  test('rejects an unauthenticated request', async () => {
    await request(app).post('/api/funding/apply').send({ amount: 10000 }).expect(401);
    expect(mockSubmitApplication).not.toHaveBeenCalled();
  });

  test('rejects a missing amount', async () => {
    await request(app).post('/api/funding/apply').set(AUTH).send({}).expect(400);
    expect(mockSubmitApplication).not.toHaveBeenCalled();
  });

  test('rejects a zero or negative amount', async () => {
    await request(app).post('/api/funding/apply').set(AUTH).send({ amount: 0 }).expect(400);
    await request(app).post('/api/funding/apply').set(AUTH).send({ amount: -500 }).expect(400);
    expect(mockSubmitApplication).not.toHaveBeenCalled();
  });

  test('rejects a non-numeric amount (e.g. a string injected from the client)', async () => {
    await request(app).post('/api/funding/apply').set(AUTH).send({ amount: '10000' }).expect(400);
    expect(mockSubmitApplication).not.toHaveBeenCalled();
  });

  test('submits the application against the caller\'s own business, never a client-supplied id', async () => {
    mockSubmitApplication.mockResolvedValue({ id: 'app-1', business_id: OWN_BUSINESS_ID, amount: 15000, status: 'pending' });
    const res = await request(app)
      .post('/api/funding/apply')
      .set(AUTH)
      .send({ amount: 15000, businessId: 'some-other-business-i-do-not-own' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(mockSubmitApplication).toHaveBeenCalledWith(OWN_BUSINESS_ID, 15000);
  });

  test('surfaces a real service error instead of a fake success', async () => {
    mockSubmitApplication.mockRejectedValue(new Error('No real trust-score snapshot available yet'));
    const res = await request(app).post('/api/funding/apply').set(AUTH).send({ amount: 10000 }).expect(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('No real trust-score snapshot');
  });
});

describe('POST /api/funding/:applicationId/review (backend/routes/funding.js)', () => {
  beforeEach(() => {
    mockSubmitApplication.mockReset();
    mockReviewApplication.mockReset();
  });

  test('rejects an unauthenticated request', async () => {
    await request(app).post('/api/funding/app-1/review').send({}).expect(401);
    expect(mockReviewApplication).not.toHaveBeenCalled();
  });

  test('reviews the application scoped to the caller\'s own business', async () => {
    mockReviewApplication.mockResolvedValue({ decision: 'approved', amountApproved: 15000 });
    const res = await request(app).post('/api/funding/app-1/review').set(AUTH).send({}).expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.decision).toBe('approved');
    expect(mockReviewApplication).toHaveBeenCalledWith('app-1', OWN_BUSINESS_ID);
  });

  test('publishes funding_decision on the internal event bus so other features can react', async () => {
    mockReviewApplication.mockResolvedValue({ decision: 'approved', amountApproved: 15000 });
    const handler = jest.fn();
    const unsubscribe = internalEventBus.subscribe('funding_decision', handler);
    try {
      await request(app).post('/api/funding/app-1/review').set(AUTH).send({}).expect(200);
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ businessId: OWN_BUSINESS_ID, applicationId: 'app-1', decision: 'approved', source: 'web' })
      );
    } finally {
      unsubscribe();
    }
  });

  test('surfaces a real service error (e.g. application not found) instead of a fake decision', async () => {
    mockReviewApplication.mockRejectedValue(new Error('Application not found'));
    const res = await request(app).post('/api/funding/does-not-exist/review').set(AUTH).send({}).expect(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('Application not found');
  });
});

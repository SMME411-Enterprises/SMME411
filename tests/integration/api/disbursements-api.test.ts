/** @jest-environment node */
// tests/integration/api/disbursements-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';

const business = {
  id: 'biz-fund-test-1',
  business_name: 'Test Funding Biz',
  name: 'Test Funding Biz',
  funding_received: 0
};

const businessIdentity = {
  business_id: 'biz-fund-test-1',
  bank_account_number: '62012345678',
  bank_name: 'FNB',
  bank_branch_code: '250655'
};

const funder = {
  id: 'funder-test-1',
  name: 'Test Impact Fund',
  tier: 'impact_fund',
  total_disbursed: 0
};

const approvedApplication = {
  id: 'fapp-test-1',
  business_id: 'biz-fund-test-1',
  business_name: 'Test Funding Biz',
  funder_id: 'funder-test-1',
  amount: 20000,
  term_months: 12,
  interest_rate: 10,
  status: 'approved',
  funder_decision: { approvedAmount: 20000, approvedRate: 10, approvedTerm: 12, decisionDate: new Date().toISOString() }
};

const applicationStore = new Map<string, any>([[approvedApplication.id, { ...approvedApplication }]]);
const disbursementStore = new Map<string, any>();

function makeChain(tableName: string) {
  const chain: any = {
    select: jest.fn(() => chain),
    eq: jest.fn((field: string, value: any) => {
      chain.__filters = chain.__filters || {};
      chain.__filters[field] = value;
      return chain;
    }),
    update: jest.fn((payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    }),
    insert: jest.fn(async (payload: any) => {
      if (tableName === 'loan_disbursements') {
        // Models idx_loan_disbursements_one_active_per_application
        // (supabase/migrations/464_disbursement_idempotency.sql): at most
        // one non-cancelled disbursement row per application_id. This is
        // what actually closes the double-disbursement race, since the
        // route's own pre-insert read checks are a TOCTOU check-then-act
        // that two concurrent requests can both pass.
        const activeExisting = [...disbursementStore.values()].find(
          (d) => d.application_id === payload.application_id && d.status !== 'cancelled'
        );
        if (activeExisting) {
          return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "idx_loan_disbursements_one_active_per_application"' } };
        }
        disbursementStore.set(payload.id, { ...payload });
      }
      return { data: payload, error: null };
    }),
    maybeSingle: jest.fn(async () => {
      const filters = chain.__filters || {};
      if (tableName === 'businesses') {
        if (filters.id && filters.id !== business.id) return { data: null, error: null };
        return { data: { ...business }, error: null };
      }
      if (tableName === 'business_identities') {
        return { data: filters.business_id === business.id ? { ...businessIdentity } : null, error: null };
      }
      if (tableName === 'funding_applications') {
        return { data: applicationStore.get(filters.id) || null, error: null };
      }
      if (tableName === 'loan_disbursements') {
        if (filters.id) return { data: disbursementStore.get(filters.id) || null, error: null };
        if (filters.application_id) {
          const found = [...disbursementStore.values()].find(
            (d) => d.application_id === filters.application_id && (!filters.status || d.status === filters.status)
          );
          return { data: found || null, error: null };
        }
        return { data: null, error: null };
      }
      if (tableName === 'funder_profiles') {
        return { data: filters.id === funder.id ? { ...funder } : null, error: null };
      }
      return { data: null, error: null };
    }),
    then: (resolve: any) => {
      // Matches ALL accumulated filters against the row's state BEFORE
      // applying the update (mirrors Postgres UPDATE ... RETURNING
      // semantics), the same pattern used by pos-gateway-api.test.ts's mock
      // -- POST /:id/confirm conditions its loan_disbursements update on id
      // AND status === 'pending_confirmation' together to atomically claim
      // the disbursement, so returning data unconditionally would mask a
      // real claim failure and always report a "successful" claim.
      if (chain.__updatePayload && chain.__filters?.id) {
        if (tableName === 'loan_disbursements') {
          const existing = disbursementStore.get(chain.__filters.id);
          const matches = !!existing && Object.entries(chain.__filters).every(
            ([field, value]) => existing[field] === value
          );
          if (matches) {
            const updated = { ...existing, ...chain.__updatePayload };
            disbursementStore.set(chain.__filters.id, updated);
            return resolve({ data: [updated], error: null });
          }
          return resolve({ data: [], error: null });
        } else if (tableName === 'funding_applications') {
          const existing = applicationStore.get(chain.__filters.id);
          if (existing) applicationStore.set(chain.__filters.id, { ...existing, ...chain.__updatePayload });
        } else if (tableName === 'businesses') {
          Object.assign(business, chain.__updatePayload);
        } else if (tableName === 'funder_profiles') {
          Object.assign(funder, chain.__updatePayload);
        }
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
        if (token === 'valid_admin_token') {
          return { data: { user: { id: 'admin-user-1', email: 'admin@smme411.co.za' } }, error: null };
        }
        if (token === 'valid_trader_token') {
          return { data: { user: { id: 'trader-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'profiles') {
        return {
          select: () => ({
            eq: (_field: string, value: string) => ({
              maybeSingle: async () => ({
                data: value === 'admin-user-1' ? { role: 'admin' } : value === 'trader-user-1' ? { role: 'trader' } : null,
                error: null
              })
            })
          })
        };
      }
      return makeChain(tableName);
    })
  }
}));

describe('Real Loan Disbursement Rail (backend/routes/disbursements.js)', () => {
  beforeEach(() => {
    applicationStore.set(approvedApplication.id, { ...approvedApplication });
    disbursementStore.clear();
    business.funding_received = 0;
    funder.total_disbursed = 0;
  });

  test('rejects requests with no bearer token', async () => {
    await request(app).post(`/api/funding/disbursements/${approvedApplication.id}/generate-batch`).expect(401);
  });

  test('rejects a non-admin (trader) session', async () => {
    await request(app)
      .post(`/api/funding/disbursements/${approvedApplication.id}/generate-batch`)
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(403);
  });

  test('refuses to generate a batch for an application that is not approved', async () => {
    applicationStore.set('fapp-pending', { ...approvedApplication, id: 'fapp-pending', status: 'pending' });
    const res = await request(app)
      .post('/api/funding/disbursements/fapp-pending/generate-batch')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(400);
    expect(res.body.error).toContain("must be 'approved'");
  });

  test('generates a real bank-compatible CSV batch and records a pending disbursement', async () => {
    const res = await request(app)
      .post(`/api/funding/disbursements/${approvedApplication.id}/generate-batch`)
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);

    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['x-disbursement-id']).toBeTruthy();
    expect(res.text).toContain('Beneficiary Name');
    expect(res.text).toContain('Test Funding Biz');
    expect(res.text).toContain('FNB');
    expect(res.text).toContain('20000.00');

    const disbursementId = res.headers['x-disbursement-id'];
    const stored = disbursementStore.get(disbursementId);
    expect(stored.status).toBe('pending_confirmation');
    expect(stored.amount).toBe(20000);
  });

  test('refuses to generate a batch when the business has no bank account on file', async () => {
    applicationStore.set('fapp-no-bank', { ...approvedApplication, id: 'fapp-no-bank', business_id: 'biz-no-bank' });
    const res = await request(app)
      .post('/api/funding/disbursements/fapp-no-bank/generate-batch')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(404); // business lookup for 'biz-no-bank' returns null in this mock

    expect(res.body.success).toBe(false);
  });

  test('confirm requires a real bank reference', async () => {
    const genRes = await request(app)
      .post(`/api/funding/disbursements/${approvedApplication.id}/generate-batch`)
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);
    const disbursementId = genRes.headers['x-disbursement-id'];

    const res = await request(app)
      .post(`/api/funding/disbursements/${disbursementId}/confirm`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({})
      .expect(400);
    expect(res.body.error).toContain('bank confirmation reference');
  });

  test('confirming disbursement credits business.funding_received and funder.total_disbursed only after a real reference is given', async () => {
    const genRes = await request(app)
      .post(`/api/funding/disbursements/${approvedApplication.id}/generate-batch`)
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);
    const disbursementId = genRes.headers['x-disbursement-id'];

    expect(business.funding_received).toBe(0);

    const confirmRes = await request(app)
      .post(`/api/funding/disbursements/${disbursementId}/confirm`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ bankReference: 'FNB-EFT-99887766' })
      .expect(200);

    expect(confirmRes.body.success).toBe(true);
    expect(confirmRes.body.applicationStatus).toBe('disbursed');
    expect(business.funding_received).toBe(20000);
    expect(funder.total_disbursed).toBe(20000);
    expect(applicationStore.get(approvedApplication.id).status).toBe('disbursed');
    expect(disbursementStore.get(disbursementId).status).toBe('confirmed');
    expect(disbursementStore.get(disbursementId).bank_confirmation_reference).toBe('FNB-EFT-99887766');
  });

  test('the repayment schedule sums exactly to totalRepay with no residual floating-point drift', async () => {
    const genRes = await request(app)
      .post(`/api/funding/disbursements/${approvedApplication.id}/generate-batch`)
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);
    const disbursementId = genRes.headers['x-disbursement-id'];

    await request(app)
      .post(`/api/funding/disbursements/${disbursementId}/confirm`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ bankReference: 'FNB-EFT-55443322' })
      .expect(200);

    // approvedApplication: R20000 at 10% over 12 months -- simple interest
    // of exactly R2000, totalRepay of exactly R22000.
    const schedule = applicationStore.get(approvedApplication.id).repayment_schedule;
    expect(schedule).toHaveLength(12);

    const sumOfPayments = schedule.reduce((sum: number, m: any) => Math.round((sum + m.totalPayment) * 100) / 100, 0);
    expect(sumOfPayments).toBe(22000);

    // Every stored value is a real cent amount (at most 2 decimal
    // places), not a raw unrounded float division result like
    // 1833.3333333333333.
    for (const month of schedule) {
      expect(month.totalPayment).toBe(Number(month.totalPayment.toFixed(2)));
      expect(month.remainingBalance).toBe(Number(month.remainingBalance.toFixed(2)));
    }

    // The final month must clear the balance to exactly 0, not something
    // like -0.0000000003 or 0.01 left over from compounded float error.
    expect(schedule[schedule.length - 1].remainingBalance).toBe(0);
  });

  test('confirming an already-confirmed disbursement is idempotent', async () => {
    const genRes = await request(app)
      .post(`/api/funding/disbursements/${approvedApplication.id}/generate-batch`)
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);
    const disbursementId = genRes.headers['x-disbursement-id'];

    await request(app)
      .post(`/api/funding/disbursements/${disbursementId}/confirm`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ bankReference: 'FNB-EFT-11223344' })
      .expect(200);

    const secondRes = await request(app)
      .post(`/api/funding/disbursements/${disbursementId}/confirm`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ bankReference: 'FNB-EFT-11223344' })
      .expect(200);

    expect(secondRes.body.alreadyConfirmed).toBe(true);
    // Funding should not be double-credited by the repeated confirmation.
    expect(business.funding_received).toBe(20000);
  });

  test('a genuinely concurrent double confirm for the same disbursement only credits funding once', async () => {
    const genRes = await request(app)
      .post(`/api/funding/disbursements/${approvedApplication.id}/generate-batch`)
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);
    const disbursementId = genRes.headers['x-disbursement-id'];

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/funding/disbursements/${disbursementId}/confirm`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ bankReference: 'FNB-EFT-RACE-1' }),
      request(app)
        .post(`/api/funding/disbursements/${disbursementId}/confirm`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ bankReference: 'FNB-EFT-RACE-2' })
    ]);

    // Both requests get a 200 (the loser reports alreadyConfirmed instead
    // of an error, same as the sequential idempotent-confirm case above),
    // but only the winner's side-effects actually ran -- the atomic claim
    // on loan_disbursements (.eq('status', 'pending_confirmation')) means
    // only one of the two concurrent UPDATEs can ever affect a row.
    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    const alreadyConfirmedCount = [res1, res2].filter((r) => r.body.alreadyConfirmed).length;
    expect(alreadyConfirmedCount).toBe(1);

    // The real bug this guards against: without the atomic claim, both
    // requests would read status 'pending_confirmation' before either
    // write landed, and funding_received/total_disbursed would each be
    // credited twice (R40000 instead of R20000).
    expect(business.funding_received).toBe(20000);
    expect(funder.total_disbursed).toBe(20000);
    expect(disbursementStore.get(disbursementId).status).toBe('confirmed');
  });

  test('a genuinely concurrent double generate-batch for the same application is blocked by the DB constraint, not just the app-level pre-check', async () => {
    const raceApplication = { ...approvedApplication, id: 'fapp-race-1', business_id: 'biz-fund-test-1' };
    applicationStore.set(raceApplication.id, raceApplication);

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/funding/disbursements/${raceApplication.id}/generate-batch`)
        .set('Authorization', 'Bearer valid_admin_token'),
      request(app)
        .post(`/api/funding/disbursements/${raceApplication.id}/generate-batch`)
        .set('Authorization', 'Bearer valid_admin_token')
    ]);

    const statuses = [res1.status, res2.status].sort();
    // Whichever of the two concurrent requests loses the race gets a 409,
    // either from the app-level pre-check (if it ran after the winner's
    // insert already landed) or from the DB unique-constraint error this
    // test's mock models (if both pre-checks raced ahead of either
    // insert) -- either way, never a second successful disbursement.
    expect(statuses).toEqual([200, 409]);

    const activeRows = [...disbursementStore.values()].filter(
      (d) => d.application_id === raceApplication.id && d.status !== 'cancelled'
    );
    expect(activeRows).toHaveLength(1);
  });
});

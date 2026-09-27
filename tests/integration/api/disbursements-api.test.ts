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
      if (tableName === 'loan_disbursements') disbursementStore.set(payload.id, { ...payload });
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
      if (chain.__updatePayload && chain.__filters?.id) {
        if (tableName === 'loan_disbursements') {
          const existing = disbursementStore.get(chain.__filters.id);
          if (existing) disbursementStore.set(chain.__filters.id, { ...existing, ...chain.__updatePayload });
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
});

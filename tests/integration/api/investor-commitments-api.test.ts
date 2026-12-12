/** @jest-environment node */
// tests/integration/api/investor-commitments-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';

const business = { id: 'biz-invest-test-1', business_name: 'Test Invest Biz', funding_received: 0 };
const commitmentStore = new Map<string, any>();

function makeChain(tableName: string) {
  const chain: any = {
    __filters: {} as Record<string, any>,
    select: jest.fn(() => chain),
    order: jest.fn(() => chain),
    eq: jest.fn((field: string, value: any) => {
      chain.__filters[field] = value;
      return chain;
    }),
    insert: jest.fn((payload: any) => {
      commitmentStore.set(payload.id, { ...payload });
      chain.__insertedId = payload.id;
      return chain;
    }),
    update: jest.fn((payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    }),
    maybeSingle: jest.fn(async () => {
      applyUpdate();
      if (tableName === 'businesses') {
        return { data: chain.__filters.id === business.id ? { ...business } : null, error: null };
      }
      const rows = [...commitmentStore.values()].filter((r) => matches(r, chain.__filters));
      return { data: rows[0] || null, error: null };
    }),
    single: jest.fn(async () => {
      applyUpdate();
      if (chain.__insertedId) return { data: commitmentStore.get(chain.__insertedId) || null, error: null };
      const rows = [...commitmentStore.values()].filter((r) => matches(r, chain.__filters));
      return { data: rows[0] || null, error: null };
    }),
    then: (resolve: any) => {
      applyUpdate();
      const rows = [...commitmentStore.values()].filter((r) => matches(r, chain.__filters));
      return resolve({ data: rows, error: null });
    }
  };
  function matches(row: any, filters: Record<string, any>) {
    return Object.entries(filters).every(([k, v]) => row[k] === v);
  }
  function applyUpdate() {
    if (!chain.__updatePayload) return;
    if (tableName === 'businesses' && chain.__filters.id === business.id) {
      Object.assign(business, chain.__updatePayload);
    } else {
      const rows = [...commitmentStore.values()].filter((r) => matches(r, chain.__filters));
      for (const row of rows) commitmentStore.set(row.id, { ...row, ...chain.__updatePayload });
    }
    chain.__updatePayload = null;
  }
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
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'profiles') {
        return {
          select: () => ({
            eq: (_f: string, value: string) => ({
              maybeSingle: async () => ({ data: value === 'admin-user-1' ? { role: 'admin' } : null, error: null })
            })
          })
        };
      }
      return makeChain(tableName);
    })
  }
}));

jest.mock('../../../src/lib/warehouse/ImpactWarehouse.ts', () => ({
  impactWarehouse: { recordFunding: jest.fn().mockResolvedValue(undefined) }
}));

describe('Real Investor Capital Commitment Rail (backend/routes/investor-commitments.js)', () => {
  beforeEach(() => {
    commitmentStore.clear();
    business.funding_received = 0;
  });

  test('POST / is public and creates a pending commitment (no auth required)', async () => {
    const res = await request(app)
      .post('/api/investor-commitments')
      .send({
        investorName: 'Liam Naidoo',
        investorEmail: 'liam@investsafrica.com',
        investorCompany: 'Oasis Fund Management',
        amount: 250000,
        instrument: 'equity',
        businessId: business.id
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.commitment.status).toBe('pending');
    expect(res.body.commitment.amount).toBe(250000);
  });

  test('rejects a commitment with no investor details or a non-positive amount', async () => {
    await request(app).post('/api/investor-commitments').send({ amount: 1000 }).expect(400);
    await request(app)
      .post('/api/investor-commitments')
      .send({ investorName: 'A', investorEmail: 'a@b.com', investorCompany: 'C', amount: 0 })
      .expect(400);
  });

  test('rejects a commitment referencing a business that does not exist', async () => {
    await request(app)
      .post('/api/investor-commitments')
      .send({ investorName: 'A', investorEmail: 'a@b.com', investorCompany: 'C', amount: 1000, businessId: 'biz-does-not-exist' })
      .expect(404);
  });

  test('GET / requires admin', async () => {
    await request(app).get('/api/investor-commitments').expect(401);
  });

  test('confirm requires a real bank reference and credits businesses.funding_received', async () => {
    const subRes = await request(app)
      .post('/api/investor-commitments')
      .send({ investorName: 'Liam Naidoo', investorEmail: 'liam@x.com', investorCompany: 'Oasis Fund', amount: 300000, businessId: business.id });
    const id = subRes.body.commitment.id;

    await request(app)
      .post(`/api/investor-commitments/${id}/confirm`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({})
      .expect(400);

    expect(business.funding_received).toBe(0);

    const confirmRes = await request(app)
      .post(`/api/investor-commitments/${id}/confirm`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ bankReference: 'FNB-WIRE-991122' })
      .expect(200);

    expect(confirmRes.body.success).toBe(true);
    expect(business.funding_received).toBe(300000);
  });

  test('decline requires admin and marks the commitment declined', async () => {
    const subRes = await request(app)
      .post('/api/investor-commitments')
      .send({ investorName: 'A', investorEmail: 'a@b.com', investorCompany: 'C', amount: 1000 });
    const id = subRes.body.commitment.id;

    await request(app).post(`/api/investor-commitments/${id}/decline`).send({}).expect(401);

    const res = await request(app)
      .post(`/api/investor-commitments/${id}/decline`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ reason: 'Not a fit' })
      .expect(200);

    expect(res.body.commitment.status).toBe('declined');
    expect(res.body.commitment.declineReason).toBe('Not a fit');
  });
});

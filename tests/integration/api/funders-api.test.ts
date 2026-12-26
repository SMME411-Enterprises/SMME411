/** @jest-environment node */
// tests/integration/api/funders-api.test.ts
//
// backend/routes/funders.js's POST /applications/:id/review is the
// manual, human-underwritten funder-side counterpart to
// tests/unit/funding/ApplicationSnapshot.test.ts's automated SEFA
// decisioning flow -- it carries real money-adjacent side effects
// (funder_profiles.applications_approved, a business_events row, a
// business-graph edge) but had no tests of its own before this suite.
// Covers admin gating, the approve/reject paths, and the
// isApplicationDecisionFinal() guard (src/lib/funding/applicationStatus.ts)
// that this route shares with ApplicationSnapshot.ts's reviewApplication().
import request from 'supertest';

const funder = { id: 'funder-test-1', name: 'Test Impact Fund', applications_approved: 2 };

const approvedDecisionApp = {
  id: 'fapp-test-1',
  business_id: 'biz-fund-test-1',
  business_name: 'Test Funding Biz',
  funder_id: funder.id,
  amount: 20000,
  term_months: 12,
  interest_rate: 10,
  status: 'pending'
};

const applicationStore = new Map<string, any>();
const eventStore: any[] = [];

jest.mock('../../../backend/lib/business-graph.js', () => ({
  upsertBusinessNode: jest.fn().mockResolvedValue('node-business-1'),
  upsertNode: jest.fn().mockResolvedValue('node-funder-1'),
  upsertEdge: jest.fn().mockResolvedValue(undefined)
}));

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
      if (tableName === 'business_events') eventStore.push(payload);
      return { data: payload, error: null };
    }),
    maybeSingle: jest.fn(async () => {
      const filters = chain.__filters || {};
      if (tableName === 'funding_applications') {
        return { data: applicationStore.get(filters.id) || null, error: null };
      }
      if (tableName === 'funder_profiles') {
        return { data: filters.id === funder.id ? { ...funder } : null, error: null };
      }
      return { data: null, error: null };
    }),
    then: (resolve: any) => {
      if (chain.__updatePayload && chain.__filters?.id) {
        if (tableName === 'funding_applications') {
          const existing = applicationStore.get(chain.__filters.id);
          if (existing) applicationStore.set(chain.__filters.id, { ...existing, ...chain.__updatePayload });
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

import { app } from '../../../backend/server.js';

describe('POST /api/funders/applications/:applicationId/review (backend/routes/funders.js)', () => {
  beforeEach(() => {
    applicationStore.clear();
    applicationStore.set(approvedDecisionApp.id, { ...approvedDecisionApp });
    eventStore.length = 0;
    funder.applications_approved = 2;
  });

  test('rejects requests with no bearer token', async () => {
    await request(app).post(`/api/funders/applications/${approvedDecisionApp.id}/review`).send({ approved: true }).expect(401);
  });

  test('rejects a non-admin (trader) session', async () => {
    await request(app)
      .post(`/api/funders/applications/${approvedDecisionApp.id}/review`)
      .set('Authorization', 'Bearer valid_trader_token')
      .send({ approved: true })
      .expect(403);
  });

  test('404s for an application that does not exist', async () => {
    await request(app)
      .post('/api/funders/applications/does-not-exist/review')
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ approved: true })
      .expect(404);
  });

  test('approves a pending application, bumps the funder counter, and records a business_events row', async () => {
    const res = await request(app)
      .post(`/api/funders/applications/${approvedDecisionApp.id}/review`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ approved: true, approvedAmount: 18000, approvedRate: 9.5, approvedTerm: 24 })
      .expect(200);

    expect(res.body).toEqual({ success: true, decided: true });
    expect(applicationStore.get(approvedDecisionApp.id).status).toBe('approved');
    expect(applicationStore.get(approvedDecisionApp.id).funder_decision).toMatchObject({
      approvedAmount: 18000,
      approvedRate: 9.5,
      approvedTerm: 24
    });
    expect(funder.applications_approved).toBe(3);
    expect(eventStore).toHaveLength(1);
    expect(eventStore[0]).toMatchObject({ business_id: approvedDecisionApp.business_id, event_name: 'Funding Approved' });
  });

  test('rejects a pending application without touching the funder counter or business_events', async () => {
    const res = await request(app)
      .post(`/api/funders/applications/${approvedDecisionApp.id}/review`)
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ approved: false, rejectionReason: 'Insufficient collateral' })
      .expect(200);

    expect(res.body).toEqual({ success: true, decided: true });
    expect(applicationStore.get(approvedDecisionApp.id).status).toBe('rejected');
    expect(applicationStore.get(approvedDecisionApp.id).funder_decision).toMatchObject({ rejectionReason: 'Insufficient collateral' });
    expect(funder.applications_approved).toBe(2);
    expect(eventStore).toHaveLength(0);
  });

  // The real bug this guards against: re-running /review on an
  // already-decided (or already-disbursed) application reset its status
  // back to 'approved'/'rejected', re-incremented
  // funder_profiles.applications_approved a second time for the same
  // decision, and re-inserted a duplicate "Funding Approved" business_events
  // row. isApplicationDecisionFinal() (src/lib/funding/applicationStatus.ts)
  // is the single shared guard against this, used here and by
  // ApplicationSnapshot.ts's reviewApplication().
  test.each(['approved', 'rejected', 'disbursed'])(
    'refuses to re-apply a decision on an application that is already %s',
    async (finalStatus) => {
      applicationStore.set(approvedDecisionApp.id, { ...approvedDecisionApp, status: finalStatus });

      const res = await request(app)
        .post(`/api/funders/applications/${approvedDecisionApp.id}/review`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ approved: true })
        .expect(409);

      expect(res.body.success).toBe(false);
      expect(res.body.status).toBe(finalStatus);
      expect(applicationStore.get(approvedDecisionApp.id).status).toBe(finalStatus);
      expect(funder.applications_approved).toBe(2);
      expect(eventStore).toHaveLength(0);
    }
  );
});

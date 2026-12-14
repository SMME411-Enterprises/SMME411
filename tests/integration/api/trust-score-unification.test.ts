/** @jest-environment node */
// tests/integration/api/trust-score-unification.test.ts
//
// There used to be two unreconciled numbers both displayed as a
// business's "trust score": the formal, Supabase-backed TrustScoreEngine
// (business_trust_scores, updated by real CIPC/SARS/bank/identity
// verification and Kazang sales activity), and businesses.trust_score --
// a legacy column that 404_protect_trust_score.sql locks from direct
// client writes and that nothing has ever refreshed since
// 014_trust_score_algorithm.sql's refresh_all_trust_scores() function was
// never wired up. GET /api/onboarding/business (what HomePortal.tsx's
// businessInfo.trustScore is seeded from) used to return that frozen
// column directly. POST/DELETE /api/business/ledger used to bump a THIRD,
// separate global.businessStore.trust_score field that was never keyed by
// any real signed-up user's actual Supabase business id, making it a
// silent no-op for every real user.
//
// These tests cover: GET /business now overlays the real engine's
// calculated score instead of the frozen column, and POST/DELETE /ledger
// now award/reverse real points through the same engine (platformActivity
// component) instead of touching global.businessStore at all.
import request from 'supertest';

const OWN_BUSINESS = { id: 'own-biz-1', user_id: 'trust-unify-user-1', trust_score: 42 }; // 42 = the stale column value
const calculateOverallScoreMock = jest.fn();
const addPointsMock = jest.fn();
const ledgerRows: Record<string, any> = {};

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_test_token') {
          return { data: { user: { id: 'trust-unify-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((table: string) => {
      // POST/DELETE /api/business/ledger now read/write ledger_entries
      // directly (no process-local cache to fall back on), so this table
      // needs to actually track rows rather than resolve null for every
      // select/single call -- otherwise DELETE's own lookup never finds
      // the entry POST just created and 404s instead of voiding it.
      if (table === 'ledger_entries') {
        const filters: Array<[string, any]> = [];
        const builder: any = {
          select: () => builder,
          eq: (col: string, val: any) => { filters.push([col, val]); return builder; },
          maybeSingle: async () => {
            const rows = Object.values(ledgerRows).filter((r: any) => filters.every(([c, v]) => r[c] === v));
            return { data: rows[0] || null, error: null };
          },
          insert: jest.fn().mockImplementation(async (row: any) => {
            ledgerRows[row.id] = row;
            return { data: row, error: null };
          }),
          delete: () => {
            const delFilters: Array<[string, any]> = [];
            const delBuilder: any = {
              eq: (col: string, val: any) => { delFilters.push([col, val]); return delBuilder; },
              then: (resolve: any) => {
                const matching = Object.values(ledgerRows).filter((r: any) => delFilters.every(([c, v]) => r[c] === v));
                matching.forEach((r: any) => delete ledgerRows[r.id]);
                resolve({ data: null, error: null });
              }
            };
            return delBuilder;
          }
        };
        return builder;
      }
      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        insert: jest.fn().mockResolvedValue({ data: null, error: null }),
        delete: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: null }),
        maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null })
      };
    })
  }
}));

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  getOrCreateOwnBusiness: jest.fn().mockResolvedValue(OWN_BUSINESS)
}));

jest.mock('../../../src/lib/trust/TrustScoreEngine.js', () => ({
  TrustScoreEngine: jest.fn().mockImplementation(() => ({
    calculateOverallScore: (...args: any[]) => calculateOverallScoreMock(...args),
    addPoints: (...args: any[]) => addPointsMock(...args)
  }))
}));

import { app } from '../../../backend/server.js';

describe('Trust score unification', () => {
  beforeEach(() => {
    calculateOverallScoreMock.mockReset();
    addPointsMock.mockReset();
    for (const key of Object.keys(ledgerRows)) delete ledgerRows[key];
  });

  test('GET /api/onboarding/business returns the real engine score, not the frozen businesses.trust_score column', async () => {
    calculateOverallScoreMock.mockResolvedValue({ overall: 915, level: 'PLATINUM' });

    const res = await request(app)
      .get('/api/onboarding/business')
      .set('Authorization', 'Bearer valid_test_token')
      .expect(200);

    expect(res.body.business.trust_score).toBe(915);
    expect(res.body.business.trust_score).not.toBe(OWN_BUSINESS.trust_score);
  });

  test('GET /api/onboarding/business falls back to the stored column if the real engine call fails', async () => {
    calculateOverallScoreMock.mockRejectedValue(new Error('db unreachable'));

    const res = await request(app)
      .get('/api/onboarding/business')
      .set('Authorization', 'Bearer valid_test_token')
      .expect(200);

    expect(res.body.business.trust_score).toBe(OWN_BUSINESS.trust_score);
  });

  test('POST /api/business/ledger awards real points via TrustScoreEngine.addPoints on the platformActivity component', async () => {
    addPointsMock.mockResolvedValue({ overall: 480, level: 'BRONZE' });

    const res = await request(app)
      .post('/api/business/ledger')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ amount: 1000, type: 'SALE', description: '2x Bread' })
      .expect(200);

    expect(addPointsMock).toHaveBeenCalledWith(
      OWN_BUSINESS.id,
      'platformActivity',
      expect.any(Number),
      expect.any(String),
      expect.anything()
    );
    expect(res.body.newTrustScore).toBe(480);
  });

  test('DELETE /api/business/ledger/:id reverses the points with a negative delta through the same engine', async () => {
    addPointsMock.mockResolvedValue({ overall: 500, level: 'BRONZE' });
    const postRes = await request(app)
      .post('/api/business/ledger')
      .set('Authorization', 'Bearer valid_test_token')
      .send({ amount: 1000, type: 'SALE', description: '2x Bread' })
      .expect(200);

    addPointsMock.mockClear();
    addPointsMock.mockResolvedValue({ overall: 480, level: 'BRONZE' });

    const delRes = await request(app)
      .delete(`/api/business/ledger/${postRes.body.entry.id}`)
      .set('Authorization', 'Bearer valid_test_token')
      .expect(200);

    const pointsAwarded = postRes.body.trustScoreBonus;
    expect(addPointsMock).toHaveBeenCalledWith(
      OWN_BUSINESS.id,
      'platformActivity',
      -pointsAwarded,
      expect.any(String),
      expect.anything()
    );
    expect(delRes.body.newTrustScore).toBe(480);
  });
});

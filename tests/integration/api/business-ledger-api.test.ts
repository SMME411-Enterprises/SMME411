/** @jest-environment node */
// tests/integration/api/business-ledger-api.test.ts
//
// POST/DELETE /api/business/ledger used to insert into Supabase as a
// best-effort secondary write AFTER already committing the entry to an
// in-process, local-file-backed cache (global.ledgerEntries) and responding
// success -- a genuine Supabase failure (permissions, network, outage) was
// invisible to the trader, who saw "recorded" for an entry that could
// vanish on the next restart (ephemeral filesystem) or never appear on a
// second instance. That cache (and GET /ledger's read from it) has been
// removed entirely -- every route in this file now reads/writes Supabase
// directly, so there is no second store to drift from it. These tests
// confirm a Supabase failure surfaces as a real error rather than
// silently degrading.
import request from 'supertest';

const ledgerRows: Record<string, any> = {};
let failLedgerInsert = false;
let failLedgerDelete = false;

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_trader_token') {
          return { data: { user: { id: 'ledger-test-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'ledger_entries') {
        // A real, filtering, chainable query builder over `ledgerRows` --
        // GET /ledger and DELETE /ledger/:id now query Supabase directly
        // (select().eq().order() / select().eq().eq().maybeSingle() /
        // delete().eq().eq()) instead of reading/writing a process-local
        // cache, so this mock needs to actually honor those filters rather
        // than the old flat insert/delete-by-id shape.
        const makeSelectBuilder = () => {
          const filters: Array<[string, any]> = [];
          const builder: any = {
            select: () => builder,
            eq: (col: string, val: any) => { filters.push([col, val]); return builder; },
            order: () => builder,
            maybeSingle: async () => {
              const rows = Object.values(ledgerRows).filter((r: any) => filters.every(([c, v]) => r[c] === v));
              return { data: rows[0] || null, error: null };
            },
            then: (resolve: any) => {
              const rows = Object.values(ledgerRows).filter((r: any) => filters.every(([c, v]) => r[c] === v));
              resolve({ data: rows, error: null });
            }
          };
          return builder;
        };

        return {
          insert: jest.fn().mockImplementation(async (row: any) => {
            if (failLedgerInsert) return { data: null, error: { message: 'simulated Supabase outage' } };
            ledgerRows[row.id] = row;
            return { data: row, error: null };
          }),
          select: makeSelectBuilder,
          delete: () => {
            const filters: Array<[string, any]> = [];
            const builder: any = {
              eq: (col: string, val: any) => { filters.push([col, val]); return builder; },
              then: (resolve: any) => {
                if (failLedgerDelete) { resolve({ data: null, error: { message: 'simulated Supabase outage' } }); return; }
                const matching = Object.values(ledgerRows).filter((r: any) => filters.every(([c, v]) => r[c] === v));
                matching.forEach((r: any) => delete ledgerRows[r.id]);
                resolve({ data: null, error: null });
              }
            };
            return builder;
          }
        };
      }
      // Every other table this route path touches (businesses,
      // trust_score_audit, trust_score_history, rules, etc., via
      // TrustScoreEngine/RulesEngine's own separate Supabase client) -- the
      // ledger insert/delete handlers above wrap those calls in try/catch
      // and continue on failure, so an empty/no-op chain here is enough.
      return {
        select: () => ({ eq: () => ({ single: async () => ({ data: null, error: { message: 'not mocked' } }), maybeSingle: async () => ({ data: null, error: null }) }) }),
        insert: async () => ({ data: null, error: null }),
        update: () => ({ eq: async () => ({ data: null, error: null }) })
      };
    })
  }
}));

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  getOrCreateOwnBusiness: jest.fn().mockImplementation(async (userId: string) => {
    if (userId !== 'ledger-test-user-1') throw new Error('unexpected user id');
    return { id: 'biz-ledger-test-1', name: 'Ledger Test Biz' };
  })
}));

// TrustScoreEngine.addPoints uses its own Supabase client (serverClient.ts,
// not backend/shared.js), which in this test environment makes a real
// outbound fetch against an unreachable placeholder project -- it's
// wrapped in its own try/catch in the ledger route so it can't break the
// route's main behavior, but left unmocked it takes ~14s per call to time
// out, which isn't what these tests are about. Mocked out entirely so each
// test runs at normal speed.
jest.mock('../../../src/lib/trust/TrustScoreEngine.js', () => ({
  TrustScoreEngine: jest.fn().mockImplementation(() => ({
    addPoints: jest.fn().mockResolvedValue({ overall: 700 })
  }))
}));

import { app } from '../../../backend/server.js';

describe('POST /api/business/ledger', () => {
  beforeEach(() => {
    failLedgerInsert = false;
    failLedgerDelete = false;
    for (const key of Object.keys(ledgerRows)) delete ledgerRows[key];
  });

  test('records a real entry once Supabase confirms the insert', async () => {
    const res = await request(app)
      .post('/api/business/ledger')
      .set('Authorization', 'Bearer valid_trader_token')
      .send({ amount: 500, type: 'SALE', description: 'Test sale' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.entry.business_id).toBe('biz-ledger-test-1');
    expect(ledgerRows[res.body.entry.id]).toBeDefined();

    const getRes = await request(app)
      .get('/api/business/ledger')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);
    expect(getRes.body.ledger.some((e: any) => e.id === res.body.entry.id)).toBe(true);
  });

  test('fails honestly and records nothing when Supabase insert fails, instead of silently keeping the entry only in memory', async () => {
    failLedgerInsert = true;

    const res = await request(app)
      .post('/api/business/ledger')
      .set('Authorization', 'Bearer valid_trader_token')
      .send({ amount: 300, type: 'SALE', description: 'Should not persist' })
      .expect(503);

    expect(res.body.success).toBe(false);
    expect(Object.keys(ledgerRows)).toHaveLength(0);

    const getRes = await request(app)
      .get('/api/business/ledger')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);
    expect(getRes.body.ledger.some((e: any) => e.description === 'Should not persist')).toBe(false);
  });
});

describe('DELETE /api/business/ledger/:id', () => {
  beforeEach(() => {
    failLedgerInsert = false;
    failLedgerDelete = false;
    for (const key of Object.keys(ledgerRows)) delete ledgerRows[key];
  });

  test('voids an entry once Supabase confirms the delete', async () => {
    const createRes = await request(app)
      .post('/api/business/ledger')
      .set('Authorization', 'Bearer valid_trader_token')
      .send({ amount: 400, type: 'EXPENSE', description: 'To be voided' })
      .expect(200);
    const entryId = createRes.body.entry.id;

    await request(app)
      .delete(`/api/business/ledger/${entryId}`)
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);

    expect(ledgerRows[entryId]).toBeUndefined();
  });

  test('fails honestly and keeps the entry when Supabase delete fails, instead of removing it only from memory', async () => {
    const createRes = await request(app)
      .post('/api/business/ledger')
      .set('Authorization', 'Bearer valid_trader_token')
      .send({ amount: 450, type: 'EXPENSE', description: 'Delete should fail' })
      .expect(200);
    const entryId = createRes.body.entry.id;

    failLedgerDelete = true;
    const res = await request(app)
      .delete(`/api/business/ledger/${entryId}`)
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(503);

    expect(res.body.success).toBe(false);
    expect(ledgerRows[entryId]).toBeDefined();

    const getRes = await request(app)
      .get('/api/business/ledger')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(200);
    expect(getRes.body.ledger.some((e: any) => e.id === entryId)).toBe(true);
  });
});

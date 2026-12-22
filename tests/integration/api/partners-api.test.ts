/** @jest-environment node */
// tests/integration/api/partners-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';

const businessStore = new Map<string, any>([
  ['biz-real-owned-1', { id: 'biz-real-owned-1', business_name: 'Gugulethu Spaza Traders', user_id: 'trader-user-1', funding_received: 5000 }]
]);

const partnerStore = new Map<string, any>();
const referralStore = new Map<string, any>();
const payoutStore = new Map<string, any>();
const applicationStore = new Map<string, any>();
const trustScoreHistoryStore = new Map<string, any>([
  ['ths-biz-real-owned-1', { id: 'ths-biz-real-owned-1', business_id: 'biz-real-owned-1', overall_score: 820, calculated_at: '2026-01-01T00:00:00Z' }]
]);

function applyFilters(row: any, filters: Record<string, any>) {
  for (const [field, cond] of Object.entries(filters)) {
    if (cond && typeof cond === 'object' && cond.__op === 'in') {
      if (!cond.values.includes(row[field])) return false;
    } else if (cond && typeof cond === 'object' && cond.__op === 'is') {
      if (cond.value === null ? row[field] != null : row[field] !== cond.value) return false;
    } else if (row[field] !== cond) {
      return false;
    }
  }
  return true;
}

function makeChain(tableName: string, store: Map<string, any>) {
  const chain: any = {
    __filters: {},
    select: jest.fn(() => chain),
    order: jest.fn(() => chain),
    eq: jest.fn((field: string, value: any) => {
      chain.__filters[field] = value;
      return chain;
    }),
    in: jest.fn((field: string, values: any[]) => {
      chain.__filters[field] = { __op: 'in', values };
      return chain;
    }),
    is: jest.fn((field: string, value: any) => {
      chain.__filters[field] = { __op: 'is', value };
      return chain;
    }),
    insert: jest.fn((payload: any) => {
      const id = payload.id || `${tableName}-generated-${store.size}-${Math.random().toString(36).slice(2)}`;
      store.set(id, { id, ...payload });
      chain.__insertedId = id;
      return chain;
    }),
    update: jest.fn((payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    }),
    limit: jest.fn(() => chain),
    maybeSingle: jest.fn(async () => {
      const matchedIds = applyPendingUpdate();
      const rows = matchedIds
        ? matchedIds.map((id: string) => store.get(id))
        : [...store.values()].filter((r) => applyFilters(r, chain.__filters));
      return { data: rows[0] || null, error: null };
    }),
    single: jest.fn(async () => {
      const matchedIds = applyPendingUpdate();
      if (chain.__insertedId) {
        return { data: store.get(chain.__insertedId) || null, error: null };
      }
      const rows = matchedIds
        ? matchedIds.map((id: string) => store.get(id))
        : [...store.values()].filter((r) => applyFilters(r, chain.__filters));
      return { data: rows[0] || null, error: null };
    }),
    then: (resolve: any) => {
      const matchedIds = applyPendingUpdate();
      const rows = matchedIds
        ? matchedIds.map((id: string) => store.get(id))
        : [...store.values()].filter((r) => applyFilters(r, chain.__filters));
      return resolve({ data: rows, error: null });
    }
  };

  // Returns the ids that matched the chain's filters at the moment the
  // update ran (BEFORE the mutation), or null if there was no pending
  // update -- mirrors Postgres UPDATE ... RETURNING semantics, where the
  // WHERE clause is evaluated once against the pre-update row state, not
  // re-evaluated afterward. Re-filtering post-mutation (the previous
  // behaviour here) silently returns zero rows for any update whose own
  // WHERE clause references the column it just changed (e.g.
  // .update({ commission_payout_id: x }).is('commission_payout_id', null)),
  // even though the update itself succeeded.
  function applyPendingUpdate(): string[] | null {
    if (!chain.__updatePayload) return null;
    const rows = [...store.values()].filter((r) => applyFilters(r, chain.__filters));
    const matchedIds = rows.map((r) => r.id);
    for (const row of rows) {
      store.set(row.id, { ...row, ...chain.__updatePayload });
    }
    chain.__updatePayload = null;
    return matchedIds;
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
        if (token === 'valid_trader_token') {
          return { data: { user: { id: 'trader-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        if (token === 'valid_agency_token') {
          return { data: { user: { id: 'agency-user-1', email: 'agency@smme411.co.za' } }, error: null };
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
                data: value === 'admin-user-1' ? { role: 'admin' } : value === 'trader-user-1' ? { role: 'trader' } : value === 'agency-user-1' ? { role: 'agency' } : null,
                error: null
              })
            })
          })
        };
      }
      if (tableName === 'partner_applications') return makeChain(tableName, applicationStore);
      if (tableName === 'agency_partners') return makeChain(tableName, partnerStore);
      if (tableName === 'partner_referrals') return makeChain(tableName, referralStore);
      if (tableName === 'agency_commission_payouts') return makeChain(tableName, payoutStore);
      if (tableName === 'businesses') return makeChain(tableName, businessStore);
      if (tableName === 'trust_score_history') return makeChain(tableName, trustScoreHistoryStore);
      return makeChain(tableName, new Map());
    })
  }
}));

// Partner business-lookup pulls in buildAlternativeCreditFile (src/lib/
// funding/AlternativeCreditFile.ts), which constructs its own
// createServerSupabaseClient() rather than using backend/shared.js's
// supabase export above -- mocking it here the same way funding-api.test.ts
// mocks ApplicationSnapshot.js, so this file's real-HTTP-request tests
// never try to hit a real (placeholder) Supabase URL over the network.
// Its own math is already covered by tests/unit/funding/
// AlternativeCreditFile.test.ts.
jest.mock('../../../src/lib/funding/AlternativeCreditFile.js', () => ({
  buildAlternativeCreditFile: jest.fn().mockResolvedValue({
    totalRevenue90d: 0,
    transactionCount90d: 0,
    activeDaysCount90d: 0,
    activeChannels: [],
    channelDiversityScore: 0,
    revenueTrendPct: null,
    revenueVolatility: null,
    dataCoverageDays: 0,
    insufficientData: true,
    generatedAt: '2026-01-01T00:00:00.000Z'
  })
}));

describe('Real Agency Partner Referral & Commission Rail (backend/routes/partners.js)', () => {
  let partnerId: string;

  beforeEach(() => {
    partnerStore.clear();
    referralStore.clear();
    payoutStore.clear();
    applicationStore.clear();
    businessStore.set('biz-real-owned-1', { id: 'biz-real-owned-1', business_name: 'Gugulethu Spaza Traders', user_id: 'trader-user-1', funding_received: 5000 });
  });

  test('rejects unauthenticated access to the partner directory', async () => {
    await request(app).get('/api/partners').expect(401);
  });

  test('rejects a non-admin (trader) trying to onboard a new partner', async () => {
    await request(app)
      .post('/api/partners')
      .set('Authorization', 'Bearer valid_trader_token')
      .send({ name: 'SEDA Test Branch', type: 'seda', contactPerson: 'Test Contact' })
      .expect(403);
  });

  test('admin can onboard a real partner with a generated API key', async () => {
    const res = await request(app)
      .post('/api/partners')
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ name: 'SEDA Test Branch', type: 'seda', contactPerson: 'Test Contact', commission: 350 })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.partner.apiKey).toMatch(/^sk_partner_/);
    expect(res.body.partner.status).toBe('active');
    partnerId = res.body.partner.id;

    const listRes = await request(app)
      .get('/api/partners')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);
    expect(listRes.body.partners.find((p: any) => p.id === partnerId)).toBeTruthy();

    // A regular authenticated user must not be able to read partner
    // directory data (api keys, banking details) -- admin-only.
    await request(app)
      .get('/api/partners')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(403);
  });

  describe('referral lifecycle', () => {
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/partners')
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ name: 'SEDA Test Branch', type: 'seda', contactPerson: 'Test Contact', commission: 350 });
      partnerId = res.body.partner.id;
    });

    test('submitting a referral never creates a business -- it is unverified metadata only', async () => {
      const res = await request(app)
        .post(`/api/partners/${partnerId}/referrals`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ name: 'Langa Fruit Wholesale', ownerName: 'Bongiwe Ndlovu', employees: 3, revenue: 12000 })
        .expect(200);

      expect(res.body.referral.status).toBe('pending');
      expect(res.body.referral.businessId).toBeNull();
      expect(res.body.referral.commission).toBe(350);
    });

    test('commission is zero while a referral is only pending', async () => {
      await request(app)
        .post(`/api/partners/${partnerId}/referrals`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ name: 'Langa Fruit Wholesale' })
        .expect(200);

      const res = await request(app)
        .get(`/api/partners/${partnerId}/commission`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);

      expect(res.body.lifetimeCommission).toBe(0);
      expect(res.body.unpaidCommission).toBe(0);
    });

    test('a trader cannot verify their own referral -- only an admin can, and only against a real business', async () => {
      const subRes = await request(app)
        .post(`/api/partners/${partnerId}/referrals`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ name: 'Langa Fruit Wholesale' });
      const referralId = subRes.body.referral.id;

      await request(app)
        .post(`/api/partners/referrals/${referralId}/verify`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ businessId: 'biz-real-owned-1' })
        .expect(403);

      await request(app)
        .post(`/api/partners/referrals/${referralId}/verify`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ businessId: 'biz-does-not-exist' })
        .expect(404);

      const okRes = await request(app)
        .post(`/api/partners/referrals/${referralId}/verify`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ businessId: 'biz-real-owned-1' })
        .expect(200);

      expect(okRes.body.referral.status).toBe('onboarded');
      expect(okRes.body.referral.businessId).toBe('biz-real-owned-1');
    });

    test('commission accrues (including the 1% funding bonus) only once verified', async () => {
      const subRes = await request(app)
        .post(`/api/partners/${partnerId}/referrals`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ name: 'Langa Fruit Wholesale' });
      const referralId = subRes.body.referral.id;

      await request(app)
        .post(`/api/partners/referrals/${referralId}/verify`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ businessId: 'biz-real-owned-1' })
        .expect(200);

      const res = await request(app)
        .get(`/api/partners/${partnerId}/commission`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);

      // 350 base commission -- funding bonus only applies to 'funded' status, not 'onboarded'.
      expect(res.body.lifetimeCommission).toBe(350);
      expect(res.body.unpaidCommission).toBe(350);
    });

    test('rejecting a referral requires admin and stores the reason', async () => {
      const subRes = await request(app)
        .post(`/api/partners/${partnerId}/referrals`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ name: 'Fake Spaza' });
      const referralId = subRes.body.referral.id;

      await request(app)
        .post(`/api/partners/referrals/${referralId}/reject`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ reason: 'test' })
        .expect(403);

      const res = await request(app)
        .post(`/api/partners/referrals/${referralId}/reject`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ reason: 'Could not verify this business exists' })
        .expect(200);

      expect(res.body.referral.status).toBe('rejected');
      expect(res.body.referral.rejectionReason).toBe('Could not verify this business exists');
    });
  });

  describe('commission payout batch', () => {
    let referralId: string;

    beforeEach(async () => {
      const partnerRes = await request(app)
        .post('/api/partners')
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ name: 'SEDA Test Branch', type: 'seda', contactPerson: 'Test Contact', commission: 350 });
      partnerId = partnerRes.body.partner.id;

      const subRes = await request(app)
        .post(`/api/partners/${partnerId}/referrals`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ name: 'Langa Fruit Wholesale' });
      referralId = subRes.body.referral.id;

      await request(app)
        .post(`/api/partners/referrals/${referralId}/verify`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ businessId: 'biz-real-owned-1' })
        .expect(200);
    });

    test('refuses to generate a payout batch with no bank account on file', async () => {
      const res = await request(app)
        .post(`/api/partners/${partnerId}/commission/generate-batch`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(400);
      expect(res.body.error).toContain('bank account');
    });

    test('generates a real bank-batch CSV once bank details are on file, and confirming pays down the unpaid commission', async () => {
      await request(app)
        .patch(`/api/partners/${partnerId}`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ bankAccountNumber: '62012345678', bankName: 'FNB', bankBranchCode: '250655' })
        .expect(200);

      const genRes = await request(app)
        .post(`/api/partners/${partnerId}/commission/generate-batch`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);

      expect(genRes.headers['content-type']).toContain('text/csv');
      expect(genRes.text).toContain('SEDA Test Branch');
      expect(genRes.text).toContain('350.00');
      const payoutId = genRes.headers['x-payout-id'];
      expect(payoutId).toBeTruthy();

      const beforeConfirm = await request(app)
        .get(`/api/partners/${partnerId}/commission`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);
      // Referrals are now claimed (commission_payout_id stamped) atomically
      // at generate-batch time, not at confirm time -- see the comment in
      // partners.js's generate-batch handler. "Unpaid" correctly means
      // "not yet claimed by any pending-or-confirmed batch", so it drops
      // to 0 as soon as the batch is generated, not only once confirmed.
      expect(beforeConfirm.body.unpaidCommission).toBe(0);
      expect(beforeConfirm.body.lifetimeCommission).toBe(350);

      await request(app)
        .post(`/api/partners/commission-payouts/${payoutId}/confirm`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({})
        .expect(400);

      const confirmRes = await request(app)
        .post(`/api/partners/commission-payouts/${payoutId}/confirm`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ bankReference: 'FNB-EFT-55667788' })
        .expect(200);
      expect(confirmRes.body.amount).toBe(350);

      const afterConfirm = await request(app)
        .get(`/api/partners/${partnerId}/commission`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);
      expect(afterConfirm.body.lifetimeCommission).toBe(350);
      expect(afterConfirm.body.unpaidCommission).toBe(0);
    });

    test('a genuinely concurrent double confirm for the same commission payout is claimed atomically', async () => {
      await request(app)
        .patch(`/api/partners/${partnerId}`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ bankAccountNumber: '62012345678', bankName: 'FNB', bankBranchCode: '250655' })
        .expect(200);

      const genRes = await request(app)
        .post(`/api/partners/${partnerId}/commission/generate-batch`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);
      const payoutId = genRes.headers['x-payout-id'];

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/partners/commission-payouts/${payoutId}/confirm`)
          .set('Authorization', 'Bearer valid_admin_token')
          .send({ bankReference: 'FNB-EFT-RACE-1' }),
        request(app)
          .post(`/api/partners/commission-payouts/${payoutId}/confirm`)
          .set('Authorization', 'Bearer valid_admin_token')
          .send({ bankReference: 'FNB-EFT-RACE-2' })
      ]);

      // Same atomic-claim shape as disbursements.js's /:id/confirm: the
      // status === 'pending_confirmation' guard on the UPDATE means only
      // one of two genuinely concurrent confirms can ever affect a row --
      // the other reports alreadyConfirmed rather than re-running the
      // (here idempotent, but not guaranteed to stay that way) confirm
      // side-effects a second time.
      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);
      const alreadyConfirmedCount = [res1, res2].filter((r) => r.body.alreadyConfirmed).length;
      expect(alreadyConfirmedCount).toBe(1);
    });

    test('a genuinely concurrent double generate-batch for the same partner never claims the same referral twice', async () => {
      await request(app)
        .patch(`/api/partners/${partnerId}`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ bankAccountNumber: '62012345678', bankName: 'FNB', bankBranchCode: '250655' })
        .expect(200);

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/partners/${partnerId}/commission/generate-batch`)
          .set('Authorization', 'Bearer valid_admin_token'),
        request(app)
          .post(`/api/partners/${partnerId}/commission/generate-batch`)
          .set('Authorization', 'Bearer valid_admin_token')
      ]);

      const statuses = [res1.status, res2.status].sort((a, b) => a - b);
      // Exactly one request should win the only unpaid referral (200);
      // the other must find nothing left to claim (400/409), never a
      // second payout batch covering the same referral.
      expect(statuses[0]).toBe(200);
      expect([400, 409]).toContain(statuses[1]);

      const summary = await request(app)
        .get(`/api/partners/${partnerId}/commission`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);
      // The one real referral's commission was claimed by exactly one of
      // the two concurrent requests, never counted as unpaid-and-claimable
      // by both.
      expect(summary.body.unpaidCommission).toBe(0);
      expect(summary.body.lifetimeCommission).toBe(350);
    });
  });

  describe('API key self-service (Authorization: Bearer <api_key>)', () => {
    let apiKey: string;
    let referralId: string;

    beforeEach(async () => {
      const partnerRes = await request(app)
        .post('/api/partners')
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ name: 'SEDA Test Branch', type: 'seda', contactPerson: 'Test Contact', commission: 350 });
      partnerId = partnerRes.body.partner.id;
      apiKey = partnerRes.body.partner.apiKey;

      const subRes = await request(app)
        .post(`/api/partners/${partnerId}/referrals`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ name: 'Langa Fruit Wholesale' });
      referralId = subRes.body.referral.id;

      await request(app)
        .post(`/api/partners/referrals/${referralId}/verify`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ businessId: 'biz-real-owned-1' })
        .expect(200);
    });

    test('rejects a missing or garbage API key', async () => {
      await request(app).get('/api/partners/me-by-key/referrals').expect(401);
      await request(app)
        .get('/api/partners/me-by-key/referrals')
        .set('Authorization', 'Bearer sk_partner_not_a_real_key')
        .expect(401);
    });

    test('a valid API key reads only that partner\'s own referrals and commission', async () => {
      const refRes = await request(app)
        .get('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(200);
      expect(refRes.body.referrals).toHaveLength(1);
      expect(refRes.body.referrals[0].id).toBe(referralId);

      const commRes = await request(app)
        .get('/api/partners/me-by-key/commission')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(200);
      expect(commRes.body.lifetimeCommission).toBe(350);
    });

    test('regenerating the key invalidates the old one', async () => {
      const regenRes = await request(app)
        .post(`/api/partners/${partnerId}/regenerate-key`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);
      const newKey = regenRes.body.apiKey;
      expect(newKey).not.toBe(apiKey);

      await request(app)
        .get('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(401);

      await request(app)
        .get('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${newKey}`)
        .expect(200);
    });
  });

  describe('Partner API: business lookup & referral submission via API key', () => {
    let apiKey: string;

    beforeEach(async () => {
      const partnerRes = await request(app)
        .post('/api/partners')
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ name: 'Township Fintech Co', type: 'fintech', contactPerson: 'Test Contact', commission: 200 });
      partnerId = partnerRes.body.partner.id;
      apiKey = partnerRes.body.partner.apiKey;

      // business-lookup only works for a business the partner has a
      // verified referral to (see partnerHasVerifiedReferralTo in
      // backend/routes/partners.js) -- plant that relationship so the
      // "valid key" tests below reflect a real onboarded referral, not an
      // arbitrary id a partner happens to send.
      referralStore.set('referral-onboarded-1', {
        id: 'referral-onboarded-1',
        partner_id: partnerId,
        business_id: 'biz-real-owned-1',
        status: 'onboarded'
      });
    });

    test('rejects a missing or garbage API key on the lookup route', async () => {
      await request(app).get('/api/partners/me-by-key/business-lookup/biz-real-owned-1').expect(401);
      await request(app)
        .get('/api/partners/me-by-key/business-lookup/biz-real-owned-1')
        .set('Authorization', 'Bearer sk_partner_not_a_real_key')
        .expect(401);
    });

    test('a valid key reads the real trust score (trust_score_history), not the stale businesses column', async () => {
      const res = await request(app)
        .get('/api/partners/me-by-key/business-lookup/biz-real-owned-1')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(200);

      expect(res.body.business.id).toBe('biz-real-owned-1');
      expect(res.body.business.name).toBe('Gugulethu Spaza Traders');
      expect(res.body.verifiedDNA.trustScore).toBe(820);
      expect(Array.isArray(res.body.verifiedDNA.verificationSources)).toBe(true);
      expect(Array.isArray(res.body.certificates)).toBe(true);
      expect(res.body.alternativeCreditFile).toBeTruthy();
      expect(res.body.alternativeCreditFile.insufficientData).toBe(true);
    });

    test('404s honestly for a business that does not exist, fabricating nothing', async () => {
      await request(app)
        .get('/api/partners/me-by-key/business-lookup/does-not-exist')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(404);
    });

    test('rejects a lookup for a real business the partner has no verified referral to (IDOR guard)', async () => {
      businessStore.set('biz-unrelated-1', { id: 'biz-unrelated-1', business_name: 'Unrelated Business', user_id: 'trader-user-2', funding_received: 0 });

      const res = await request(app)
        .get('/api/partners/me-by-key/business-lookup/biz-unrelated-1')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(403);
      expect(res.body.success).toBe(false);
    });

    test('rejects a lookup for a business whose referral to this partner is still pending, not yet admin-verified', async () => {
      businessStore.set('biz-pending-ref-1', { id: 'biz-pending-ref-1', business_name: 'Pending Referral Business', user_id: 'trader-user-3', funding_received: 0 });
      referralStore.set('referral-pending-1', {
        id: 'referral-pending-1',
        partner_id: partnerId,
        business_id: 'biz-pending-ref-1',
        status: 'pending'
      });

      await request(app)
        .get('/api/partners/me-by-key/business-lookup/biz-pending-ref-1')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(403);
    });

    test('can submit a referral with just the API key, attributed only to itself', async () => {
      const res = await request(app)
        .post('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${apiKey}`)
        .send({ name: 'Mzansi Hardware', ownerName: 'Sipho', location: 'Khayelitsha', employees: 3, revenue: 22000 })
        .expect(200);

      expect(res.body.referral.partnerId).toBe(partnerId);
      expect(res.body.referral.status).toBe('pending');
      expect(res.body.referral.businessId).toBeNull();
      expect(res.body.referral.submittedBusinessName).toBe('Mzansi Hardware');

      // Visible back through the same partner's own referral list.
      const listRes = await request(app)
        .get('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(200);
      expect(listRes.body.referrals.some((r: any) => r.id === res.body.referral.id)).toBe(true);
    });

    test('rejects a referral submission with no business name', async () => {
      await request(app)
        .post('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${apiKey}`)
        .send({ ownerName: 'No Name Given' })
        .expect(400);
    });

    test('one partner\'s key cannot submit a referral attributed to another partner', async () => {
      const otherPartnerRes = await request(app)
        .post('/api/partners')
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ name: 'Second Fintech Co', type: 'fintech', contactPerson: 'Other Contact', commission: 100 });
      const otherApiKey = otherPartnerRes.body.partner.apiKey;

      const res = await request(app)
        .post('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${otherApiKey}`)
        .send({ name: 'Cross-Partner Attempt', partnerId })
        .expect(200);

      // The route never reads a client-supplied partnerId from the body --
      // the referral is always attributed to the key's own partner.
      expect(res.body.referral.partnerId).toBe(otherPartnerRes.body.partner.id);
      expect(res.body.referral.partnerId).not.toBe(partnerId);
    });
  });

  describe('webhook test SSRF guard', () => {
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/partners')
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ name: 'SEDA Test Branch', type: 'seda', contactPerson: 'Test Contact' });
      partnerId = res.body.partner.id;
    });

    test('refuses to test a webhook when none is configured', async () => {
      const res = await request(app)
        .post(`/api/partners/${partnerId}/webhook-test`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(400);
      expect(res.body.error).toContain('no webhook URL');
    });

    test('refuses to ping a private/localhost webhook URL', async () => {
      await request(app)
        .patch(`/api/partners/${partnerId}`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ webhookUrl: 'http://localhost:9999/internal-hook' })
        .expect(200);

      const res = await request(app)
        .post(`/api/partners/${partnerId}/webhook-test`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(400);
      expect(res.body.error).toContain('not a valid public');
    });
  });

  describe('public partner applications (unauthenticated apply -> admin review)', () => {
    test('rejects a submission missing required fields', async () => {
      const res = await request(app)
        .post('/api/partners/applications')
        .send({ businessName: 'City of Cape Town Economic Development' })
        .expect(400);
      expect(res.body.success).toBe(false);
    });

    test('an unauthenticated applicant can submit an application, and it is not usable as a partner until approved', async () => {
      const res = await request(app)
        .post('/api/partners/applications')
        .send({
          businessName: 'City of Cape Town Economic Development',
          contactName: 'Thandeka Mokoena',
          contactEmail: 'thandeka@capetown.gov.za',
          partnerType: 'municipality'
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.applicationId).toBeTruthy();

      // Not admin-readable by anyone but an admin.
      await request(app).get('/api/partners/applications').expect(401);
      await request(app)
        .get('/api/partners/applications')
        .set('Authorization', 'Bearer valid_trader_token')
        .expect(403);

      const listRes = await request(app)
        .get('/api/partners/applications?status=pending')
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);
      expect(listRes.body.applications.find((a: any) => a.id === res.body.applicationId)).toBeTruthy();
    });

    test('admin approval creates a real agency_partners row, and the application cannot be approved twice', async () => {
      const subRes = await request(app)
        .post('/api/partners/applications')
        .send({
          businessName: 'City of Cape Town Economic Development',
          contactName: 'Thandeka Mokoena',
          contactEmail: 'thandeka@capetown.gov.za',
          partnerType: 'municipality'
        })
        .expect(200);
      const applicationId = subRes.body.applicationId;

      const approveRes = await request(app)
        .post(`/api/partners/applications/${applicationId}/approve`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({})
        .expect(200);

      expect(approveRes.body.success).toBe(true);
      expect(approveRes.body.partner.name).toBe('City of Cape Town Economic Development');
      expect(approveRes.body.partner.apiKey).toMatch(/^sk_partner_/);
      const createdPartnerId = approveRes.body.partner.id;

      // The approved partner is a genuine, independently readable agency_partners row.
      const getRes = await request(app)
        .get(`/api/partners/${createdPartnerId}`)
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);
      expect(getRes.body.partner.id).toBe(createdPartnerId);

      // Cannot approve the same (already-approved) application again.
      await request(app)
        .post(`/api/partners/applications/${applicationId}/approve`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({})
        .expect(400);
    });

    test('admin rejection records the reason and a non-admin cannot reject', async () => {
      const subRes = await request(app)
        .post('/api/partners/applications')
        .send({
          businessName: 'Suspicious Shell Entity',
          contactName: 'Unknown',
          contactEmail: 'nobody@example.com'
        })
        .expect(200);
      const applicationId = subRes.body.applicationId;

      await request(app)
        .post(`/api/partners/applications/${applicationId}/reject`)
        .set('Authorization', 'Bearer valid_trader_token')
        .send({ reason: 'test' })
        .expect(403);

      await request(app)
        .post(`/api/partners/applications/${applicationId}/reject`)
        .set('Authorization', 'Bearer valid_admin_token')
        .send({ reason: 'Could not verify this organisation' })
        .expect(200);

      const listRes = await request(app)
        .get('/api/partners/applications?status=rejected')
        .set('Authorization', 'Bearer valid_admin_token')
        .expect(200);
      const rejected = listRes.body.applications.find((a: any) => a.id === applicationId);
      expect(rejected.status).toBe('rejected');
      expect(rejected.rejectionReason).toBe('Could not verify this organisation');
    });
  });

  describe('self-service API key rotation via signed-in agency session (/me/regenerate-key)', () => {
    let apiKey: string;

    beforeEach(() => {
      partnerStore.set('partner-agency-self-1', {
        id: 'partner-agency-self-1',
        name: 'SEDA Khayelitsha Branch',
        type: 'seda',
        contact_person: 'Agency Contact',
        commission: 350,
        monthly_minimum: 0,
        can_onboard: true,
        can_view_reports: true,
        can_refer: true,
        status: 'active',
        api_key: 'sk_partner_original_self_service_key',
        user_id: 'agency-user-1',
        joined_at: new Date().toISOString(),
        last_active: new Date().toISOString()
      });
      apiKey = 'sk_partner_original_self_service_key';
    });

    test('rejects a trader (non-agency, non-admin) session', async () => {
      await request(app)
        .post('/api/partners/me/regenerate-key')
        .set('Authorization', 'Bearer valid_trader_token')
        .expect(403);
    });

    test('the signed-in agency user can rotate their own key, invalidating the old one', async () => {
      const meBefore = await request(app)
        .get('/api/partners/me')
        .set('Authorization', 'Bearer valid_agency_token')
        .expect(200);
      expect(meBefore.body.partner.apiKey).toBe(apiKey);

      const regenRes = await request(app)
        .post('/api/partners/me/regenerate-key')
        .set('Authorization', 'Bearer valid_agency_token')
        .expect(200);
      const newKey = regenRes.body.apiKey;
      expect(newKey).toBeTruthy();
      expect(newKey).not.toBe(apiKey);

      // Old key now authenticates nothing.
      await request(app)
        .get('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${apiKey}`)
        .expect(401);

      // New key works immediately.
      await request(app)
        .get('/api/partners/me-by-key/referrals')
        .set('Authorization', `Bearer ${newKey}`)
        .expect(200);

      // And the session-based /me view reflects the new key too.
      const meAfter = await request(app)
        .get('/api/partners/me')
        .set('Authorization', 'Bearer valid_agency_token')
        .expect(200);
      expect(meAfter.body.partner.apiKey).toBe(newKey);
    });
  });
});

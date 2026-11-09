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
      store.set(payload.id, { ...payload });
      chain.__insertedId = payload.id;
      return chain;
    }),
    update: jest.fn((payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    }),
    maybeSingle: jest.fn(async () => {
      applyPendingUpdate();
      const rows = [...store.values()].filter((r) => applyFilters(r, chain.__filters));
      return { data: rows[0] || null, error: null };
    }),
    single: jest.fn(async () => {
      applyPendingUpdate();
      if (chain.__insertedId) {
        return { data: store.get(chain.__insertedId) || null, error: null };
      }
      const rows = [...store.values()].filter((r) => applyFilters(r, chain.__filters));
      return { data: rows[0] || null, error: null };
    }),
    then: (resolve: any) => {
      applyPendingUpdate();
      const rows = [...store.values()].filter((r) => applyFilters(r, chain.__filters));
      return resolve({ data: rows, error: null });
    }
  };

  function applyPendingUpdate() {
    if (!chain.__updatePayload) return;
    const rows = [...store.values()].filter((r) => applyFilters(r, chain.__filters));
    for (const row of rows) {
      store.set(row.id, { ...row, ...chain.__updatePayload });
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
      if (tableName === 'agency_partners') return makeChain(tableName, partnerStore);
      if (tableName === 'partner_referrals') return makeChain(tableName, referralStore);
      if (tableName === 'agency_commission_payouts') return makeChain(tableName, payoutStore);
      if (tableName === 'businesses') return makeChain(tableName, businessStore);
      return makeChain(tableName, new Map());
    })
  }
}));

describe('Real Agency Partner Referral & Commission Rail (backend/routes/partners.js)', () => {
  let partnerId: string;

  beforeEach(() => {
    partnerStore.clear();
    referralStore.clear();
    payoutStore.clear();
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
      expect(beforeConfirm.body.unpaidCommission).toBe(350);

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
});

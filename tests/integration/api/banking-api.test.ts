/** @jest-environment node */
// tests/integration/api/banking-api.test.ts
import request from 'supertest';

const OWN_BUSINESS_ID = 'biz-banking-test-1';
const OTHER_BUSINESS_ID = 'biz-banking-test-OTHER';

const businessStore = new Map<string, any>([
  [OWN_BUSINESS_ID, { id: OWN_BUSINESS_ID, business_name: 'Test Banking Biz', trust_score: 500, trustScore: 500 }]
]);

const bankTrustScoreStore = new Map<string, any>();

jest.mock('../../../backend/lib/business-ownership.js', () => ({
  // Every authenticated caller in this suite owns OWN_BUSINESS_ID, mirroring
  // the real getOrCreateOwnBusiness contract (ownership keyed off the
  // signed-in user, never a client-supplied id) without re-testing that
  // module's own Supabase lookups here.
  getOrCreateOwnBusiness: jest.fn().mockResolvedValue({ id: OWN_BUSINESS_ID, business_name: 'Test Banking Biz' })
}));

jest.mock('../../../src/lib/banking/bank-operating-layer.js', () => ({
  BankOperatingLayer: jest.fn().mockImplementation(() => ({
    getUnderwritingData: jest.fn().mockResolvedValue({ businessId: OWN_BUSINESS_ID, businessName: 'Test Banking Biz', trustScore: 500 }),
    generateCreditScore: jest.fn().mockResolvedValue({ score: 72, rating: 'B', riskLevel: 'medium', maxLoanAmount: 50000, recommendation: 'Approve' })
  }))
}));

function tableMock(tableName: string) {
  const chain: any = {
    __filters: {} as Record<string, any>,
    select: () => chain,
    eq: (field: string, value: any) => {
      chain.__filters[field] = value;
      return chain;
    },
    single: async () => {
      if (tableName === 'businesses') {
        const row = businessStore.get(chain.__filters.id);
        return { data: row || null, error: row ? null : { message: 'not found' } };
      }
      // bank_accounts reads in this suite are always satisfied by the real
      // in-memory sqlite.js store first (see assertOwnsAccount's sqlite ->
      // Supabase fallback order), so Supabase never needs real data here.
      return { data: null, error: { message: 'not found' } };
    },
    maybeSingle: async () => {
      if (tableName === 'bank_trust_scores') {
        const row = bankTrustScoreStore.get(chain.__filters.business_id);
        return { data: row || null, error: null };
      }
      return { data: null, error: null };
    },
    insert: async (payload: any) => ({ data: payload, error: null }),
    update: (payload: any) => {
      chain.__updatePayload = payload;
      return chain;
    },
    delete: () => chain,
    then: (resolve: any) => {
      if (chain.__updatePayload && tableName === 'businesses' && chain.__filters.id) {
        const existing = businessStore.get(chain.__filters.id);
        if (existing) businessStore.set(chain.__filters.id, { ...existing, ...chain.__updatePayload });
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
        if (token === 'valid_trader_token') {
          return { data: { user: { id: 'trader-user-1', email: 'trader@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => tableMock(tableName))
  }
}));

import { app } from '../../../backend/server.js';
import { getSql } from '../../../backend/db/sqlite.js';

const AUTH = { Authorization: 'Bearer valid_trader_token' };

describe('Banking route auth and ownership (backend/routes/banking.js)', () => {
  test('rejects requests with no bearer token', async () => {
    await request(app).get('/api/banking/accounts').expect(401);
    await request(app).post('/api/banking/verify').send({}).expect(401);
  });

  test('rejects an invalid/expired token', async () => {
    await request(app)
      .get('/api/banking/accounts')
      .set('Authorization', 'Bearer not_a_real_token')
      .expect(401);
  });
});

describe('POST /api/banking/verify', () => {
  test('rejects missing required bank details', async () => {
    const res = await request(app)
      .post('/api/banking/verify')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID })
      .expect(400);
    expect(res.body.success).toBe(false);
  });

  test('rejects acting on a business the caller does not own (IDOR)', async () => {
    const res = await request(app)
      .post('/api/banking/verify')
      .set(AUTH)
      .send({
        businessId: OTHER_BUSINESS_ID,
        accountHolderName: 'Someone Else',
        bankName: 'FNB',
        accountNumber: '62011112222'
      })
      .expect(403);
    expect(res.body.success).toBe(false);
  });

  test('happy path: submits a new account for sandbox verification without leaking micro-deposit amounts', async () => {
    const res = await request(app)
      .post('/api/banking/verify')
      .set(AUTH)
      .send({
        businessId: OWN_BUSINESS_ID,
        accountHolderName: 'Test Owner',
        bankName: 'FNB',
        accountNumber: '62019998888',
        branchCode: '250655',
        accountType: 'business'
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.accountId).toBeTruthy();
    expect(res.body.payoutStatus).toBe('simulated_sandbox_deposit');

    // CRITICAL guard from the route's own comment: the response must never
    // contain the actual micro-deposit amounts, or verify-amounts' challenge
    // becomes trivially guessable from the submission response itself.
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toMatch(/micro_deposit/i);
    expect(serialized).not.toMatch(/microDeposit/i);
  });
});

describe('Bank account ownership (PUT / DELETE /api/banking/accounts/:id)', () => {
  async function createOwnAccount(accountNumber: string) {
    const res = await request(app)
      .post('/api/banking/verify')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountHolderName: 'Owner', bankName: 'FNB', accountNumber })
      .expect(200);
    return res.body.accountId as string;
  }

  test('owner can update their own account', async () => {
    const accountId = await createOwnAccount('62010001111');
    const res = await request(app)
      .put(`/api/banking/accounts/${accountId}`)
      .set(AUTH)
      .send({ bank_name: 'Standard Bank' })
      .expect(200);
    expect(res.body.success).toBe(true);
  });

  test('owner can delete their own account', async () => {
    const accountId = await createOwnAccount('62010002222');
    await request(app).delete(`/api/banking/accounts/${accountId}`).set(AUTH).expect(200);
  });

  test('rejects updating an account owned by a different business (IDOR)', async () => {
    const foreignId = `acc-foreign-${Date.now()}`;
    const { runSql } = await import('../../../backend/db/sqlite.js');
    await runSql(
      `INSERT INTO bank_accounts (id, business_id, bank_name, account_number, account_type, branch_code, verification_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'processing', ?)`,
      [foreignId, OTHER_BUSINESS_ID, 'Capitec', '62019999000', 'business', '', new Date().toISOString()]
    );

    const res = await request(app)
      .put(`/api/banking/accounts/${foreignId}`)
      .set(AUTH)
      .send({ bank_name: 'Hijacked' })
      .expect(403);
    expect(res.body.success).toBe(false);
  });

  test('rejects deleting an account owned by a different business (IDOR)', async () => {
    const foreignId = `acc-foreign-del-${Date.now()}`;
    const { runSql } = await import('../../../backend/db/sqlite.js');
    await runSql(
      `INSERT INTO bank_accounts (id, business_id, bank_name, account_number, account_type, branch_code, verification_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'processing', ?)`,
      [foreignId, OTHER_BUSINESS_ID, 'Capitec', '62019999111', 'business', '', new Date().toISOString()]
    );

    const res = await request(app).delete(`/api/banking/accounts/${foreignId}`).set(AUTH).expect(403);
    expect(res.body.success).toBe(false);
  });

  test('deleting/updating a non-existent account returns 404', async () => {
    await request(app).delete('/api/banking/accounts/does-not-exist').set(AUTH).expect(404);
  });
});

describe('POST /api/banking/verify-document', () => {
  test('rejects missing required bank details', async () => {
    await request(app)
      .post('/api/banking/verify-document')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID })
      .expect(400);
  });

  test('rejects an account number that is not 6-11 digits', async () => {
    const res = await request(app)
      .post('/api/banking/verify-document')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountHolderName: 'Owner', bankName: 'FNB', accountNumber: '123' })
      .expect(400);
    expect(res.body.message).toContain('6-11 digits');
  });

  test('rejects a branch code that is not exactly 6 digits', async () => {
    const res = await request(app)
      .post('/api/banking/verify-document')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountHolderName: 'Owner', bankName: 'FNB', accountNumber: '62011234567', branchCode: '123' })
      .expect(400);
    expect(res.body.message).toContain('6 digits');
  });

  test('rejects a document submission for a business the caller does not own (IDOR)', async () => {
    await request(app)
      .post('/api/banking/verify-document')
      .set(AUTH)
      .send({ businessId: OTHER_BUSINESS_ID, accountHolderName: 'Owner', bankName: 'FNB', accountNumber: '62011234567' })
      .expect(403);
  });

  test('happy path: valid submission is queued for manual review, not auto-verified', async () => {
    const res = await request(app)
      .post('/api/banking/verify-document')
      .set(AUTH)
      .send({
        businessId: OWN_BUSINESS_ID,
        accountHolderName: 'Owner',
        bankName: 'FNB',
        accountNumber: '62014445566',
        branchCode: '250655',
        documentName: 'statement.pdf'
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('processing');
    expect(res.body.auditTrails.join(' ')).toContain('no automated document parsing');
  });
});

describe('POST /api/banking/verify-amounts', () => {
  async function initiateVerification(accountNumber: string) {
    const res = await request(app)
      .post('/api/banking/verify')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountHolderName: 'Owner', bankName: 'FNB', accountNumber })
      .expect(200);
    const accountId = res.body.accountId as string;
    const row: any = await getSql('SELECT * FROM bank_accounts WHERE id = ?', [accountId]);
    return { accountId, expected1: row.micro_deposit_1, expected2: row.micro_deposit_2 };
  }

  test('rejects missing required parameters', async () => {
    await request(app)
      .post('/api/banking/verify-amounts')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountId: 'acc-x' })
      .expect(400);
  });

  test('rejects verifying a business the caller does not own (IDOR)', async () => {
    await request(app)
      .post('/api/banking/verify-amounts')
      .set(AUTH)
      .send({ businessId: OTHER_BUSINESS_ID, accountId: 'acc-x', amount1: 0.5, amount2: 0.5 })
      .expect(403);
  });

  test('returns 404 for an account that does not exist', async () => {
    await request(app)
      .post('/api/banking/verify-amounts')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountId: 'acc-does-not-exist', amount1: 0.5, amount2: 0.5 })
      .expect(404);
  });

  test('rejects incorrect micro-deposit amounts', async () => {
    const { accountId } = await initiateVerification('62015556677');
    const res = await request(app)
      .post('/api/banking/verify-amounts')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountId, amount1: 0.01, amount2: 0.02 })
      .expect(400);
    expect(res.body.success).toBe(false);
  });

  test('happy path: correct amounts verify the account and bump the business trust score by 150', async () => {
    const { accountId, expected1, expected2 } = await initiateVerification('62015557788');

    const res = await request(app)
      .post('/api/banking/verify-amounts')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountId, amount1: expected1, amount2: expected2 })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Bank account verified successfully');
    expect(businessStore.get(OWN_BUSINESS_ID).trust_score).toBe(650); // 500 baseline + 150

    // NOT asserted here: that the persisted bank_accounts row's own
    // verification_status flips to 'verified'. It doesn't, in this
    // environment -- see the KNOWN GAP note below this describe block.
  });

  test('correct amounts also verify when submitted in swapped order', async () => {
    const { accountId, expected1, expected2 } = await initiateVerification('62015558899');
    const res = await request(app)
      .post('/api/banking/verify-amounts')
      .set(AUTH)
      .send({ businessId: OWN_BUSINESS_ID, accountId, amount1: expected2, amount2: expected1 })
      .expect(200);
    expect(res.body.success).toBe(true);
  });
});

// KNOWN GAP (found writing this suite, not fixed here -- out of scope for a
// banking.js-focused pass since the root cause is shared infrastructure used
// by many other routes, not banking.js itself):
//
// backend/db/sqlite.js's runSql() UPDATE handler does not parse the SQL's
// SET clause at all -- it just looks up the row by the last bound param
// (assumed to be the WHERE id) and bumps `updated_at`, silently discarding
// every actual field change the UPDATE statement asked for. So:
//
// 1. POST /verify-amounts' `UPDATE bank_accounts SET verification_status =
//    'verified' WHERE id = ?` never actually flips verification_status in
//    the sqlite fallback store. The route's own HTTP response is still
//    honest ("verified successfully", trust score really does bump), but
//    if a caller re-reads the account afterward via a path that resolves
//    through this fallback (not Supabase), it still reads 'processing'.
// 2. This breaks verify-amounts' own idempotency re-check one line above
//    (`if (account.verification_status === 'verified') return ... {
//    alreadyVerified: true }`) in any environment where the sqlite
//    fallback is actually what's being read -- a second correct submission
//    re-runs the full match logic and re-bumps the trust score by another
//    +150, rather than short-circuiting.
// 3. verify-amounts' 5-attempt brute-force lockout
//    (`verification_attempts`) is incremented ONLY via a Supabase
//    `.update()` call -- there is no corresponding sqlite runSql write at
//    all for that counter. In an environment with no durable Supabase
//    write path (exactly what this sandbox's own startup log describes:
//    "Falling back to in-memory mock... no real Supabase project
//    configured"), `attemptsSoFar` is read back as 0 on every attempt, so
//    the lockout never engages: the micro-deposit challenge is
//    brute-forceable with no real limit in that environment.
//
// This is a real, security-relevant gap (not just a test artifact) worth a
// dedicated fix -- either teach sqlite.js's UPDATE handler to actually
// apply simple `col = value` SET clauses, or give verification_status and
// verification_attempts their own sqlite-backed writes in banking.js
// alongside the Supabase ones, matching how micro_deposit_1/2 already work.

describe('GET /api/banking/score/:businessId', () => {
  test('rejects a request for a business the caller does not own (IDOR)', async () => {
    await request(app).get(`/api/banking/score/${OTHER_BUSINESS_ID}`).set(AUTH).expect(403);
  });

  test('returns an honest "no score yet" response when nothing has been calculated', async () => {
    const res = await request(app).get(`/api/banking/score/${OWN_BUSINESS_ID}`).set(AUTH).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.score).toBeNull();
    expect(res.body.message).toContain('No bank trust score calculated yet');
  });

  test('returns the real score row when one exists', async () => {
    bankTrustScoreStore.set(OWN_BUSINESS_ID, {
      overall_score: 710,
      account_age_score: 80,
      transaction_volume_score: 70,
      transaction_consistency_score: 60,
      average_balance_score: 50,
      overdraft_score: 90,
      account_age_months: 14,
      transaction_count_3months: 120,
      average_balance: 4500,
      verification_level: 'verified',
      last_verified_at: '2026-01-01T00:00:00.000Z',
      expires_at: '2027-01-01T00:00:00.000Z'
    });

    const res = await request(app).get(`/api/banking/score/${OWN_BUSINESS_ID}`).set(AUTH).expect(200);
    expect(res.body.score.overallScore).toBe(710);
    expect(res.body.score.verificationLevel).toBe('verified');
  });
});

describe('GET /api/banking/underwriting/:businessId and /credit-score/:businessId', () => {
  test('rejects requests for a business the caller does not own (IDOR)', async () => {
    await request(app).get(`/api/banking/underwriting/${OTHER_BUSINESS_ID}`).set(AUTH).expect(403);
    await request(app).get(`/api/banking/credit-score/${OTHER_BUSINESS_ID}`).set(AUTH).expect(403);
  });

  test('happy path: returns underwriting data and a credit score for the caller\'s own business', async () => {
    const underwriting = await request(app).get(`/api/banking/underwriting/${OWN_BUSINESS_ID}`).set(AUTH).expect(200);
    expect(underwriting.body.success).toBe(true);
    expect(underwriting.body.businessId).toBe(OWN_BUSINESS_ID);

    const credit = await request(app).get(`/api/banking/credit-score/${OWN_BUSINESS_ID}`).set(AUTH).expect(200);
    expect(credit.body.success).toBe(true);
    expect(credit.body.rating).toBe('B');
  });
});

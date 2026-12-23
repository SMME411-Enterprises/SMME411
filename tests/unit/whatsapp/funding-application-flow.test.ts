// tests/unit/whatsapp/funding-application-flow.test.ts
//
// Exercises the real, multi-turn WhatsApp funding-application wizard added
// to src/lib/whatsapp/message-processor.ts (funding_amount -> funding_confirm
// -> submit/auto-decide), wired through the real FundingApplicationService
// (src/lib/funding/ApplicationSnapshot.ts) and the real whatsapp_sessions
// persistence (src/lib/whatsapp/session-service.ts) -- not a hand-rolled
// stand-in for either. Follows the same jest.doMock + dynamic-import +
// jest.resetModules() pattern as tests/unit/funding/ApplicationSnapshot.test.ts,
// since every module under test constructs its Supabase client once at
// module-load time.

type Row = Record<string, any>;

// A small in-memory stand-in for the handful of chainable postgrest-style
// calls these three modules actually make (select/eq/not/is/gte/order/
// limit/maybeSingle/single/insert/update/upsert/delete/then). Shared across
// every `.from(table)` call in a test via the closed-over `tables` object,
// so a session saved by session-service.ts is visible to the next
// getSession() call, and a funding_applications row inserted by
// submitApplication() is visible to reviewApplication()'s own read.
function createFakeSupabase() {
  const tables: Record<string, Row[]> = {};

  function rowsFor(table: string): Row[] {
    return tables[table] || (tables[table] = []);
  }

  function builder(table: string) {
    const rows = rowsFor(table);
    let working: Row[] = rows;

    const api: any = {
      select: () => api,
      eq: (col: string, val: any) => {
        working = working.filter((r) => r[col] === val);
        return api;
      },
      not: (col: string) => {
        working = working.filter((r) => r[col] !== null && r[col] !== undefined);
        return api;
      },
      is: (col: string, val: any) => {
        working = working.filter((r) => (val === null ? r[col] == null : r[col] === val));
        return api;
      },
      gte: () => api,
      order: () => api,
      limit: (n: number) => {
        working = working.slice(0, n);
        return api;
      },
      maybeSingle: async () => ({ data: working[0] ?? null, error: null }),
      single: async () => ({ data: working[0] ?? null, error: working[0] ? null : { code: 'PGRST116' } }),
      insert: async (record: Row) => {
        rows.push({ ...record });
        return { data: record, error: null };
      },
      update: (patch: Row) => ({
        eq: async (col: string, val: any) => {
          rows.forEach((r) => {
            if (r[col] === val) Object.assign(r, patch);
          });
          return { data: null, error: null };
        }
      }),
      upsert: async (record: Row, opts?: { onConflict?: string }) => {
        const key = opts?.onConflict;
        const idx = key ? rows.findIndex((r) => r[key] === record[key]) : -1;
        if (idx >= 0) rows[idx] = { ...rows[idx], ...record };
        else rows.push({ ...record });
        return { error: null };
      },
      delete: () => ({
        eq: async (col: string, val: any) => {
          for (let i = rows.length - 1; i >= 0; i--) {
            if (rows[i][col] === val) rows.splice(i, 1);
          }
          return { error: null };
        }
      }),
      then: (resolve: any) => resolve({ data: working, error: null })
    };
    return api;
  }

  return { from: (table: string) => builder(table), __tables: tables };
}

describe('WhatsApp-native funding application flow', () => {
  let fakeSupabase: ReturnType<typeof createFakeSupabase>;
  let processWhatsAppMessage: typeof import('../../../src/lib/whatsapp/message-processor').processWhatsAppMessage;

  beforeEach(async () => {
    jest.resetModules();
    process.env.SUPABASE_URL = 'https://fake-project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'fake-service-role-key';

    fakeSupabase = createFakeSupabase();
    jest.doMock('@supabase/supabase-js', () => ({
      createClient: jest.fn(() => fakeSupabase)
    }));

    fakeSupabase.__tables.profiles = [{ id: 'user-1', full_name: 'Thandiwe Mokoena', phone: '27821234567' }];

    const mod = await import('../../../src/lib/whatsapp/message-processor');
    processWhatsAppMessage = mod.processWhatsAppMessage;
  });

  // FundingApplicationService.getBusinessState() (ApplicationSnapshot.ts)
  // evaluates against trust_score_history.overall_score, NOT
  // businesses.trust_score (that column is only a stale display snapshot --
  // see that file's own comments) -- so the decision-relevant score has to
  // be seeded there, not just on the businesses row.
  function seedBusiness(overrides: Row = {}, trustScoreForDecision = 850) {
    fakeSupabase.__tables.businesses = [{
      id: 'biz-1',
      user_id: 'user-1',
      business_name: 'Thandi\'s Spaza',
      industry: 'Retail',
      trust_score: trustScoreForDecision,
      onboarding_stage: 'active',
      monthly_turnover: 20000,
      cipc_active: true,
      sars_active: true,
      bbbee_level: '1',
      created_at: '2020-01-01',
      deleted_at: null,
      id_verified: true,
      ...overrides
    }];
    fakeSupabase.__tables.trust_score_history = [{
      business_id: 'biz-1',
      overall_score: trustScoreForDecision,
      calculated_at: '2026-12-01'
    }];
  }

  const PHONE = '+27821234567';

  test('a high-trust business is walked through amount -> confirm -> approved', async () => {
    seedBusiness({}, 850);

    const turn1 = await processWhatsAppMessage(PHONE, 'funding');
    expect(turn1.intent).toBe('funding');
    expect(turn1.response).toMatch(/how much funding/i);

    const turn2 = await processWhatsAppMessage(PHONE, '5000');
    expect(turn2.intent).toBe('funding_application_confirm_prompt');
    expect(turn2.response).toContain((5000).toLocaleString('en-ZA'));
    expect(turn2.response).toMatch(/confirm your funding application/i);

    const turn3 = await processWhatsAppMessage(PHONE, 'yes');
    expect(turn3.intent).toBe('funding_application_submitted');
    expect(turn3.response).toMatch(/approved/i);
    expect(turn3.fundingDecision?.decision).toBe('approved');

    // The real funding_applications row actually exists, with the real
    // amount and a final decision -- not just a chat reply with nothing
    // persisted behind it.
    const applications = fakeSupabase.__tables.funding_applications;
    expect(applications).toHaveLength(1);
    expect(applications[0].business_id).toBe('biz-1');
    expect(applications[0].amount).toBe(5000);
    expect(applications[0].status).toBe('approved');

    // The session is cleaned up -- a follow-up message starts a fresh flow,
    // not a resumed one.
    const turn4 = await processWhatsAppMessage(PHONE, 'funding');
    expect(turn4.intent).toBe('funding');
    expect(turn4.response).toMatch(/how much funding/i);
  });

  test('a low-trust business gets a real decline, not a fabricated approval', async () => {
    seedBusiness({ cipc_active: false, sars_active: false, id_verified: false }, 200);

    await processWhatsAppMessage(PHONE, 'funding');
    await processWhatsAppMessage(PHONE, '2000');
    const result = await processWhatsAppMessage(PHONE, 'yes');

    expect(result.fundingDecision?.decision).toBe('declined');
    expect(result.response).toMatch(/not approved/i);

    const applications = fakeSupabase.__tables.funding_applications;
    expect(applications[0].status).toBe('rejected');
  });

  test('cancelling mid-flow clears the session without unsubscribing the user', async () => {
    seedBusiness();

    await processWhatsAppMessage(PHONE, 'funding');
    const cancelled = await processWhatsAppMessage(PHONE, 'cancel');

    expect(cancelled.intent).toBe('funding_application_cancelled');
    expect(cancelled.response).toMatch(/cancelled/i);
    // Crucially: a mid-application "cancel" must not have triggered the
    // global opt-out path (classifyIntent also maps the literal word
    // "cancel" to opt_out) -- the user should still get real replies after.
    expect(fakeSupabase.__tables.whatsapp_opt_outs || []).toHaveLength(0);

    const helpReply = await processWhatsAppMessage(PHONE, 'help');
    expect(helpReply.intent).toBe('help');
  });

  test('an invalid amount re-prompts instead of advancing the flow', async () => {
    seedBusiness();

    await processWhatsAppMessage(PHONE, 'funding');
    const invalid = await processWhatsAppMessage(PHONE, 'a lot please');
    expect(invalid.intent).toBe('funding_application_amount_invalid');

    const outOfRange = await processWhatsAppMessage(PHONE, '10');
    expect(outOfRange.intent).toBe('funding_application_amount_out_of_range');

    // Still no application submitted, and the flow is still on the amount step.
    expect(fakeSupabase.__tables.funding_applications || []).toHaveLength(0);
    const valid = await processWhatsAppMessage(PHONE, '5000');
    expect(valid.intent).toBe('funding_application_confirm_prompt');
  });

  test('declining at the confirmation step cancels without submitting', async () => {
    seedBusiness();

    await processWhatsAppMessage(PHONE, 'funding');
    await processWhatsAppMessage(PHONE, '5000');
    const declined = await processWhatsAppMessage(PHONE, 'no');

    expect(declined.intent).toBe('funding_application_cancelled');
    expect(fakeSupabase.__tables.funding_applications || []).toHaveLength(0);
  });
});

// tests/unit/whatchimp-integration.test.ts - WhatChimp WhatsApp Integration Unit Tests
//
// message-processor.ts used to answer every lookup from two hardcoded fake
// businesses ("Zulu Kasi Spaza"/"+27768883000", "Gugulethu Fresh Produce")
// regardless of what was actually in the database. getBusinessByPhone now
// does a real profiles.phone -> businesses.user_id lookup, so these tests
// mock the Supabase client (same pattern as
// tests/unit/funding/ApplicationSnapshot.test.ts) instead of relying on
// that in-memory fake data.
// whatchimp-client.ts's opt-out functions (registerOptOut/isOptedOut/
// removeOptOut) now read/write via createServerSupabaseClient(), resolved
// once at module load for this file's static import below -- not through
// the per-test mockSupabase()/jest.doMock() pattern further down, which
// only takes effect for the dynamic `await import(...)` re-imports of
// message-processor.ts. Without a mock in place for that static load,
// the real @supabase/supabase-js client would try a genuine network call
// against the placeholder URL and hang until the test times out. This
// hoisted default mock gives it a real, if minimal, in-memory
// whatsapp_opt_outs table instead -- exercised end-to-end by the Phase 4
// opt-out test below, which never calls mockSupabase() itself.
const optOutStore = new Map<string, { phone_number: string; opted_out_at: string }>();
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation((table: string) => {
      if (table !== 'whatsapp_opt_outs') {
        const emptyBuilder: any = {
          select: () => emptyBuilder,
          eq: () => emptyBuilder,
          maybeSingle: async () => ({ data: null, error: null }),
          single: async () => ({ data: null, error: null }),
          upsert: async () => ({ error: null }),
          insert: async () => ({ error: null }),
          delete: () => emptyBuilder,
          then: (resolve: any) => resolve({ data: [], error: null }),
        };
        return emptyBuilder;
      }

      let eqPhone: string | undefined;
      const builder: any = {
        select: () => builder,
        eq: (column: string, value: string) => {
          if (column === 'phone_number') eqPhone = value;
          return builder;
        },
        maybeSingle: async () => ({ data: eqPhone ? optOutStore.get(eqPhone) || null : null, error: null }),
        upsert: async (row: { phone_number: string; opted_out_at: string }) => {
          optOutStore.set(row.phone_number, row);
          return { error: null };
        },
        delete: () => ({
          eq: async (column: string, value: string) => {
            if (column === 'phone_number') optOutStore.delete(value);
            return { error: null };
          },
        }),
      };
      return builder;
    }),
  })),
}));

import { WHATCHIMP_TEMPLATES } from '../../src/lib/whatsapp/templates';
import {
  sendWhatsAppMessage,
  registerOptOut,
  removeOptOut,
  isOptedOut
} from '../../src/lib/whatsapp/whatchimp-client';

function mockSupabase({ profiles, business, certificate, ledgerInsertError }: { profiles?: any[]; business?: any; certificate?: any; ledgerInsertError?: any } = {}) {
  jest.doMock('@supabase/supabase-js', () => ({
    createClient: jest.fn().mockImplementation(() => ({
      from: jest.fn().mockImplementation((table: string) => {
        const resultFor = () => {
          if (table === 'profiles') return { data: profiles ?? [], error: null };
          if (table === 'businesses') return { data: business ?? null, error: null };
          if (table === 'certificates') return { data: certificate ?? null, error: null };
          return { data: null, error: null };
        };
        const builder: any = {
          select: () => builder,
          eq: () => builder,
          not: () => builder,
          is: () => builder,
          order: () => builder,
          limit: () => builder,
          maybeSingle: async () => resultFor(),
          // TrustScoreEngine's own Supabase calls use .single() (not
          // .maybeSingle()); each of its lookups already catches its own
          // errors internally and falls back to a default score, so this
          // just needs to resolve rather than throw.
          single: async () => resultFor(),
          upsert: async () => ({ error: null }),
          // Used by message-processor.ts's recordLedgerEntry when a WhatsApp
          // "sale"/"expense" message writes a real ledger_entries row.
          insert: async () => ({ error: table === 'ledger_entries' ? (ledgerInsertError ?? null) : null }),
          then: (resolve: any) => resolve(resultFor()),
        };
        return builder;
      }),
    })),
  }));
}

const REGISTERED_PROFILE = { id: 'user-1', full_name: 'Sipho Zulu', phone: '+27 76 888 3000' };
const REGISTERED_BUSINESS = {
  id: 'biz-1',
  business_name: 'Zulu Kasi Spaza',
  industry: 'Retail & FMCG',
  trust_score: 785,
  onboarding_stage: 'formalizing',
  monthly_turnover: 28500,
  cipc_active: true,
  sars_active: true,
  bbbee_level: 1
};

describe('WhatChimp WhatsApp Enterprise Integration', () => {
  describe('Phase 1: Meta Message Template Registry', () => {
    it('should define all required authentication, utility, and marketing templates', () => {
      expect(WHATCHIMP_TEMPLATES.otp_verification).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.otp_verification.category).toBe('AUTHENTICATION');
      expect(WHATCHIMP_TEMPLATES.password_reset).toBeDefined();

      expect(WHATCHIMP_TEMPLATES.business_passport).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.business_passport.category).toBe('UTILITY');
      expect(WHATCHIMP_TEMPLATES.trust_score_update).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.certificate_issued).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.funding_application).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.compliance_reminder).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.verification_complete).toBeDefined();

      expect(WHATCHIMP_TEMPLATES.business_tip).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.business_tip.category).toBe('MARKETING');
      expect(WHATCHIMP_TEMPLATES.funding_opportunity).toBeDefined();
      expect(WHATCHIMP_TEMPLATES.weekly_newsletter).toBeDefined();
    });

    it('should include opt-out notices on marketing templates', () => {
      expect(WHATCHIMP_TEMPLATES.business_tip.content).toContain('STOP');
      expect(WHATCHIMP_TEMPLATES.funding_opportunity.content).toContain('STOP');
      expect(WHATCHIMP_TEMPLATES.weekly_newsletter.content).toContain('STOP');
    });
  });

  describe('Phase 2 & 3: Intent Classification & Message Processor', () => {
    beforeEach(() => {
      jest.resetModules();
    });

    it('should classify keywords into corresponding business intents', async () => {
      mockSupabase();
      const { classifyIntent } = await import('../../src/lib/whatsapp/message-processor');
      expect(classifyIntent('1')).toBe('trust_score');
      expect(classifyIntent('check my trust score')).toBe('trust_score');
      expect(classifyIntent('2')).toBe('funding');
      expect(classifyIntent('how to get a SEFA loan')).toBe('funding');
      expect(classifyIntent('3')).toBe('verify');
      expect(classifyIntent('4')).toBe('passport');
      expect(classifyIntent('agent')).toBe('handoff');
      expect(classifyIntent('I want to speak with a human')).toBe('handoff');
      expect(classifyIntent('billing inquiry')).toBe('handoff');
      expect(classifyIntent('stop')).toBe('opt_out');
      expect(classifyIntent('start')).toBe('opt_in');
      expect(classifyIntent('help')).toBe('help');
    });

    it('should process trust score inquiry for a real business found via profiles.phone -> businesses.user_id', async () => {
      mockSupabase({ profiles: [REGISTERED_PROFILE], business: REGISTERED_BUSINESS });
      const { processWhatsAppMessage } = await import('../../src/lib/whatsapp/message-processor');
      const result = await processWhatsAppMessage('+27768883000', 'trust score');
      expect(result.intent).toBe('trust_score');
      expect(result.response).toContain('Trust Score');
      expect(result.response).toContain('Zulu Kasi Spaza');
      expect(result.response).toContain('785');
    });

    it('should process funding readiness inquiry', async () => {
      mockSupabase({ profiles: [REGISTERED_PROFILE], business: REGISTERED_BUSINESS });
      const { processWhatsAppMessage } = await import('../../src/lib/whatsapp/message-processor');
      const result = await processWhatsAppMessage('+27768883000', 'funding');
      expect(result.intent).toBe('funding');
      expect(result.response).toContain('Funding');
    });

    it('should trigger human advisor handoff and ticket creation', async () => {
      mockSupabase({ profiles: [REGISTERED_PROFILE], business: REGISTERED_BUSINESS });
      const { processWhatsAppMessage } = await import('../../src/lib/whatsapp/message-processor');
      const result = await processWhatsAppMessage('+27768883000', 'agent please');
      expect(result.intent).toBe('handoff');
      expect(result.handoffAlert).toBe(true);
      expect(result.response).toContain('Live Advisor Alerted');
    });

    it('should prompt onboarding link when no profile/business is linked to the phone', async () => {
      mockSupabase({ profiles: [] });
      const { processWhatsAppMessage } = await import('../../src/lib/whatsapp/message-processor');
      const result = await processWhatsAppMessage('+27990001111', 'hi');
      expect(result.intent).toBe('unregistered');
      expect(result.response).toContain('Welcome to SMME411');
      expect(result.response).toContain('smme411.biz/onboarding');
    });

    // WhatsAppFirstDashboard.tsx's headline claim ("write down your sales...
    // by sending easy text messages on WhatsApp") used to be false: the real
    // webhook pipeline had no sale/expense intent at all, so typing "sale
    // 1500" silently fell through to the generic "I didn't quite catch
    // that" fallback. These pin down the real parsing + ledger write that
    // now backs that claim.
    it('should classify "sale"/"expense" messages as ledger-logging intents', async () => {
      mockSupabase();
      const { classifyIntent } = await import('../../src/lib/whatsapp/message-processor');
      expect(classifyIntent('sale 1500')).toBe('log_sale');
      expect(classifyIntent('sold R850 maize meal')).toBe('log_sale');
      expect(classifyIntent('expense 300 stock')).toBe('log_expense');
      expect(classifyIntent('spent R120 on paraffin')).toBe('log_expense');
      // Unrelated messages must not be misclassified as ledger commands.
      expect(classifyIntent('order maize')).not.toBe('log_sale');
      expect(classifyIntent('order maize')).not.toBe('log_expense');
    });

    it('should parse the amount and free-text description out of a ledger command', async () => {
      mockSupabase();
      const { parseLedgerCommand } = await import('../../src/lib/whatsapp/message-processor');
      expect(parseLedgerCommand('sale 1500')).toEqual({ type: 'SALE', amount: 1500, description: '' });
      expect(parseLedgerCommand('sold R850 maize meal')).toEqual({ type: 'SALE', amount: 850, description: 'maize meal' });
      expect(parseLedgerCommand('expense 300 stock')).toEqual({ type: 'EXPENSE', amount: 300, description: 'stock' });
      expect(parseLedgerCommand('spent R120 on paraffin')).toEqual({ type: 'EXPENSE', amount: 120, description: 'paraffin' });
      expect(parseLedgerCommand('order maize')).toBeNull();
    });

    it('should log a real sale to ledger_entries and reply with a confirmation naming the real business', async () => {
      mockSupabase({ profiles: [REGISTERED_PROFILE], business: REGISTERED_BUSINESS });
      const { processWhatsAppMessage } = await import('../../src/lib/whatsapp/message-processor');
      const result = await processWhatsAppMessage('+27768883000', 'sale 500 maize meal');
      expect(result.intent).toBe('log_sale');
      expect(result.response).toContain('Sale logged: R500');
      expect(result.response).toContain('maize meal');
      expect(result.response).toContain('Zulu Kasi Spaza');
      expect(result.response).not.toContain("couldn't save");
    });

    it('should fail closed (not claim success) when the ledger write itself fails', async () => {
      mockSupabase({ profiles: [REGISTERED_PROFILE], business: REGISTERED_BUSINESS, ledgerInsertError: { message: 'insert failed' } });
      const { processWhatsAppMessage } = await import('../../src/lib/whatsapp/message-processor');
      const result = await processWhatsAppMessage('+27768883000', 'expense 300 stock');
      expect(result.intent).toBe('log_expense');
      expect(result.response).toContain("couldn't save");
      expect(result.response).not.toContain('logged: R300');
    });
  });

  describe('Phase 4: Compliance & Opt-out (STOP) handling', () => {
    const testPhone = '+27839998877';

    it('should record opt-out when user sends STOP and block outbound messages', async () => {
      await registerOptOut(testPhone);
      expect(await isOptedOut(testPhone)).toBe(true);

      const sendResult = await sendWhatsAppMessage(testPhone, 'Hello test');
      expect(sendResult.success).toBe(false);
      expect(sendResult.status).toBe('opted_out');

      await removeOptOut(testPhone);
      expect(await isOptedOut(testPhone)).toBe(false);
    });
  });
});

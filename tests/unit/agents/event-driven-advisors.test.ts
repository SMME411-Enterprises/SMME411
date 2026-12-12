// tests/unit/agents/event-driven-advisors.test.ts
//
// dispatchAdvisorForEvent is the real, explicit-allowlist replacement for
// the removed EventBus "fire a billed Gemini call on every single event"
// hook (see src/lib/events/EventBus.ts's own history comment). Verifies it
// only acts on the two real event types it's wired to, never throws back
// to its caller, and that the funding-readiness branch uses the same real
// FUNDING_READY_SCORE threshold the rest of the app underwrites against.
import { dispatchAdvisorForEvent } from '../../../src/lib/agents/event-driven-advisors';
import { FUNDING_READY_SCORE } from '../../../src/lib/score/trustScale';

let mockTrustScore = 0;
let shouldThrow = false;
const auditLogInserts: any[] = [];

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation((table: string) => {
      if (shouldThrow) throw new Error('db unavailable');
      if (table === 'audit_logs') {
        return {
          insert: jest.fn().mockImplementation(async (row: any) => {
            auditLogInserts.push(row);
            return { data: null, error: null };
          }),
        };
      }
      if (table === 'bank_accounts') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockImplementation(async () => ({ data: [], error: null })),
        };
      }
      // handleFundingReferralClicked now reads the real, continuously-
      // updated score from trust_score_history (see event-driven-
      // advisors.ts), not the stale businesses.trust_score column.
      if (table === 'trust_score_history') {
        return {
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockImplementation(async () => ({
            data: { overall_score: mockTrustScore },
            error: null,
          })),
        };
      }
      // 'businesses' -- ComplianceAgent.getBusiness() (.single()) reads this.
      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockImplementation(async () => ({
          data: { trust_score: mockTrustScore, cipc_active: false, sars_active: false, id_verified: false },
          error: null,
        })),
      };
    }),
  })),
}));

beforeEach(() => {
  auditLogInserts.length = 0;
  shouldThrow = false;
});

describe('dispatchAdvisorForEvent', () => {
  test('no-ops for an event type outside the explicit allowlist, never touching the DB', async () => {
    await dispatchAdvisorForEvent('campaign_dispatched', 'biz-1');
    expect(auditLogInserts).toHaveLength(0);
  });

  test('business_registered runs the real ComplianceAgent and logs a compliance_advisor_initialized entry', async () => {
    await dispatchAdvisorForEvent('business_registered', 'biz-2');

    expect(auditLogInserts).toHaveLength(1);
    expect(auditLogInserts[0].business_id).toBe('biz-2');
    expect(auditLogInserts[0].action).toBe('compliance_advisor_initialized');
    expect(auditLogInserts[0].actor).toBe('system');
    expect(typeof auditLogInserts[0].metadata.message).toBe('string');
  });

  test('funding_referral_clicked reports ready when the real trust score meets FUNDING_READY_SCORE', async () => {
    mockTrustScore = FUNDING_READY_SCORE;
    await dispatchAdvisorForEvent('funding_referral_clicked', 'biz-3');

    expect(auditLogInserts).toHaveLength(1);
    expect(auditLogInserts[0].action).toBe('funding_advisor_assessment');
    expect(auditLogInserts[0].metadata.ready).toBe(true);
    expect(auditLogInserts[0].metadata.trustScore).toBe(FUNDING_READY_SCORE);
  });

  test('funding_referral_clicked reports not-ready, with the real point gap, below the threshold', async () => {
    mockTrustScore = FUNDING_READY_SCORE - 50;
    await dispatchAdvisorForEvent('funding_referral_clicked', 'biz-4');

    expect(auditLogInserts[0].metadata.ready).toBe(false);
    expect(auditLogInserts[0].metadata.message).toContain('50 more point');
  });

  test('a handler failure is swallowed, never thrown back to the caller', async () => {
    shouldThrow = true;
    await expect(dispatchAdvisorForEvent('business_registered', 'biz-5')).resolves.toBeUndefined();
    expect(auditLogInserts).toHaveLength(0);
  });
});

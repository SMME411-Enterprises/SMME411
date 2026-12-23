// tests/unit/ai/quiet-ai-engine.test.ts
//
// The design this replaces had two real bugs: isQuietTime() did exact
// string equality against range strings ('08:30' !== '08:00-09:00', so
// quiet hours never matched anything), and interruptionsToday/
// lastNotification lived on the singleton instance despite every method
// taking a businessId -- one business's notification counted against
// every other business's daily cap. These tests specifically cover both:
// a real numeric time-range check, and that state is scoped per business_id
// by querying the real notifications table rather than shared memory.
import { QuietAIEngine } from '../../../src/lib/ai/quiet-ai-engine';

let mockCountByBusiness: Record<string, number> = {};
let mockLastCreatedAtByBusiness: Record<string, string | null> = {};
let mockInsertError: any = null;
const insertedRows: any[] = [];

jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: () => ({
    from: (table: string) => {
      if (table !== 'notifications') {
        throw new Error(`Unexpected table in test: ${table}`);
      }
      return {
        select: (_cols: string, opts?: { count?: string; head?: boolean }) => {
          if (opts?.count === 'exact' && opts?.head) {
            // Count-of-recent-notifications path.
            let businessId = '';
            return {
              eq: (_col: string, val: string) => {
                businessId = val;
                return {
                  gte: async () => ({ count: mockCountByBusiness[businessId] ?? 0, error: null }),
                };
              },
            };
          }
          // Most-recent-notification path.
          let businessId = '';
          return {
            eq: (_col: string, val: string) => {
              businessId = val;
              return {
                order: () => ({
                  limit: () => ({
                    maybeSingle: async () => {
                      const createdAt = mockLastCreatedAtByBusiness[businessId] ?? null;
                      return { data: createdAt ? { created_at: createdAt } : null, error: null };
                    },
                  }),
                }),
              };
            },
          };
        },
        insert: async (row: any) => {
          insertedRows.push(row);
          return { error: mockInsertError };
        },
      };
    },
  }),
}));

describe('QuietAIEngine (src/lib/ai/quiet-ai-engine.ts)', () => {
  let engine: QuietAIEngine;

  beforeEach(() => {
    engine = new QuietAIEngine();
    mockCountByBusiness = {};
    mockLastCreatedAtByBusiness = {};
    mockInsertError = null;
    insertedRows.length = 0;
  });

  test('non-critical urgency never interrupts, regardless of time or history', async () => {
    const decision = await engine.notifyIfAppropriate(
      'biz-1',
      { type: 'revenue_change', message: 'Revenue dropped', urgency: 'warning' },
      new Date(2026, 0, 1, 14, 0)
    );
    expect(decision).toEqual({ delivered: false, reason: 'not_urgent' });
    expect(insertedRows).toHaveLength(0);
  });

  test('real numeric quiet-hours check blocks delivery inside a configured range (08:30 falls inside 08:00-09:00)', async () => {
    const decision = await engine.notifyIfAppropriate(
      'biz-1',
      { type: 'security_issue', message: 'Suspicious login', urgency: 'critical' },
      new Date(2026, 0, 1, 8, 30)
    );
    expect(decision).toEqual({ delivered: false, reason: 'quiet_hours' });
  });

  test('a time just outside a quiet-hour boundary is correctly NOT blocked (09:00 is the exclusive end of 08:00-09:00)', async () => {
    const decision = await engine.notifyIfAppropriate(
      'biz-1',
      { type: 'security_issue', message: 'Suspicious login', urgency: 'critical' },
      new Date(2026, 0, 1, 9, 0)
    );
    expect(decision.reason).not.toBe('quiet_hours');
  });

  test('daily limit is enforced per business via the real notifications table, not shared in-memory state', async () => {
    mockCountByBusiness['biz-busy'] = 3;
    mockCountByBusiness['biz-quiet-day'] = 0;

    const busyDecision = await engine.notifyIfAppropriate(
      'biz-busy',
      { type: 'compliance_expiry', message: 'SARS clearance expires tomorrow', urgency: 'critical' },
      new Date(2026, 0, 1, 14, 0)
    );
    expect(busyDecision).toEqual({ delivered: false, reason: 'daily_limit_reached' });

    // A DIFFERENT business, same engine instance, same moment -- must not
    // be affected by biz-busy's count. This is exactly the bug class being
    // fixed: shared instance state would have let biz-busy's count leak in.
    const otherDecision = await engine.notifyIfAppropriate(
      'biz-quiet-day',
      { type: 'compliance_expiry', message: 'SARS clearance expires tomorrow', urgency: 'critical' },
      new Date(2026, 0, 1, 14, 0)
    );
    expect(otherDecision).toEqual({ delivered: true, reason: 'delivered' });
  });

  test('cooldown is enforced per business from the real last-notification timestamp', async () => {
    const now = new Date(2026, 0, 1, 14, 0);
    mockLastCreatedAtByBusiness['biz-1'] = new Date(now.getTime() - 60 * 1000).toISOString(); // 1 min ago

    const decision = await engine.notifyIfAppropriate(
      'biz-1',
      { type: 'funding_approval', message: 'Funding approved', urgency: 'critical' },
      now
    );
    expect(decision).toEqual({ delivered: false, reason: 'cooldown_active' });
  });

  test('a notification past the cooldown window, under the daily cap, outside quiet hours delivers for real', async () => {
    const now = new Date(2026, 0, 1, 14, 0);
    mockLastCreatedAtByBusiness['biz-1'] = new Date(now.getTime() - 10 * 60 * 1000).toISOString(); // 10 min ago
    mockCountByBusiness['biz-1'] = 1;

    const decision = await engine.notifyIfAppropriate(
      'biz-1',
      { type: 'funding_approval', message: 'Funding approved', urgency: 'critical' },
      now
    );
    expect(decision).toEqual({ delivered: true, reason: 'delivered' });
    expect(insertedRows).toEqual([
      { business_id: 'biz-1', type: 'funding_approval', message: 'Funding approved' },
    ]);
  });

  test('a real insert failure is reported honestly, not swallowed as a silent success', async () => {
    mockInsertError = { message: 'db unavailable' };
    const decision = await engine.notifyIfAppropriate(
      'biz-1',
      { type: 'security_issue', message: 'Suspicious login', urgency: 'critical' },
      new Date(2026, 0, 1, 14, 0)
    );
    expect(decision).toEqual({ delivered: false, reason: 'persist_failed' });
  });
});

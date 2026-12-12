// tests/unit/intelligence/business-intelligence-engine.test.ts
//
// business-intelligence-engine.ts's getFallbackEvents/Aggregates/Insights/
// Milestones used to seed and return specific, plausible-looking fake
// content (a "Cooperative Buying Pool Joined" event, a fabricated 82/88/84
// engagement/health/momentum aggregate, a fake "buying pool in Gugulethu"
// insight, a fake "First Event Tracked" milestone) for ANY business the
// first time Supabase failed -- indistinguishable from real per-business
// data, which defeated BusinessIntelligenceDashboard.tsx's own honest
// `recentEvents?.length > 0` -> isDemoMode check. These tests lock in the
// honest replacement: nothing invented, only what a real write actually
// stored locally (events/milestones), or an honest empty list (aggregates/
// insights, which have no local write path at all).
import { BusinessIntelligenceEngine } from '../../../src/lib/intelligence/business-intelligence-engine';

const supabaseError = { message: 'mocked: no real Supabase project in tests' };

// Every Supabase query in this engine ultimately resolves to
// { data: null, error }, however many .eq()/.order()/.limit()/.single()
// calls got chained first -- a single self-returning thenable covers the
// whole surface without hand-matching each method's real call shape.
function makeFailingQuery(): any {
  const chain: any = {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    limit: () => chain,
    range: () => chain,
    insert: () => chain,
    update: () => chain,
    single: () => Promise.resolve({ data: null, error: supabaseError }),
    then: (resolve: any) => resolve({ data: null, error: supabaseError })
  };
  return chain;
}

jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: () => ({
    from: () => makeFailingQuery()
  })
}));

describe('BusinessIntelligenceEngine (src/lib/intelligence/business-intelligence-engine.ts)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test('getAggregates returns an honest empty list, never a fabricated 82/88/84 engagement aggregate', async () => {
    const engine = new BusinessIntelligenceEngine();
    const aggregates = await engine.getAggregates('biz-no-history');
    expect(aggregates).toEqual([]);
  });

  test('getInsights returns an honest empty list, never the fabricated "buying pool in Gugulethu" insight', async () => {
    const engine = new BusinessIntelligenceEngine();
    const insights = await engine.getInsights('biz-no-history');
    expect(insights).toEqual([]);
  });

  test('getEvents returns an honest empty list for a business with no real or locally-written activity', async () => {
    const engine = new BusinessIntelligenceEngine();
    const events = await engine.getEvents('biz-no-history');
    expect(events).toEqual([]);
  });

  test('getMilestones returns an honest empty list for a business with no real or locally-written milestones', async () => {
    const engine = new BusinessIntelligenceEngine();
    const milestones = await engine.getMilestones('biz-no-history');
    expect(milestones).toEqual([]);
  });

  test('a real trackEvent() call that falls back to local storage is read back honestly, scoped to its own business', async () => {
    const engine = new BusinessIntelligenceEngine();
    await engine.trackEvent({
      businessId: 'biz-a',
      eventType: 'invoice_paid',
      eventName: 'Real Invoice Paid',
      eventCategory: 'finance'
    });

    const eventsForA = await engine.getEvents('biz-a');
    expect(eventsForA).toHaveLength(1);
    expect(eventsForA[0].eventName).toBe('Real Invoice Paid');

    // Never leaks into an unrelated business's fallback read.
    const eventsForB = await engine.getEvents('biz-b');
    expect(eventsForB).toEqual([]);
  });

  test('getIntelligenceSummary reports zero/empty, not fabricated scores, for a business with no real history', async () => {
    const engine = new BusinessIntelligenceEngine();
    const summary = await engine.getIntelligenceSummary('biz-no-history');
    expect(summary.summary.totalEvents).toBe(0);
    expect(summary.summary.engagementScore).toBe(0);
    expect(summary.recentEvents).toEqual([]);
    expect(summary.topInsights).toEqual([]);
  });
});

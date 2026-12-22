// tests/unit/funding/AlternativeCreditFile.test.ts
//
// buildAlternativeCreditFile() aggregates real money-movement data across
// four separate tables (ledger_entries, pos_transactions,
// kazang_daily_summary, financial_transactions) that nothing else in the
// codebase ever reads together. These tests verify the aggregation math
// itself and, just as importantly, that it reports null/insufficientData
// honestly rather than a fabricated-looking number when there isn't
// enough real history to support one.
function mockSupabase(tables: Record<string, any[]>) {
  jest.doMock('@supabase/supabase-js', () => ({
    createClient: jest.fn().mockImplementation(() => ({
      from: jest.fn().mockImplementation((table: string) => {
        const rows = tables[table] || [];
        const terminal = () => Promise.resolve({ data: rows, error: null });
        return {
          select: () => ({
            eq: () => ({
              gte: terminal,
              in: () => ({ gte: terminal })
            })
          })
        };
      })
    }))
  }));
}

function daysAgoIso(now: number, n: number): string {
  return new Date(now - n * 24 * 60 * 60 * 1000).toISOString();
}

describe('buildAlternativeCreditFile', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  test('aggregates real revenue, transaction counts and channel diversity across all four sources', async () => {
    const now = Date.now();
    const d = (n: number) => daysAgoIso(now, n);
    mockSupabase({
      ledger_entries: [
        { amount: 500, type: 'SALE', date: d(5) },
        { amount: 300, type: 'SALE', date: d(12) },
        { amount: 200, type: 'EXPENSE', date: d(5) } // not revenue -- must be excluded
      ],
      pos_transactions: [
        { total: 1000, payment_status: 'completed', created_at: d(3) },
        { total: 400, payment_status: 'failed', created_at: d(3) } // not a completed sale -- excluded
      ],
      kazang_daily_summary: [
        { date: d(20).slice(0, 10), total_amount: 2000, total_transactions: 15 },
        { date: d(40).slice(0, 10), total_amount: 1500, total_transactions: 10 }
      ],
      financial_transactions: [
        { amount: 800, transaction_type: 'credit', transaction_date: d(60) }
      ]
    });

    const { buildAlternativeCreditFile } = await import('../../../src/lib/funding/AlternativeCreditFile');
    const file = await buildAlternativeCreditFile('biz-1');

    expect(file.totalRevenue90d).toBeCloseTo(500 + 300 + 1000 + 2000 + 1500 + 800);
    expect(file.activeChannels.slice().sort()).toEqual(['bank', 'kazang', 'pos_payfast', 'whatsapp_ledger'].sort());
    expect(file.channelDiversityScore).toBe(4);
    // 2 real ledger SALE rows + 1 completed POS sale + 25 individual Kazang
    // sales (15+10, from the daily summary's own total_transactions, not
    // just "2 summary rows") + 1 bank credit.
    expect(file.transactionCount90d).toBe(2 + 1 + 25 + 1);
    expect(file.insufficientData).toBe(false);
  });

  test('reports insufficientData honestly instead of a fabricated trend when there is no real history', async () => {
    mockSupabase({});
    const { buildAlternativeCreditFile } = await import('../../../src/lib/funding/AlternativeCreditFile');
    const file = await buildAlternativeCreditFile('biz-empty');

    expect(file.insufficientData).toBe(true);
    expect(file.revenueTrendPct).toBeNull();
    expect(file.revenueVolatility).toBeNull();
    expect(file.totalRevenue90d).toBe(0);
    expect(file.channelDiversityScore).toBe(0);
  });

  test('reports a null trend, not "+Infinity%", when the prior 30-day period is simply empty', async () => {
    const now = Date.now();
    const d = (n: number) => daysAgoIso(now, n);
    // 5 real sales spanning 0-16 days ago -- enough to clear the
    // insufficientData gate (>=3 transactions, >=14 days of coverage) but
    // entirely inside the last 30 days, so the prior 30-60 day window has
    // genuinely zero revenue to compare against.
    mockSupabase({
      ledger_entries: [0, 4, 8, 12, 16].map((n) => ({ amount: 200, type: 'SALE', date: d(n) }))
    });

    const { buildAlternativeCreditFile } = await import('../../../src/lib/funding/AlternativeCreditFile');
    const file = await buildAlternativeCreditFile('biz-recent');

    expect(file.insufficientData).toBe(false);
    expect(file.revenueTrendPct).toBeNull();
  });

  test('a genuine decline across the 30-day trend window comes back negative', async () => {
    const now = Date.now();
    const d = (n: number) => daysAgoIso(now, n);
    mockSupabase({
      ledger_entries: [
        // Prior 30-60 days ago: strong trading
        { amount: 5000, type: 'SALE', date: d(35) },
        { amount: 5000, type: 'SALE', date: d(45) },
        { amount: 5000, type: 'SALE', date: d(55) },
        // Last 30 days: much weaker
        { amount: 1000, type: 'SALE', date: d(5) },
        { amount: 1000, type: 'SALE', date: d(15) }
      ]
    });

    const { buildAlternativeCreditFile } = await import('../../../src/lib/funding/AlternativeCreditFile');
    const file = await buildAlternativeCreditFile('biz-declining');

    expect(file.insufficientData).toBe(false);
    expect(file.revenueTrendPct).not.toBeNull();
    expect(file.revenueTrendPct as number).toBeLessThan(0);
  });
});

describe('summarizeCreditFile', () => {
  test('never claims a trend figure the file itself reports as null', async () => {
    const { summarizeCreditFile } = await import('../../../src/lib/funding/AlternativeCreditFile');
    const summary = summarizeCreditFile({
      totalRevenue90d: 5000,
      transactionCount90d: 10,
      activeDaysCount90d: 8,
      activeChannels: ['whatsapp_ledger'],
      channelDiversityScore: 1,
      revenueTrendPct: null,
      revenueVolatility: null,
      dataCoverageDays: 20,
      insufficientData: false,
      generatedAt: new Date().toISOString()
    });
    expect(summary).not.toMatch(/%/);
    expect(summary).toContain((5000).toLocaleString('en-ZA'));
  });

  test('is honest about thin data instead of presenting a confident-looking figure', async () => {
    const { summarizeCreditFile } = await import('../../../src/lib/funding/AlternativeCreditFile');
    const summary = summarizeCreditFile({
      totalRevenue90d: 0,
      transactionCount90d: 1,
      activeDaysCount90d: 1,
      activeChannels: [],
      channelDiversityScore: 0,
      revenueTrendPct: null,
      revenueVolatility: null,
      dataCoverageDays: 2,
      insufficientData: true,
      generatedAt: new Date().toISOString()
    });
    expect(summary).toMatch(/not enough/i);
  });
});

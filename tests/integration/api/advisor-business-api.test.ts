/** @jest-environment node */
// tests/integration/api/advisor-business-api.test.ts
//
// backend/routes/advisor-business.js -- the owner-facing Business Advisor
// added to turn the Command Centre into a daily operational tool. Checks
// the two distinct auth gates (admin session for the UI-facing routes,
// a shared CRON_SECRET for the scheduler-facing ones) and that nothing
// here ever claims success without a real report, consistent with this
// session's no-fabrication standard.
import request from 'supertest';

const profiles: Record<string, { role: string }> = {
  'admin-user-1': { role: 'admin' },
  'trader-user-1': { role: 'trader' }
};

const insertedReports: any[] = [];

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        const map: Record<string, { id: string; email: string }> = {
          valid_admin_token: { id: 'admin-user-1', email: 'admin@smme411.co.za' },
          valid_trader_token: { id: 'trader-user-1', email: 'trader@smme411.co.za' }
        };
        const user = map[token];
        if (!user) return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
        return { data: { user }, error: null };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'profiles') {
        return {
          select: () => ({
            eq: (_f: string, value: string) => ({
              maybeSingle: async () => ({ data: profiles[value] || null, error: null })
            })
          })
        };
      }
      if (tableName === 'business_advisory_reports') {
        return {
          insert: jest.fn().mockImplementation(async (row: any) => {
            insertedReports.push(row);
            return { data: row, error: null };
          }),
          select: () => ({
            eq: (_f: string, _v: string) => ({
              order: () => ({
                limit: () => ({
                  maybeSingle: async () => ({ data: null, error: null })
                })
              })
            })
          })
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

jest.mock('../../../backend/lib/business-advisor.js', () => {
  const actual = jest.requireActual('../../../backend/lib/business-advisor.js');
  return {
    ...actual,
    generateAdvisorReport: jest.fn().mockImplementation(async (type: string) => ({
      type,
      label: `Test ${type}`,
      cadence: actual.DAILY_REPORT_TYPES.includes(type) ? 'daily' : 'weekly',
      content: `Test content for ${type}`,
      model: 'test-model',
      latencyMs: 1,
      metricsSnapshot: { generatedAt: new Date().toISOString() },
      generatedAt: new Date().toISOString()
    }))
  };
});

import { app } from '../../../backend/server.js';

const ORIGINAL_GEMINI_KEY = process.env.GEMINI_API_KEY;
const ORIGINAL_CRON_SECRET = process.env.CRON_SECRET;

afterEach(() => {
  process.env.GEMINI_API_KEY = ORIGINAL_GEMINI_KEY;
  process.env.CRON_SECRET = ORIGINAL_CRON_SECRET;
  insertedReports.length = 0;
});

describe('GET /api/advisor/business/latest (admin only)', () => {
  test('rejects an unauthenticated request', async () => {
    await request(app).get('/api/advisor/business/latest').expect(401);
  });

  test('rejects a signed-in non-admin user', async () => {
    await request(app)
      .get('/api/advisor/business/latest')
      .set('Authorization', 'Bearer valid_trader_token')
      .expect(403);
  });

  test('an admin gets all six report slots (even if empty)', async () => {
    const res = await request(app)
      .get('/api/advisor/business/latest')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Object.keys(res.body.reports).sort()).toEqual(
      ['strategist', 'market_opportunities', 'marketing_strategy', 'bottleneck_diagnosis', 'revenue_growth_plan', 'weekly_advisor'].sort()
    );
  });
});

describe('POST /api/advisor/business/:type/generate (admin only)', () => {
  test('rejects an unauthenticated request', async () => {
    await request(app).post('/api/advisor/business/strategist/generate').expect(401);
  });

  test('rejects an unknown report type', async () => {
    delete process.env.GEMINI_API_KEY;
    await request(app)
      .post('/api/advisor/business/not-a-real-type/generate')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(400);
  });

  test('fails closed (503) when GEMINI_API_KEY is not configured -- never fakes a report', async () => {
    delete process.env.GEMINI_API_KEY;
    const res = await request(app)
      .post('/api/advisor/business/strategist/generate')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(503);
    expect(res.body.success).toBe(false);
    expect(res.body.configured).toBe(false);
  });

  test('generates and persists a real report when configured', async () => {
    process.env.GEMINI_API_KEY = 'test-key-for-advisor';
    const res = await request(app)
      .post('/api/advisor/business/strategist/generate')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.report.type).toBe('strategist');
    expect(insertedReports).toHaveLength(1);
    expect(insertedReports[0].triggered_by).toBe('manual');
  });
});

describe('POST /api/advisor/business/run-daily and /run-weekly (cron secret only)', () => {
  test('fails closed when CRON_SECRET is not configured on the server', async () => {
    delete process.env.CRON_SECRET;
    await request(app)
      .post('/api/advisor/business/run-daily')
      .set('x-cron-secret', 'anything')
      .expect(503);
  });

  test('rejects a wrong or missing cron secret', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    await request(app).post('/api/advisor/business/run-daily').expect(401);
    await request(app)
      .post('/api/advisor/business/run-daily')
      .set('x-cron-secret', 'wrong-secret')
      .expect(401);
  });

  test('runs all five daily reports with the correct secret', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    process.env.GEMINI_API_KEY = 'test-key-for-advisor';
    const res = await request(app)
      .post('/api/advisor/business/run-daily')
      .set('x-cron-secret', 'the-real-secret')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.results).toHaveLength(5);
    expect(insertedReports.filter((r) => r.triggered_by === 'cron')).toHaveLength(5);
  });

  test('runs the one weekly report with the correct secret', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    process.env.GEMINI_API_KEY = 'test-key-for-advisor';
    const res = await request(app)
      .post('/api/advisor/business/run-weekly')
      .set('x-cron-secret', 'the-real-secret')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0].type).toBe('weekly_advisor');
  });
});

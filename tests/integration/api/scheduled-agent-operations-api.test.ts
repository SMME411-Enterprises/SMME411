/** @jest-environment node */
// tests/integration/api/scheduled-agent-operations-api.test.ts
//
// backend/routes/scheduled-agent-operations.js -- the cron-facing route
// that replaced the in-process setTimeout/setInterval previously inside
// backend/server.js for running the AI agent workforce's daily/weekly
// reports. Checks the shared requireCronSecret gate (backend/middleware/
// cronAuth.js) and that both the daily and weekly operations actually run.
import request from 'supertest';

const mockRunDailyOperations = jest.fn().mockResolvedValue({ ran: true, scope: 'daily' });
const mockRunWeeklyOperations = jest.fn().mockResolvedValue({ ran: true, scope: 'weekly' });

jest.mock('../../../backend/routes/agents.js', () => ({
  ...jest.requireActual('../../../backend/routes/agents.js'),
  orchestrator: {
    runDailyOperations: mockRunDailyOperations,
    runWeeklyOperations: mockRunWeeklyOperations
  }
}));

import { app } from '../../../backend/server.js';

const ORIGINAL_CRON_SECRET = process.env.CRON_SECRET;

afterEach(() => {
  process.env.CRON_SECRET = ORIGINAL_CRON_SECRET;
  mockRunDailyOperations.mockClear();
  mockRunWeeklyOperations.mockClear();
});

describe('POST /api/scheduled-agent-operations/run (cron secret only)', () => {
  test('fails closed when CRON_SECRET is not configured on the server', async () => {
    delete process.env.CRON_SECRET;
    await request(app)
      .post('/api/scheduled-agent-operations/run')
      .set('x-cron-secret', 'anything')
      .expect(503);
  });

  test('rejects a missing or wrong cron secret', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    await request(app).post('/api/scheduled-agent-operations/run').expect(401);
    await request(app)
      .post('/api/scheduled-agent-operations/run')
      .set('x-cron-secret', 'wrong-secret')
      .expect(401);
  });

  test('runs both the daily and weekly agent-workforce operations with the correct secret', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    const res = await request(app)
      .post('/api/scheduled-agent-operations/run')
      .set('x-cron-secret', 'the-real-secret')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.daily).toEqual({ ran: true, scope: 'daily' });
    expect(res.body.weekly).toEqual({ ran: true, scope: 'weekly' });
    expect(mockRunDailyOperations).toHaveBeenCalledTimes(1);
    expect(mockRunDailyOperations).toHaveBeenCalledWith('scheduler');
    expect(mockRunWeeklyOperations).toHaveBeenCalledTimes(1);
    expect(mockRunWeeklyOperations).toHaveBeenCalledWith('scheduler');
  });

  test('reports a failure (and still runs the other operation) if one of the two throws', async () => {
    process.env.CRON_SECRET = 'the-real-secret';
    mockRunDailyOperations.mockRejectedValueOnce(new Error('Gemini quota exhausted'));

    const res = await request(app)
      .post('/api/scheduled-agent-operations/run')
      .set('x-cron-secret', 'the-real-secret')
      .expect(500);

    expect(res.body.success).toBe(false);
    expect(res.body.daily.error).toContain('Gemini quota exhausted');
    expect(res.body.weekly).toEqual({ ran: true, scope: 'weekly' });
  });
});

// tests/unit/sms/scheduled-sms.test.ts
//
// Scheduled SMS campaigns used to live in a local file (scheduled-sms.json)
// on process disk -- not shared across fly.toml's min_machines_running = 2
// Machines. Moved to a real, shared scheduled_sms table (see
// supabase/migrations/496_scheduled_sms.sql); this test now mocks
// backend/shared.js's supabase client with an in-memory table instead of
// reading/writing a local file.
import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

let store: Map<string, any>;

function makeBuilder() {
  const filters: Record<string, any> = {};
  let lteFilter: { col: string; val: string } | null = null;
  let pendingUpdate: any = null;

  const builder: any = {
    select: () => builder,
    eq: (col: string, val: any) => { filters[col] = val; return builder; },
    lte: (col: string, val: string) => { lteFilter = { col, val }; return builder; },
    update: (payload: any) => { pendingUpdate = payload; return builder; },
    then: (resolve: any) => {
      let rows = Array.from(store.values());
      for (const [col, val] of Object.entries(filters)) {
        rows = rows.filter((r) => r[col] === val);
      }
      if (lteFilter) {
        rows = rows.filter((r) => new Date(r[lteFilter!.col]).getTime() <= new Date(lteFilter!.val).getTime());
      }
      if (pendingUpdate) {
        for (const r of rows) Object.assign(r, pendingUpdate);
      }
      resolve({ data: rows, error: null });
    }
  };
  return builder;
}

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation(() => makeBuilder())
  }
}));

import { processScheduledSms } from '../../../backend/routes/sms.js';

describe('processScheduledSms', () => {
  const oldEnv = process.env;

  beforeEach(() => {
    process.env = { ...oldEnv };
    delete process.env.AFRICASTALKING_API_KEY;
    store = new Map();
  });

  afterEach(() => {
    process.env = oldEnv;
  });

  it('sends a pending campaign whose scheduled_at has passed, and marks it sent', async () => {
    store.set('1', { id: '1', recipients: ['+27821234567'], message: 'Due now', scheduled_at: new Date(Date.now() - 60000).toISOString(), status: 'pending' });

    await processScheduledSms();

    const item = store.get('1');
    expect(item.status).toBe('sent');
    expect(item.sent_at).toBeDefined();
    expect(item.result.success).toBe(true);
  });

  it('leaves a pending campaign scheduled for the future untouched', async () => {
    store.set('2', { id: '2', recipients: ['+27821234567'], message: 'Not yet', scheduled_at: new Date(Date.now() + 60 * 60000).toISOString(), status: 'pending' });

    await processScheduledSms();

    const item = store.get('2');
    expect(item.status).toBe('pending');
    expect(item.sent_at).toBeUndefined();
  });

  it('does not re-send a campaign that is already sent or cancelled', async () => {
    const past = new Date(Date.now() - 60000).toISOString();
    store.set('3', { id: '3', recipients: ['+27821234567'], message: 'Already sent', scheduled_at: past, status: 'sent', sent_at: past });
    store.set('4', { id: '4', recipients: ['+27821234567'], message: 'Cancelled', scheduled_at: past, status: 'cancelled' });

    await processScheduledSms();

    expect(store.get('3').status).toBe('sent');
    expect(store.get('4').status).toBe('cancelled');
  });

  it('does not double-send a campaign another worker already claimed', async () => {
    const past = new Date(Date.now() - 60000).toISOString();
    store.set('5', { id: '5', recipients: ['+27821234567'], message: 'Racing', scheduled_at: past, status: 'pending' });

    // Simulate a concurrent worker's claim winning the race by flipping
    // status away from 'pending' the moment it's read as due, before this
    // call's own claim UPDATE runs.
    const realFrom = (await import('../../../backend/shared.js')).supabase.from;
    let callCount = 0;
    (realFrom as jest.Mock).mockImplementation(() => {
      callCount++;
      const builder = makeBuilder();
      if (callCount === 2) {
        // This is the claim UPDATE -- flip the row out from under it first.
        store.get('5').status = 'processing';
      }
      return builder;
    });

    await processScheduledSms();

    expect(store.get('5').status).toBe('processing');
  });
});

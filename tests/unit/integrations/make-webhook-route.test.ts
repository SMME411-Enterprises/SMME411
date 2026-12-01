/** @jest-environment node */
// tests/unit/integrations/make-webhook-route.test.ts
//
// Before this, backend/routes/make.js's POST /webhook verified the HMAC
// signature, logged the payload, and discarded it -- a verified call had
// nothing real happen to it. This covers the real behavior: a verified
// inbound call is durably recorded to make_inbound_events, and an admin
// can read it back via GET /inbound (which, like every other admin route
// in this app, must reject a non-admin session).
import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

const insertedEvents: any[] = [];
const existingHashes: string[] = [];
const storedEvents = [
  { id: 'evt-1', payload: { hello: 'world' }, source: 'make.com', received_at: '2026-01-01T00:00:00Z' }
];

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_admin_token') {
          return { data: { user: { id: 'admin-user-1' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((table: string) => {
      if (table === 'profiles') {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role: 'admin' }, error: null }) }) }) };
      }
      if (table === 'make_inbound_events') {
        return {
          insert: (row: any) => {
            insertedEvents.push(row);
            return Promise.resolve({ error: null });
          },
          select: () => ({
            // GET /inbound's real listing query.
            order: () => ({
              limit: () => Promise.resolve({ data: storedEvents, error: null })
            }),
            // POST /webhook's idempotency dedup check -- returns whatever
            // payload_hash values existingHashes currently holds, so
            // individual tests can simulate "this exact payload was
            // already recorded in the dedup window".
            eq: (_field: string, hash: string) => ({
              gte: () => ({
                limit: () => Promise.resolve({
                  data: existingHashes.includes(hash) ? [{ id: 'dup-1' }] : [],
                  error: null
                })
              })
            })
          })
        };
      }
      throw new Error(`Unexpected table in test: ${table}`);
    })
  }
}));

import express from 'express';
import request from 'supertest';
import crypto from 'crypto';
import { makeRoutes } from '../../../backend/routes/make.js';

describe('Make.com webhook route', () => {
  let app: express.Express;
  const secret = 'test-make-secret';
  const oldEnv = process.env.MAKE_WEBHOOK_SECRET;

  beforeAll(() => {
    process.env.MAKE_WEBHOOK_SECRET = secret;
    app = express();
    app.use(express.json({
      verify: (req: any, _res, buf) => { req.rawBody = buf; }
    }));
    app.use('/api/make', makeRoutes);
  });

  afterAll(() => {
    process.env.MAKE_WEBHOOK_SECRET = oldEnv;
  });

  test('POST /webhook with a valid signature persists the payload instead of discarding it', async () => {
    const body = { scenario: 'test', data: { foo: 'bar' } };
    const rawBody = JSON.stringify(body);
    const signature = `sha256=${crypto.createHmac('sha256', secret).update(rawBody).digest('hex')}`;

    const res = await request(app)
      .post('/api/make/webhook')
      .set('x-make-signature', signature)
      .set('Content-Type', 'application/json')
      .send(body);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(insertedEvents).toHaveLength(1);
    expect(insertedEvents[0].payload).toEqual(body);
    expect(insertedEvents[0].source).toBe('make.com');
    expect(insertedEvents[0].payload_hash).toBeTruthy();

    // Simulate Make.com retrying the exact same delivery (standard
    // webhook-sender behavior on a timeout) -- scripts/check-webhook-
    // security.js's own exemption comment for this route said a real
    // idempotency guard is needed the moment this handler acts on the
    // payload; this is that guard.
    existingHashes.push(insertedEvents[0].payload_hash);
    const retry = await request(app)
      .post('/api/make/webhook')
      .set('x-make-signature', signature)
      .set('Content-Type', 'application/json')
      .send(body);

    expect(retry.status).toBe(200);
    expect(insertedEvents).toHaveLength(1);
  });

  test('POST /webhook rejects a missing signature', async () => {
    const res = await request(app).post('/api/make/webhook').send({ data: {} });
    expect(res.status).toBe(401);
  });

  test('GET /inbound rejects an unauthenticated request', async () => {
    const res = await request(app).get('/api/make/inbound');
    expect(res.status).toBe(401);
  });

  test('GET /inbound returns the real recorded events for an admin session', async () => {
    const res = await request(app)
      .get('/api/make/inbound')
      .set('Authorization', 'Bearer valid_admin_token');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.events).toEqual(storedEvents);
  });
});

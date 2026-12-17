/** @jest-environment node */
// tests/integration/api/admin-env-api.test.ts
//
// backend/routes/core-legacy.js's GET /admin/env never returns a real
// secret value, only a masked '••••••••' placeholder when one is set.
// POST /admin/env used to write that literal masked string back into
// .env.local and process.env for every untouched field whenever the
// admin saved -- so a save with zero real edits destroyed every
// already-configured secret. This suite locks in the fix: a masked,
// unchanged field must be left alone, while a real, changed value must
// still be written.
//
// It also locks in the later production-hardening pass: writes are
// refused outside a deliberately non-production environment, only the
// documented envSchema keys may ever be written (no arbitrary env var
// injection), and every write/blocked-write attempt is recorded to
// governance_audit_logs (by key name only, never by value).
import request from 'supertest';

const auditInserts: any[] = [];

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    auth: {
      getUser: jest.fn().mockImplementation(async (token: string) => {
        if (token === 'valid_admin_token') {
          return { data: { user: { id: 'admin-user-1', email: 'admin@smme411.co.za' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid or expired session JWT' } };
      })
    },
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { role: 'admin' }, error: null })
            })
          })
        };
      }
      if (tableName === 'governance_audit_logs') {
        return {
          insert: async (row: any) => {
            auditInserts.push(row);
            return { data: null, error: null };
          }
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  writeFileSync: jest.fn()
}));

import { app } from '../../../backend/server.js';
import fs from 'fs';

const AUTH = { Authorization: 'Bearer valid_admin_token' };
const MASKED = '••••••••';

describe('POST /api/admin/env (backend/routes/core-legacy.js)', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'real-secret-key-123';
    (fs.writeFileSync as jest.Mock).mockClear();
    auditInserts.length = 0;
  });

  test('rejects unauthenticated requests', async () => {
    await request(app).post('/api/admin/env').send({ variables: [] }).expect(401);
  });

  test('GET returns the masked placeholder, never the real value', async () => {
    const res = await request(app).get('/api/admin/env').set(AUTH).expect(200);
    const geminiVar = res.body.variables.find((v: any) => v.key === 'GEMINI_API_KEY');
    expect(geminiVar.value).toBe(MASKED);
    expect(geminiVar.value).not.toContain('real-secret-key-123');
  });

  test('saving with the masked placeholder unchanged does NOT wipe the real secret', async () => {
    await request(app)
      .post('/api/admin/env')
      .set(AUTH)
      .send({ variables: [{ key: 'GEMINI_API_KEY', value: MASKED }] })
      .expect(200);

    expect(process.env.GEMINI_API_KEY).toBe('real-secret-key-123');
    const written = (fs.writeFileSync as jest.Mock).mock.calls[0][1] as string;
    expect(written).toContain('GEMINI_API_KEY=real-secret-key-123');
    expect(written).not.toContain(MASKED);
  });

  test('saving a real, changed value overwrites the old secret', async () => {
    await request(app)
      .post('/api/admin/env')
      .set(AUTH)
      .send({ variables: [{ key: 'GEMINI_API_KEY', value: 'brand-new-key-456' }] })
      .expect(200);

    expect(process.env.GEMINI_API_KEY).toBe('brand-new-key-456');
  });

  test('records a governance_audit_logs entry by key name, never by value, on a successful save', async () => {
    await request(app)
      .post('/api/admin/env')
      .set(AUTH)
      .send({ variables: [{ key: 'GEMINI_API_KEY', value: 'brand-new-key-789' }] })
      .expect(200);

    expect(auditInserts).toHaveLength(1);
    expect(auditInserts[0]).toMatchObject({ action: 'ADMIN_ENV_WRITE', executed_by: 'admin@smme411.co.za', severity: 'critical' });
    expect(auditInserts[0].details).toContain('GEMINI_API_KEY');
    expect(auditInserts[0].details).not.toContain('brand-new-key-789');
  });

  // Previously ANY key name the client sent was written to .env.local and
  // live process.env with no whitelist at all -- a compromised/phished
  // admin session (or a CSRF against this route) could inject an
  // arbitrary variable into the running process, not just edit one of
  // the 6 documented integration keys.
  test('rejects an undocumented key instead of writing it', async () => {
    const res = await request(app)
      .post('/api/admin/env')
      .set(AUTH)
      .send({ variables: [{ key: 'NODE_TLS_REJECT_UNAUTHORIZED', value: '0' }] })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('NODE_TLS_REJECT_UNAUTHORIZED');
    expect(process.env.NODE_TLS_REJECT_UNAUTHORIZED).toBeUndefined();
    expect((fs.writeFileSync as jest.Mock)).not.toHaveBeenCalled();
  });

  // The VPS production target used to be the one environment where this
  // write actually succeeded in production (only Fly.io's ephemeral
  // filesystem was blocked) -- a compromised admin session there got full
  // live secret read/write with no additional control.
  describe('in a production environment', () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalAllowWrites = process.env.ALLOW_ADMIN_ENV_WRITES;

    beforeEach(() => {
      process.env.NODE_ENV = 'production';
      delete process.env.ALLOW_ADMIN_ENV_WRITES;
    });

    afterEach(() => {
      process.env.NODE_ENV = originalNodeEnv;
      if (originalAllowWrites === undefined) delete process.env.ALLOW_ADMIN_ENV_WRITES;
      else process.env.ALLOW_ADMIN_ENV_WRITES = originalAllowWrites;
    });

    test('GET reports writesDisabled with a reason', async () => {
      const res = await request(app).get('/api/admin/env').set(AUTH).expect(200);
      expect(res.body.writesDisabled).toBe(true);
      expect(res.body.writesDisabledReason).toMatch(/disabled in production/i);
    });

    test('POST refuses the write, leaves the real secret untouched, and audit-logs the blocked attempt', async () => {
      const res = await request(app)
        .post('/api/admin/env')
        .set(AUTH)
        .send({ variables: [{ key: 'GEMINI_API_KEY', value: 'attacker-controlled-key' }] })
        .expect(501);

      expect(res.body.success).toBe(false);
      expect(process.env.GEMINI_API_KEY).toBe('real-secret-key-123');
      expect((fs.writeFileSync as jest.Mock)).not.toHaveBeenCalled();
      expect(auditInserts).toHaveLength(1);
      expect(auditInserts[0]).toMatchObject({ action: 'ADMIN_ENV_WRITE_BLOCKED', severity: 'warning' });
    });

    test('ALLOW_ADMIN_ENV_WRITES=true re-enables writes for a deliberate one-off', async () => {
      process.env.ALLOW_ADMIN_ENV_WRITES = 'true';
      await request(app)
        .post('/api/admin/env')
        .set(AUTH)
        .send({ variables: [{ key: 'GEMINI_API_KEY', value: 'deliberate-override-key' }] })
        .expect(200);

      expect(process.env.GEMINI_API_KEY).toBe('deliberate-override-key');
    });
  });
});

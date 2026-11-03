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
import request from 'supertest';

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
});

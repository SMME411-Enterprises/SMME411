/** @jest-environment node */
// tests/integration/api/white-label-instances-api.test.ts
//
// Verifies POST/GET /api/command-centre/white-label/instances
// (backend/routes/command-centre.js -> WhiteLabelPlatform) persists a real
// row reflecting what was actually requested, instead of the old
// behaviour: createInstance() returning a throwaway in-memory object and
// getInstance() always returning the same hardcoded "Nedbank SMME Portal"
// regardless of the id passed in.
import request from 'supertest';
import { app } from '../../../backend/server.js';

const instances: any[] = [];

function makeChain(tableName: string) {
  const chain: any = {
    insert: (row: any) => {
      const saved = { id: `wl-${instances.length + 1}`, created_at: new Date().toISOString(), ...row };
      instances.push(saved);
      return {
        select: () => ({
          single: async () => ({ data: saved, error: null }),
        }),
      };
    },
    select: () => chain,
    order: () => ({ then: (resolve: any) => resolve({ data: instances, error: null }) }),
    then: (resolve: any) => resolve({ data: instances, error: null }),
  };
  return chain;
}

jest.mock('../../../src/lib/supabase/serverClient.ts', () => ({
  createServerSupabaseClient: () => ({
    from: jest.fn((tableName: string) => makeChain(tableName)),
  }),
}));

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
            eq: (_f: string, value: string) => ({
              maybeSingle: async () => ({ data: value === 'admin-user-1' ? { role: 'admin' } : null, error: null })
            })
          })
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

describe('Real white-label instance provisioning (backend/routes/command-centre.js)', () => {
  test('rejects a non-admin request', async () => {
    await request(app).post('/api/command-centre/white-label/instances').send({ name: 'X', brand: 'Y' }).expect(401);
  });

  test('persists what was actually requested, not a hardcoded bank', async () => {
    const res = await request(app)
      .post('/api/command-centre/white-label/instances')
      .set('Authorization', 'Bearer valid_admin_token')
      .send({ name: 'Acme SMME Portal', brand: 'Acme Bank' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.instance.name).toBe('Acme SMME Portal');
    expect(res.body.instance.brand).toBe('Acme Bank');
    // Previously every instance, regardless of what was requested, came
    // back as the hardcoded "Nedbank SMME Portal".
    expect(res.body.instance.brand).not.toBe('Nedbank');

    const listRes = await request(app)
      .get('/api/command-centre/white-label/instances')
      .set('Authorization', 'Bearer valid_admin_token')
      .expect(200);
    expect(listRes.body.instances.some((i: any) => i.brand === 'Acme Bank')).toBe(true);
  });
});

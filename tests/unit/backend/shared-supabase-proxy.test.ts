// tests/unit/backend/shared-supabase-proxy.test.ts
//
import { TextEncoder, TextDecoder } from 'util';
(global as any).TextEncoder = TextEncoder;
(global as any).TextDecoder = TextDecoder;
//
// backend/shared.js's createSafeSupabaseClient wraps every supabase.from()
// call used across ~27 route files. Its builder had two compounding bugs,
// both only reachable when a real Supabase project IS configured (so
// invisible in this repo's usual test setup, which runs with no real
// project and always takes the mock-fallback branch):
//
//   1. .select(fields) discarded `fields` entirely and forced
//      chain.operation = 'select' -- any column-projection or embedded-
//      relation select string was silently replaced with `SELECT *`, and
//   2. because of (1), the extremely common @supabase-js idiom
//      `.insert(data).select('*').single()` had its operation overwritten
//      from 'insert' back to 'select' by the trailing .select() call, so
//      the real INSERT never actually ran at all -- a bare, unfiltered
//      SELECT ran instead.
//
// These tests force hasRealSupabaseProject's real-project branch (by
// setting real-looking env vars before a fresh module load) and swap in a
// fake @supabase/supabase-js client to verify the real call shape.
describe('backend/shared.js Supabase proxy (real-project code path)', () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.resetModules();
    jest.dontMock('@supabase/supabase-js');
  });

  function setRealProjectEnv() {
    process.env.SUPABASE_URL = 'https://real-test-project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'real-test-service-role-key';
  }

  test('insert(...).select(...).single() issues a real INSERT, not a SELECT', async () => {
    setRealProjectEnv();
    jest.resetModules();

    const insertedRow = { id: 'row-1', name: 'Test Row' };
    const fakeBuilder: any = {
      insert: jest.fn(() => fakeBuilder),
      select: jest.fn(() => fakeBuilder),
      eq: jest.fn(() => fakeBuilder),
      single: jest.fn(() => fakeBuilder),
      then: (resolve: any) => resolve({ data: insertedRow, error: null }),
    };
    const fakeRealClient = { from: jest.fn(() => fakeBuilder) };

    jest.doMock('@supabase/supabase-js', () => ({
      createClient: jest.fn(() => fakeRealClient),
    }));

    const { supabase } = require('../../../backend/shared.js');
    const { data, error } = await supabase
      .from('award_winners')
      .insert({ business_id: 'biz-1', category_id: 'cat-1' })
      .select('*')
      .single();

    expect(error).toBeNull();
    expect(data).toEqual(insertedRow);
    // The real insert must actually have been called with the real
    // payload -- this is the crux of the bug: it used to never be called
    // at all once .select() followed it.
    expect(fakeBuilder.insert).toHaveBeenCalledWith({ business_id: 'biz-1', category_id: 'cat-1' });
    expect(fakeBuilder.select).toHaveBeenCalledWith('*');
    expect(fakeBuilder.single).toHaveBeenCalled();
  });

  test('a plain select forwards the real column/embedded-relation string, not a bare select()', async () => {
    setRealProjectEnv();
    jest.resetModules();

    const fakeBuilder: any = {
      select: jest.fn(() => fakeBuilder),
      eq: jest.fn(() => fakeBuilder),
      then: (resolve: any) => resolve({ data: [], error: null }),
    };
    const fakeRealClient = { from: jest.fn(() => fakeBuilder) };

    jest.doMock('@supabase/supabase-js', () => ({
      createClient: jest.fn(() => fakeRealClient),
    }));

    const { supabase } = require('../../../backend/shared.js');
    await supabase
      .from('award_winners')
      .select('id, business_id, businesses(business_name, location)')
      .eq('category_id', 'cat-1');

    expect(fakeBuilder.select).toHaveBeenCalledWith('id, business_id, businesses(business_name, location)');
  });

  test('update(...).select(...) issues a real UPDATE, not a SELECT', async () => {
    setRealProjectEnv();
    jest.resetModules();

    const fakeBuilder: any = {
      update: jest.fn(() => fakeBuilder),
      select: jest.fn(() => fakeBuilder),
      eq: jest.fn(() => fakeBuilder),
      then: (resolve: any) => resolve({ data: [{ id: 'row-1', status: 'completed' }], error: null }),
    };
    const fakeRealClient = { from: jest.fn(() => fakeBuilder) };

    jest.doMock('@supabase/supabase-js', () => ({
      createClient: jest.fn(() => fakeRealClient),
    }));

    const { supabase } = require('../../../backend/shared.js');
    await supabase.from('award_nominations').update({ status: 'completed' }).eq('id', 'row-1').select('*');

    expect(fakeBuilder.update).toHaveBeenCalledWith({ status: 'completed' });
    expect(fakeBuilder.select).toHaveBeenCalledWith('*');
  });
});

// tests/integration/database/benchmark-snapshots-migration.test.ts
//
// Static checks on supabase/migrations/457_benchmark_snapshots_and_region_scoping.sql
// (same convention as migrations.test.ts -- no live Postgres instance is
// available in this test environment, so the RPC's actual SQL execution is
// covered at the call-boundary level in
// tests/unit/benchmarking/industry-benchmarks.test.ts instead). This file
// locks in the real migration's structure: the benchmark_snapshots table
// and its RLS, and get_peer_benchmarks()'s region-scoping parameter and
// honest minimum-sample-size fallback.
import fs from 'fs';
import path from 'path';

describe('457_benchmark_snapshots_and_region_scoping.sql', () => {
  const migrationPath = path.join(process.cwd(), 'supabase', 'migrations', '457_benchmark_snapshots_and_region_scoping.sql');
  let sql: string;

  beforeAll(() => {
    expect(fs.existsSync(migrationPath)).toBe(true);
    sql = fs.readFileSync(migrationPath, 'utf8');
  });

  test('creates the benchmark_snapshots table with one row per business per day', () => {
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS benchmark_snapshots/);
    expect(sql).toMatch(/UNIQUE\(business_id,\s*snapshot_date\)/);
  });

  test('enables RLS with an owner-scoped select policy and a service-role policy', () => {
    expect(sql).toMatch(/ALTER TABLE benchmark_snapshots ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/benchmark_snapshots_owner_select/);
    expect(sql).toMatch(/businesses\.user_id = auth\.uid\(\)/);
    expect(sql).toMatch(/benchmark_snapshots_service_role_all/);
  });

  test('capture_benchmark_snapshots() is idempotent per (business_id, snapshot_date)', () => {
    expect(sql).toMatch(/CREATE OR REPLACE FUNCTION capture_benchmark_snapshots\(\)/);
    expect(sql).toMatch(/ON CONFLICT \(business_id, snapshot_date\) DO UPDATE SET/);
  });

  test('get_peer_benchmarks() accepts an optional p_region parameter, defaulting to NULL (backward compatible)', () => {
    expect(sql).toMatch(/CREATE OR REPLACE FUNCTION get_peer_benchmarks\(p_business_id UUID, p_region TEXT DEFAULT NULL\)/);
  });

  test('region scoping only activates with at least 3 real regional peers, and always reports regionScoped honestly', () => {
    expect(sql).toMatch(/v_region_count >= 3/);
    expect(sql).toMatch(/v_use_region := true/);
    expect(sql).toMatch(/'regionScoped',\s*v_use_region/);
  });

  test('the final peer aggregate query filters by region only when region scoping was actually chosen', () => {
    expect(sql).toMatch(/NOT v_use_region OR location ILIKE/);
  });
});

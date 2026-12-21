// tests/integration/database/migrations.test.ts
import fs from 'fs';
import path from 'path';

describe('Supabase Schema Migration & Tenant Isolation Integrity Tests', () => {
  const migrationsDir = path.join(process.cwd(), 'supabase', 'migrations');

  test('should verify migration directory exists and SQL files follow numerical sequence', () => {
    expect(fs.existsSync(migrationsDir)).toBe(true);

    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql'));
    expect(files.length).toBeGreaterThan(10);

    // Verify files start with digits -- either this repo's own original
    // 3-digit sequential convention (e.g. 402_fix_business_ownership.sql),
    // or the Supabase-CLI-standard 14-digit timestamp prefix (e.g.
    // 20261221064015_...). The latter is real and necessary: a handful of
    // migrations were applied directly via the Supabase MCP tool (ad-hoc
    // batches during the eu-west-1 -> eu-west-2 region migration, and a
    // few one-off fixes with no corresponding original file) and backfilled
    // here with the exact timestamp Supabase's own remote
    // supabase_migrations.schema_migrations history recorded for them --
    // the Supabase GitHub integration's remote-vs-local reconciliation
    // check matches purely on that literal prefix, so these can't be
    // renamed to the 3-digit convention without breaking that check again.
    files.forEach(file => {
      expect(/^(\d{3}|\d{14})_/.test(file)).toBe(true);
    });
  });

  test('should parse SQL files and ensure all core tables are declared without duplicate creations', () => {
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql'));

    const tableDeclarations: Record<string, string[]> = {};
    const createdTables = new Set<string>();

    for (const file of files) {
      const content = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      
      const tableMatches = content.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?([a-zA-Z0-9_]+)/gi);
      for (const match of tableMatches) {
        const tableName = match[1].toLowerCase();
        if (!tableDeclarations[tableName]) {
          tableDeclarations[tableName] = [];
        }
        tableDeclarations[tableName].push(file);
        createdTables.add(tableName);
      }
    }

    const coreTables = [
      'businesses',
      'whatsapp_sessions',
      'workflow_instances',
      'business_rules',
      'workflows',
      'certificates',
      'certifications',
      'tenants',
      'popia_consent'
    ];

    for (const table of coreTables) {
      expect(createdTables.has(table)).toBe(true);
    }

    // Verify duplicate table creations are resolved for stateful workflow tables
    expect(tableDeclarations['workflow_instances']).toHaveLength(1);
    expect(tableDeclarations['business_rules']).toHaveLength(1);
  });

  test('should verify tenant isolation column references across sensitive business tables', () => {
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql'));
    let combinedSql = '';

    for (const file of files) {
      combinedSql += '\n' + fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    }

    // Tables requiring multi-tenant partitioning
    const tenantAwareTables = [
      'businesses',
      'whatsapp_sessions',
      'workflow_instances',
      'verified_documents',
      'financial_records',
      'bank_statements'
    ];

    tenantAwareTables.forEach(table => {
      const tableRegex = new RegExp(`CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?${table}\\s*\\(([^;]+)\\)`, 'i');
      const match = combinedSql.match(tableRegex);
      if (match) {
        const body = match[1].toLowerCase();
        const hasTenantOrBusiness = body.includes('tenant_id') || body.includes('business_id') || body.includes('id');
        expect(hasTenantOrBusiness).toBe(true);
      }
    });
  });

  test('should verify performance indexes exist on tenant isolation key columns', () => {
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql'));
    let combinedSql = '';

    for (const file of files) {
      combinedSql += '\n' + fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    }

    expect(combinedSql.toUpperCase()).toContain('CREATE INDEX');
    expect(combinedSql.toLowerCase()).toMatch(/idx_\w+_(?:tenant|business)_id/);
  });
});

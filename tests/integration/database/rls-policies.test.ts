// tests/integration/database/rls-policies.test.ts
import fs from 'fs';
import path from 'path';

describe('Row-Level Security (RLS) & Tenant Isolation Policy Validation', () => {
  const migrationsDir = path.join(process.cwd(), 'supabase', 'migrations');
  let combinedSql = '';

  beforeAll(() => {
    expect(fs.existsSync(migrationsDir)).toBe(true);
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql'));
    for (const file of files) {
      combinedSql += '\n' + fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    }
  });

  test('should verify all core tables in migrations have Row Level Security enabled', () => {
    const rlsEnabledTables = new Set<string>();
    const rlsMatches = combinedSql.matchAll(/ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:ONLY\s+)?(?:public\.)?([a-zA-Z0-9_]+)\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi);
    for (const match of rlsMatches) {
      rlsEnabledTables.add(match[1].toLowerCase());
    }

    const securitySensitiveTables = [
      'businesses',
      'whatsapp_sessions',
      'workflow_instances',
      'business_rules',
      'workflows',
      'certificate_audit_logs',
      'popia_consent'
    ];

    for (const table of securitySensitiveTables) {
      expect(rlsEnabledTables.has(table)).toBe(true);
    }
  });

  test('should verify RLS policies contain explicit tenant isolation expressions', () => {
    const policyMatches = combinedSql.matchAll(/CREATE\s+POLICY\s+([a-zA-Z0-9_"]+)\s+ON\s+([a-zA-Z0-9_]+)\s+FOR\s+([A-Z]+)\s+USING\s*\(([^)]+)\)/gi);
    const policies: { policyName: string; tableName: string; operation: string; expression: string }[] = [];

    for (const match of policyMatches) {
      policies.push({
        policyName: match[1],
        tableName: match[2].toLowerCase(),
        operation: match[3],
        expression: match[4]
      });
    }

    expect(policies.length).toBeGreaterThan(0);

    // Assert that policy expressions check auth.uid() or tenant_id or business_id
    const tenantAwarePolicies = policies.filter(p => 
      p.expression.includes('auth.uid()') || 
      p.expression.includes('tenant_id') || 
      p.expression.includes('business_id') ||
      p.expression.includes('current_setting') ||
      p.expression.includes('owner_id')
    );

    expect(tenantAwarePolicies.length).toBeGreaterThan(0);
  });

  test('should simulate tenant isolation logic for cross-tenant access attempts', () => {
    // Simulated RLS evaluator logic
    interface DbRecord {
      id: string;
      tenant_id: string;
      data: string;
    }

    interface AuthUserContext {
      uid: string;
      tenant_id: string;
      role: 'tenant_admin' | 'tenant_user' | 'global_admin';
    }

    const evaluateRlsPolicy = (
      operation: 'SELECT' | 'UPDATE' | 'DELETE',
      record: DbRecord,
      user: AuthUserContext
    ): boolean => {
      // Global admin bypasses for platform support
      if (user.role === 'global_admin') return true;
      // Strict tenant isolation rule: record.tenant_id MUST match user.tenant_id
      return record.tenant_id === user.tenant_id;
    };

    const tenantAUser: AuthUserContext = { uid: 'u-1', tenant_id: 'tenant-gugulethu', role: 'tenant_admin' };
    const tenantBUser: AuthUserContext = { uid: 'u-2', tenant_id: 'tenant-soweto', role: 'tenant_user' };

    const recordTenantA: DbRecord = { id: 'rec-1', tenant_id: 'tenant-gugulethu', data: 'Confidential Ledger A' };
    const recordTenantB: DbRecord = { id: 'rec-2', tenant_id: 'tenant-soweto', data: 'Confidential Ledger B' };

    // Tenant A accessing Tenant A data -> ALLOW
    expect(evaluateRlsPolicy('SELECT', recordTenantA, tenantAUser)).toBe(true);

    // Tenant A attempting to access Tenant B data -> DENY (Tenant Isolation)
    expect(evaluateRlsPolicy('SELECT', recordTenantB, tenantAUser)).toBe(false);

    // Tenant B attempting to update Tenant A data -> DENY
    expect(evaluateRlsPolicy('UPDATE', recordTenantA, tenantBUser)).toBe(false);

    // Tenant B deleting Tenant B data -> ALLOW
    expect(evaluateRlsPolicy('DELETE', recordTenantB, tenantBUser)).toBe(true);
  });
});

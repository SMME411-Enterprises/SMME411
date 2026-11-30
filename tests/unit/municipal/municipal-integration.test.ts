// tests/unit/municipal/municipal-integration.test.ts
//
// Before supabase/migrations/448_licence_applications.sql, this table
// didn't exist at all against a real Supabase project, and nothing could
// ever move an application out of 'pending' -- there was no decision
// endpoint. These tests exercise the new decideLicenceApplication /
// listLicenceApplications methods (onboarding/pipeline audit item #11)
// against an in-memory fake of the `licence_applications` table.
import { MunicipalIntegration } from '../../../src/lib/integrations/municipal/municipal-integration';

function mockSupabase(initialRows: any[] = []) {
  const rows: any[] = [...initialRows];

  class FakeQuery {
    private filtered: any[];
    constructor(source: any[]) {
      this.filtered = [...source];
    }
    eq(col: string, val: any) {
      this.filtered = this.filtered.filter((r) => r[col] === val);
      return this;
    }
    order() {
      return this;
    }
    range(from: number, to: number) {
      this.filtered = this.filtered.slice(from, to + 1);
      return this;
    }
    async maybeSingle() {
      return { data: this.filtered[0] || null, error: null };
    }
    async single() {
      return { data: this.filtered[0] || null, error: null };
    }
    then(resolve: any, reject: any) {
      return Promise.resolve({ data: this.filtered, error: null }).then(resolve, reject);
    }
  }

  jest.doMock('@supabase/supabase-js', () => ({
    createClient: jest.fn().mockImplementation(() => ({
      from: jest.fn().mockImplementation((table: string) => {
        if (table !== 'licence_applications') {
          return { select: () => new FakeQuery([]) };
        }
        return {
          insert: async (record: any) => {
            rows.push({ id: `row-${rows.length + 1}`, ...record });
            return { data: record, error: null };
          },
          select: () => new FakeQuery(rows),
          update: (patch: any) => ({
            eq: (col: string, val: any) => ({
              select: () => ({
                single: async () => {
                  const idx = rows.findIndex((r) => r[col] === val);
                  if (idx === -1) return { data: null, error: { message: 'not found' } };
                  rows[idx] = { ...rows[idx], ...patch };
                  return { data: rows[idx], error: null };
                }
              })
            })
          })
        };
      })
    }))
  }));

  return rows;
}

describe('MunicipalIntegration real licence-application pipeline', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  test('applyForLicence persists a real pending row', async () => {
    mockSupabase();
    const { MunicipalIntegration: Fresh } = await import('../../../src/lib/integrations/municipal/municipal-integration');
    const integration = new Fresh();

    const result = await integration.applyForLicence('biz-1', 'cpt', 'informal', {});

    expect(result.success).toBe(true);
    expect(result.applicationId).toMatch(/^LIC-/);

    const statuses = await integration.getLicenceStatus('biz-1');
    expect(statuses).toHaveLength(1);
    expect(statuses[0].status).toBe('pending');
  });

  test('decideLicenceApplication approves a pending application for real', async () => {
    mockSupabase([
      { id: 'row-1', application_id: 'LIC-1', business_id: 'biz-1', municipality_id: 'cpt', licence_type: 'informal', status: 'pending', created_at: new Date().toISOString() }
    ]);
    const { MunicipalIntegration: Fresh } = await import('../../../src/lib/integrations/municipal/municipal-integration');
    const integration = new Fresh();

    const result = await integration.decideLicenceApplication('LIC-1', 'approved', 'admin-1', 'Inspection passed');

    expect(result.success).toBe(true);
    expect(result.application.status).toBe('approved');
    expect(result.application.decision_notes).toBe('Inspection passed');
    expect(result.application.decided_by).toBe('admin-1');
  });

  test('decideLicenceApplication refuses to re-decide an already-decided application', async () => {
    mockSupabase([
      { id: 'row-1', application_id: 'LIC-1', business_id: 'biz-1', municipality_id: 'cpt', licence_type: 'informal', status: 'approved', created_at: new Date().toISOString() }
    ]);
    const { MunicipalIntegration: Fresh } = await import('../../../src/lib/integrations/municipal/municipal-integration');
    const integration = new Fresh();

    await expect(integration.decideLicenceApplication('LIC-1', 'rejected', 'admin-1')).rejects.toThrow(/already been approved/);
  });

  test('decideLicenceApplication fails closed for an unknown application id', async () => {
    mockSupabase([]);
    const { MunicipalIntegration: Fresh } = await import('../../../src/lib/integrations/municipal/municipal-integration');
    const integration = new Fresh();

    await expect(integration.decideLicenceApplication('LIC-does-not-exist', 'approved', 'admin-1')).rejects.toThrow(/was not found/);
  });

  test('listLicenceApplications can filter by status', async () => {
    mockSupabase([
      { id: 'row-1', application_id: 'LIC-1', business_id: 'biz-1', municipality_id: 'cpt', licence_type: 'informal', status: 'pending', created_at: new Date().toISOString() },
      { id: 'row-2', application_id: 'LIC-2', business_id: 'biz-2', municipality_id: 'jhb', licence_type: 'food', status: 'approved', created_at: new Date().toISOString() }
    ]);
    const { MunicipalIntegration: Fresh } = await import('../../../src/lib/integrations/municipal/municipal-integration');
    const integration = new Fresh();

    const pending = await integration.listLicenceApplications({ status: 'pending' });
    expect(pending).toHaveLength(1);
    expect(pending[0].application_id).toBe('LIC-1');

    const all = await integration.listLicenceApplications();
    expect(all).toHaveLength(2);
  });
});

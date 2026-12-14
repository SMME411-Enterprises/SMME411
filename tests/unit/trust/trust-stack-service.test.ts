// tests/unit/trust/trust-stack-service.test.ts
import { TrustStackService } from '../../../src/lib/trust/trust-stack-service';

// Tracks every .from('businesses').update(payload) call so tests can
// assert verifyElement() syncs the real businesses column, not just
// business_verifications.
const businessesUpdateCalls: Record<string, any>[] = [];

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation((table: string) => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { id_verified: true, cipc_verified: true, tax_verified: true },
        error: null
      }),
      insert: jest.fn().mockResolvedValue({ error: null }),
      upsert: jest.fn().mockResolvedValue({ error: null }),
      update: jest.fn().mockImplementation((payload: Record<string, any>) => {
        if (table === 'businesses') businessesUpdateCalls.push(payload);
        return { eq: jest.fn().mockResolvedValue({ error: null }) };
      })
    })),
    // TrustScoreEngine.addPoints applies its delta via this RPC (see
    // add_trust_score_component_points, 465_trust_score_atomic_update.sql)
    // instead of a separate read-then-upsert -- just needs to resolve with
    // some numeric new-score value for this test's purposes.
    rpc: jest.fn().mockResolvedValue({ data: 40, error: null })
  }))
}));

describe('TrustStackService', () => {
  let service: TrustStackService;

  beforeEach(() => {
    service = new TrustStackService();
    businessesUpdateCalls.length = 0;
  });

  test('should verify CIPC and return points', async () => {
    const result = await service.verifyElement('test-biz-id', 'cipc', { registrationNumber: '2023/123456/07' });
    expect(result.success).toBe(true);
    expect(result.pointsAwarded).toBe(40);
  });

  test('should retrieve verification status correctly', async () => {
    const status = await service.getVerificationStatus('test-biz-id');
    expect(status.cipc).toBe(true);
    expect(status.identity).toBe(true);
  });

  // Locks in the fix for the businesses.cipc_active/sars_active/
  // id_verified/bank_account_opened vs business_verifications divergence:
  // a real verifyElement() call previously only persisted to
  // business_verifications, which 15+ real modules never read -- they all
  // read the businesses columns instead, which only POST /verify/manual
  // and the admin manual-review route ever set directly.
  test.each([
    ['cipc', 'cipc_active'],
    ['sars', 'sars_active'],
    ['identity', 'id_verified'],
    ['bank', 'bank_account_opened']
  ])('verifyElement(%s) also syncs businesses.%s', async (elementType, column) => {
    await service.verifyElement('test-biz-id', elementType as any, {});
    const matching = businessesUpdateCalls.find((payload) => payload[column] === true);
    expect(matching).toBeDefined();
  });

  test('verifyElement(address) does not touch businesses -- no matching column exists', async () => {
    await service.verifyElement('test-biz-id', 'address', {});
    expect(businessesUpdateCalls.length).toBe(0);
  });
});

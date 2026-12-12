// tests/unit/trust/trust-stack-service.test.ts
import { TrustStackService } from '../../../src/lib/trust/trust-stack-service';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { id_verified: true, cipc_verified: true, tax_verified: true },
        error: null
      }),
      insert: jest.fn().mockResolvedValue({ error: null }),
      upsert: jest.fn().mockResolvedValue({ error: null })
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
});

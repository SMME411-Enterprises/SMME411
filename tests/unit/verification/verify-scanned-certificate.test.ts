const mockFrom = jest.fn();

jest.mock('../../../src/lib/db/supabase', () => ({
  supabase: { from: (...args: any[]) => mockFrom(...args) },
}));

import { verifyScannedCertificate } from '../../../src/lib/certificates/verifyScannedCertificate';

function chain(result: { data: any; error?: any }) {
  const builder: any = {
    select: jest.fn(() => builder),
    or: jest.fn(() => builder),
    maybeSingle: jest.fn(() => Promise.resolve(result)),
  };
  return builder;
}

describe('verifyScannedCertificate', () => {
  beforeEach(() => {
    mockFrom.mockReset();
  });

  test('reports not found, not a fabricated verified record, when no certificates or certifications row matches', async () => {
    mockFrom.mockImplementation(() => chain({ data: null }));

    const result = await verifyScannedCertificate('https://smme411.biz/verify/certificate/CERT-DOES-NOT-EXIST');

    expect(result.found).toBe(false);
    expect(result.certificateNumber).toBe('CERT-DOES-NOT-EXIST');
  });

  test('returns the real certificate record when the certificates table has a match', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'certificates') {
        return chain({
          data: {
            id: 'cert-row-1',
            certificate_number: 'CERT-2026-0819',
            business_id: 'biz-1',
            level: 'trusted',
            status: 'active',
            issue_date: '2026-01-01',
            expiry_date: '2027-01-01',
            verification_hash: 'hash-abc',
            businesses: { business_name: 'Gugulethu Trader' }
          }
        });
      }
      return chain({ data: null });
    });

    const result = await verifyScannedCertificate('https://smme411.biz/verify/certificate/CERT-2026-0819');

    expect(result.found).toBe(true);
    expect(result.certificateNumber).toBe('CERT-2026-0819');
    expect(result.businessName).toBe('Gugulethu Trader');
    expect(result.level).toBe('trusted');
  });

  test('falls back to the certifications table when certificates has no match', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'certificates') return chain({ data: null });
      if (table === 'certifications') {
        return chain({
          data: {
            id: 'certification-row-1',
            business_id: 'biz-2',
            level: 'verified',
            status: 'active',
            verification_hash: 'hash-xyz',
            businesses: null
          }
        });
      }
      return chain({ data: null });
    });

    const result = await verifyScannedCertificate('hash-xyz');

    expect(result.found).toBe(true);
    expect(result.certificateNumber).toBe('hash-xyz');
    // RLS blocks the businesses join for a business the viewer doesn't
    // own -- an honest fallback label, not a guessed name.
    expect(result.businessName).toBe('Registered SMME');
  });

  test('reports not found rather than throwing when the lookup errors', async () => {
    mockFrom.mockImplementation(() => {
      throw new Error('network error');
    });

    const result = await verifyScannedCertificate('CERT-2026-0819');

    expect(result.found).toBe(false);
  });
});

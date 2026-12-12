/** @jest-environment node */
// tests/integration/api/public-business-profile-api.test.ts
//
// Covers the new, real, rate-limited GET /api/public/business/:id route
// (backend/routes/public.js) that PublicBusinessProfile.tsx now reads
// from, replacing its previous unthrottled client-side VerifiedDNA.ts +
// direct Supabase reads. Separate test file (own mocks) rather than
// extending public-api.test.ts, since that file's `businesses` mock
// ignores the id filter entirely.
import request from 'supertest';
import { app } from '../../../backend/server.js';

const businesses = new Map<string, any>([
  ['biz-public-verified-1', {
    id: 'biz-public-verified-1',
    business_name: 'Gugulethu Spaza Traders',
    industry: 'Retail',
    location: 'Gugulethu, Western Cape',
    employee_count: 4,
    registration_number: 'CIPC-2021-123456',
    cipc_active: true,
    sars_active: true,
    sars_number: 'SARS-7890',
    trust_score: 712,
    created_at: '2021-03-01T00:00:00.000Z'
  }],
  ['biz-public-unverified-1', {
    id: 'biz-public-unverified-1',
    business_name: 'Khayelitsha Fruit Stand',
    industry: 'Food',
    location: 'Khayelitsha, Western Cape',
    employee_count: 1,
    registration_number: null,
    cipc_active: false,
    sars_active: false,
    sars_number: null,
    trust_score: 0,
    created_at: '2024-01-01T00:00:00.000Z'
  }]
]);

const bankAccounts = new Map<string, any>([
  ['bank-1', { id: 'bank-1', business_id: 'biz-public-verified-1', verification_status: 'verified' }]
]);

const directoryListings = new Map<string, any>([
  ['listing-1', {
    business_id: 'biz-public-verified-1',
    listing_description: 'A genuinely published, verified spaza shop.',
    public_email: 'contact@gugulethuspaza.co.za',
    public_phone: '+27821112222',
    is_published: true,
    visibility: 'PUBLIC'
  }]
]);

const certificates = new Map<string, any>([
  ['cert-1', {
    certificate_number: 'SMME411-CERT-0001',
    business_id: 'biz-public-verified-1',
    level: 'verified',
    issue_date: '2024-06-01',
    expiry_date: '2025-06-01',
    status: 'active'
  }]
]);

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'businesses') {
        return {
          select: () => ({
            eq: (_f: string, id: string) => ({
              maybeSingle: async () => ({ data: businesses.get(id) || null, error: null })
            })
          })
        };
      }
      if (tableName === 'bank_accounts') {
        const chain: any = {
          __filters: {} as Record<string, any>,
          select: () => chain,
          eq: (field: string, value: any) => { chain.__filters[field] = value; return chain; },
          limit: () => chain,
          maybeSingle: async () => {
            const rows = [...bankAccounts.values()].filter((r) =>
              Object.entries(chain.__filters).every(([k, v]) => r[k] === v)
            );
            return { data: rows[0] || null, error: null };
          }
        };
        return chain;
      }
      if (tableName === 'business_directory') {
        const chain: any = {
          __filters: {} as Record<string, any>,
          select: () => chain,
          eq: (field: string, value: any) => { chain.__filters[field] = value; return chain; },
          maybeSingle: async () => {
            const rows = [...directoryListings.values()].filter((r) =>
              Object.entries(chain.__filters).every(([k, v]) => r[k] === v)
            );
            return { data: rows[0] || null, error: null };
          }
        };
        return chain;
      }
      if (tableName === 'certificates') {
        const chain: any = {
          __filters: {} as Record<string, any>,
          select: () => chain,
          eq: (field: string, value: any) => { chain.__filters[field] = value; return chain; },
          order: () => ({
            then: (resolve: any) => {
              const rows = [...certificates.values()].filter((r) =>
                Object.entries(chain.__filters).every(([k, v]) => r[k] === v)
              );
              return resolve({ data: rows, error: null });
            }
          })
        };
        return chain;
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

describe('GET /api/public/business/:id (backend/routes/public.js)', () => {
  test('returns 404 for a business that does not exist, no auth required', async () => {
    const res = await request(app).get('/api/public/business/does-not-exist').expect(404);
    expect(res.body.success).toBe(false);
  });

  test('returns real, snake_case-sourced business + verification data for a verified business', async () => {
    const res = await request(app).get('/api/public/business/biz-public-verified-1').expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.business.name).toBe('Gugulethu Spaza Traders');
    expect(res.body.business.registrationNumber).toBe('CIPC-2021-123456');
    expect(res.body.business.email).toBe('contact@gugulethuspaza.co.za');
    expect(res.body.business.isPublished).toBe(true);

    // Real trust score read from the actual snake_case column -- not
    // silently falling back to the 450 baseline the old camelCase bug
    // (business.trustScore, which is never set on a real row) produced.
    expect(res.body.verifiedDNA.trustScore).toBe(712);

    const cipcSource = res.body.verifiedDNA.verificationSources.find((s: any) => s.type === 'cipc');
    const bankSource = res.body.verifiedDNA.verificationSources.find((s: any) => s.type === 'bank');
    expect(cipcSource.status).toBe('verified');
    expect(bankSource.status).toBe('verified');

    expect(res.body.certificates).toHaveLength(1);
    expect(res.body.certificates[0].certificate_number).toBe('SMME411-CERT-0001');
  });

  test('a business with no bank/CIPC/SARS verification and no published listing honestly reports pending/unpublished, never fabricated', async () => {
    const res = await request(app).get('/api/public/business/biz-public-unverified-1').expect(200);

    expect(res.body.business.isPublished).toBe(false);
    expect(res.body.business.email).toBeNull();
    expect(res.body.verifiedDNA.trustScore).toBe(0);

    for (const source of res.body.verifiedDNA.verificationSources) {
      expect(source.status).toBe('pending');
    }
    expect(res.body.certificates).toHaveLength(0);
  });
});

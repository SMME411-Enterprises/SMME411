/** @jest-environment node */
// tests/integration/api/public-api.test.ts
import request from 'supertest';
import { app } from '../../../backend/server.js';

const directoryRows = [
  {
    id: 'listing-1',
    business_id: 'biz-1',
    slug: 'real-spaza',
    listing_title: 'Real Spaza Traders',
    listing_description: 'A real, published listing.',
    tagline: 'Genuinely open for business',
    logo_url: '',
    cover_image_url: '',
    public_email: 'contact@realspaza.co.za',
    public_phone: '+27821234567',
    website_url: '',
    industry: 'Retail',
    sub_industry: 'FMCG',
    year_established: 2022,
    employee_count: 3,
    city: 'Soweto',
    province: 'Gauteng',
    trust_score: 640,
    trust_level: 'SILVER',
    is_published: true,
    is_verified: true,
    is_featured: false,
    visibility: 'PUBLIC',
    categories: ['Retail'],
    services: [],
    updated_at: new Date().toISOString(),
    published_at: new Date().toISOString()
  },
  {
    id: 'listing-2',
    business_id: 'biz-2',
    slug: 'unpublished-biz',
    listing_title: 'Unpublished Business',
    is_published: false,
    visibility: 'PUBLIC',
    trust_score: 900
  }
];

jest.mock('../../../backend/shared.js', () => ({
  ...jest.requireActual('../../../backend/shared.js'),
  supabase: {
    from: jest.fn().mockImplementation((tableName: string) => {
      if (tableName === 'business_directory') {
        const chain: any = {
          __filters: {} as Record<string, any>,
          select: () => chain,
          eq: (field: string, value: any) => {
            chain.__filters[field] = value;
            return chain;
          },
          order: () => ({
            then: (resolve: any) => {
              const rows = directoryRows.filter((r) =>
                Object.entries(chain.__filters).every(([k, v]) => (r as any)[k] === v)
              );
              return resolve({ data: rows, error: null });
            }
          }),
          maybeSingle: async () => {
            const rows = directoryRows.filter((r) =>
              Object.entries(chain.__filters).every(([k, v]) => (r as any)[k] === v)
            );
            return { data: rows[0] || null, error: null };
          }
        };
        return chain;
      }
      if (tableName === 'certifications') {
        return {
          select: () => ({
            eq: async (_f: string, value: string) => ({
              data: value === 'real-hash-123'
                ? [{
                    id: 'cert-1',
                    business_id: 'biz-1',
                    level: 'verified',
                    issue_date: new Date().toISOString(),
                    expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
                    verification_hash: 'real-hash-123',
                    status: 'active'
                  }]
                : [],
              error: null
            })
          })
        };
      }
      if (tableName === 'businesses') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { id: 'biz-1', business_name: 'Real Spaza Traders', trust_score: 640 }, error: null }),
              single: async () => ({ data: { id: 'biz-1', business_name: 'Real Spaza Traders', trust_score: 640 }, error: null })
            })
          })
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    })
  }
}));

jest.mock('../../../src/lib/warehouse/ImpactWarehouse.ts', () => ({
  impactWarehouse: {
    getInvestorEvidence: jest.fn().mockResolvedValue({
      total_businesses: 42,
      new_businesses_30d: 5,
      total_funding_unlocked: 125000,
      businesses_funded: 3,
      jobs_created: 11,
      compliance_achieved: 8,
      snapshot_date: new Date().toISOString()
    })
  }
}));

describe('Real public-site data API (backend/routes/public.js)', () => {
  test('GET /api/public/stats returns real aggregate numbers, no auth required', async () => {
    const res = await request(app).get('/api/public/stats').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.total_businesses).toBe(42);
    expect(res.body.total_funding_unlocked).toBe(125000);
  });

  test('GET /api/public/directory only returns published listings', async () => {
    const res = await request(app).get('/api/public/directory').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.listings).toHaveLength(1);
    expect(res.body.listings[0].slug).toBe('real-spaza');
  });

  test('GET /api/public/directory/:slug returns 404 for an unpublished/unknown slug', async () => {
    await request(app).get('/api/public/directory/unpublished-biz').expect(404);
    await request(app).get('/api/public/directory/does-not-exist').expect(404);
  });

  test('GET /api/public/directory/:slug returns the real listing', async () => {
    const res = await request(app).get('/api/public/directory/real-spaza').expect(200);
    expect(res.body.listing.title).toBe('Real Spaza Traders');
  });

  test('GET /api/public/verify/:hash returns 404 for an unknown hash instead of fabricating a match', async () => {
    const res = await request(app).get('/api/public/verify/not-a-real-hash').expect(404);
    expect(res.body.valid).toBe(false);
  });

  test('GET /api/public/verify/:hash returns the real certificate for a valid hash', async () => {
    const res = await request(app).get('/api/public/verify/real-hash-123').expect(200);
    expect(res.body.valid).toBe(true);
    expect(res.body.businessName).toBe('Real Spaza Traders');
  });
});

// Unit Tests for Business DNA
import { BusinessDNAEngine } from '../lib/dna/BusinessDNA';

const mockRecord = {
  id: 'test-biz-id',
  business_id: 'test-biz-id',
  name: 'Gugulethu Spaza Traders',
  business_name: 'Gugulethu Spaza Traders',
  owner: 'Thando Cele',
  location: 'Gugulethu, Cape Town',
  industry: 'Retail',
  trustScore: 65,
  registered: true,
  cipcNumber: '2026/123456/07',
  permitStatus: 'approved',
  monthlyRevenue: 18000,
  monthly_sales: 18000,
  established: 2022,
  bankAccountOpened: true,
  certification_level: 'member',
  component_scores: {
    identityVerification: 75,
    businessVerification: 75,
    compliance: 75,
    bankingVerification: 75,
    fundingReadiness: 75,
    certification: 75,
    platformActivity: 75
  }
};

let isSingleQuery = false;

const mockQuery = {
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  order: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  single: jest.fn().mockImplementation(function(this: any) {
    isSingleQuery = true;
    return this;
  }),
  maybeSingle: jest.fn().mockImplementation(function(this: any) {
    isSingleQuery = true;
    return this;
  }),
  insert: jest.fn().mockReturnThis(),
  update: jest.fn().mockReturnThis(),
  upsert: jest.fn().mockReturnThis(),
  then: jest.fn().mockImplementation(function(onFulfilled) {
    const res = {
      data: isSingleQuery ? mockRecord : [mockRecord],
      error: null
    };
    isSingleQuery = false; // reset
    return Promise.resolve(res).then(onFulfilled);
  })
};

// Mock @supabase/supabase-js directly to intercept createClient calls
jest.mock('@supabase/supabase-js', () => {
  return {
    createClient: jest.fn().mockImplementation(() => ({
      from: jest.fn().mockImplementation(() => {
        isSingleQuery = false; // reset on new query
        return mockQuery;
      })
    }))
  };
});

// Mock the localized supabase module too
jest.mock('../lib/db/supabase', () => {
  return {
    supabase: {
      from: jest.fn().mockImplementation(() => mockQuery)
    }
  };
});

describe('Business DNA Calculation Engine', () => {
  it('should calculate comprehensive multi-dimensional DNA grades', async () => {
    const dnaEngine = new BusinessDNAEngine();
    const dnaResult = await dnaEngine.calculateDNA('test-biz-id');

    expect(dnaResult).toBeDefined();
    expect(dnaResult.overall).toBeGreaterThanOrEqual(0);
    expect(dnaResult.overall).toBeLessThanOrEqual(1000); // DNA is out of 1000
    expect(dnaResult.grade).toMatch(/^[A-D]{1,3}$/);
    expect(dnaResult.components).toBeDefined();
    expect(dnaResult.components.trust).toBeDefined();
    expect(dnaResult.components.compliance).toBeDefined();
    expect(dnaResult.components.financial).toBeDefined();
  });

  it('should generate strategic insights based on components', async () => {
    const dnaEngine = new BusinessDNAEngine();
    const dnaResult = await dnaEngine.calculateDNA('test-biz-id');

    expect(dnaResult.insights.length).toBeGreaterThan(0);
    expect(dnaResult.recommendedActions.length).toBeGreaterThan(0);
  });
});

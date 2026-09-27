// Unit Tests for Business DNA and Automated Journeys
import { BusinessDNAEngine } from '../lib/dna/BusinessDNA';
import { AutomatedJourneyEngine } from '../lib/onboarding/AutomatedJourneyEngine';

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

// TrustScoreEngine constructs a privileged (service-role) Supabase client and
// can only run server-side, so AutomatedJourneyEngine fetches trust scores
// through the backend's trust-scoring route instead of instantiating it
// directly -- mock that HTTP call the same way the DB layer above is mocked.
jest.mock('../lib/api/APIClient', () => {
  return {
    api: {
      get: jest.fn().mockResolvedValue({
        success: true,
        score: {
          overall: 650,
          level: 'SILVER',
          components: {
            identityVerification: 75,
            businessVerification: 75,
            compliance: 75,
            bankingVerification: 75,
            fundingReadiness: 75,
            certification: 75,
            platformActivity: 75
          },
          breakdown: [],
          calculatedAt: new Date()
        }
      }),
      // Certificate issuance now happens through the backend's real
      // Payfast-integrated route (backend/routes/certificates.js) instead
      // of a direct client-side CertificateEngine call -- mock the same
      // shape it actually returns for the free MEMBER tier.
      post: jest.fn().mockImplementation(async (endpoint: string) => {
        if (endpoint === '/certificates/issue') {
          return {
            success: true,
            certificate: {
              id: 'cert-test-mock-1',
              businessId: 'test-biz-id',
              level: 'member',
              verificationHash: 'SMME411-MEMBER-test-MOCKHASH',
              expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
            }
          };
        }
        return { success: true };
      })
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

describe('Automated Journey Engine Workflow Pipeline', () => {
  it('should execute the 10 core automated steps for registered businesses', async () => {
    const journeyEngine = new AutomatedJourneyEngine();
    
    const stepLogs: string[] = [];
    const result = await journeyEngine.runJourney('test-biz-id', (stepId, status) => {
      stepLogs.push(`${stepId}:${status}`);
    });

    expect(result.overallStatus).toBe('success');
    expect(result.steps.length).toBe(10);
    
    // Check that steps reached completed state
    const completedSteps = result.steps.filter(s => s.status === 'completed');
    expect(completedSteps.length).toBe(10);
    
    expect(stepLogs).toContain('1_register:completed');
    expect(stepLogs).toContain('2_dna:completed');
    expect(stepLogs).toContain('3_trust:completed');
    expect(stepLogs).toContain('4_certificate:completed');
    expect(stepLogs).toContain('5_passport:completed');
    expect(stepLogs).toContain('6_directory:completed');
    expect(stepLogs).toContain('7_supplier:completed');
    expect(stepLogs).toContain('8_funding:completed');
    expect(stepLogs).toContain('9_investor:completed');
    expect(stepLogs).toContain('10_renewal:completed');
  }, 10000); // generous timeout
});

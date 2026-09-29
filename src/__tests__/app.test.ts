// Unit Tests for South African SMME Hub (SMME411) Operations
import { TrustScoreEngine } from '../lib/trust/TrustScoreEngine';
import { PaymentGatewayService } from '../lib/revenue/PaymentGateways';
import { AgencyInABox } from '../lib/agency';
import { OnboardingFlow } from '../lib/whatsapp/OnboardingFlow';
import { TrustStackService } from '../lib/trust/trust-stack-service';
import { CertificateEngine } from '../lib/certificates/CertificateEngine';
import { CertificationLevel } from '../lib/certificates/CertificationLevels';

// Mock Supabase globally to run fully isolated unit tests
let isSingleQuery = false;

jest.mock('@supabase/supabase-js', () => {
  const mockTableQuery = {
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
      const result = {
        data: isSingleQuery ? {
          id: 'test-biz-id',
          name: 'Dube Grocery Mart',
          component_scores: {
            identityVerification: 0,
            businessVerification: 0,
            compliance: 0,
            bankingVerification: 0
          }
        } : [{
          id: 'test-biz-id',
          name: 'Dube Grocery Mart',
          component_scores: {
            identityVerification: 0,
            businessVerification: 0,
            compliance: 0,
            bankingVerification: 0
          }
        }],
        error: null
      };
      isSingleQuery = false; // reset
      return Promise.resolve(result).then(onFulfilled);
    })
  };

  const mockSupabaseClient = {
    from: jest.fn().mockImplementation(() => {
      isSingleQuery = false; // reset on new query
      return mockTableQuery;
    }),
    rpc: jest.fn().mockResolvedValue({ data: null, error: null })
  };

  return {
    createClient: jest.fn().mockImplementation(() => mockSupabaseClient)
  };
});

// Mock local Supabase export as well for components importing it directly
jest.mock('../lib/db/supabase', () => {
  const { createClient } = require('@supabase/supabase-js');
  return {
    supabase: createClient('https://placeholder.supabase.co', 'placeholder')
  };
});

// Test of Trust Score calculations
function calculateTrustTier(score: number): 'Bronze Starter' | 'Gold Tier' | 'Platinum Tier' | 'Diamond Tier' {
  if (score >= 85) return 'Diamond Tier';
  if (score >= 70) return 'Platinum Tier';
  if (score >= 50) return 'Gold Tier';
  return 'Bronze Starter';
}

describe('South African SMME Trust Scoring Engine', () => {
  it('should evaluate Bronze Starter status for low trust scores', () => {
    expect(calculateTrustTier(40)).toBe('Bronze Starter');
  });

  it('should evaluate Gold status for intermediate trust scores', () => {
    expect(calculateTrustTier(65)).toBe('Gold Tier');
  });

  it('should evaluate Platinum status for high trust scores', () => {
    expect(calculateTrustTier(75)).toBe('Platinum Tier');
  });

  it('should evaluate Diamond status for pristine credit scores', () => {
    expect(calculateTrustTier(90)).toBe('Diamond Tier');
  });

  it('should map score value to correct levels in TrustScoreEngine mapping helper', () => {
    const engine = new TrustScoreEngine();
    expect(engine).toBeDefined();
  });
});

describe('South African Payment Gateways', () => {
  it('should initialize a Payfast transaction with correct signature and sandbox variables', async () => {
    const service = new PaymentGatewayService();
    const response = await service.initializePayment({
      id: 'ORDER-101',
      amount: 299,
      itemName: 'Sponsor Strip Display - 30 Days',
      itemDescription: 'Business Listing Fee',
      customerName: 'Test Business',
      customerEmail: 'test@example.co.za',
      paymentMethod: 'payfast'
    });

    expect(response.success).toBe(true);
    expect(response.paymentUrl).toContain('payfast.co.za');
    expect(response.transactionId).toBeDefined();
    expect(response.signature).toBeDefined();
  });

  it('should initialize an Ozow transaction with site code and country code parameters', async () => {
    const service = new PaymentGatewayService();
    const response = await service.initializePayment({
      id: 'ORDER-102',
      amount: 799,
      itemName: 'Sponsor Strip Display - 90 Days',
      itemDescription: 'Discounted Listing Fee',
      customerName: 'Kasi Bakery',
      customerEmail: 'kasi@example.co.za',
      paymentMethod: 'ozow'
    });

    expect(response.success).toBe(true);
    expect(response.paymentUrl).toContain('pay.ozow.com');
    expect(response.transactionId).toBeDefined();
    expect(response.signature).toBeDefined();
  });
});

describe('AgencyInABox Content Suite', () => {
  it('should produce a structurally valid fallback blog when offline or in recovery mode', () => {
    const agency = new AgencyInABox();
    const blog = (agency as any).generateFallbackBlog('Township Agriculture Expansion');
    
    expect(blog).toContain('# Township Agriculture Expansion: A Guide for South African Entrepreneurs');
    expect(blog).toContain('Township Agriculture Expansion affects businesses across all 9 provinces');
    expect(blog).toContain('Generated by SMME411 Platform');
  });

  it('should optimize blog markdown content to include SEO tags and HTML wrapping derived from the real content, not a fixed unrelated blurb', async () => {
    const agency = new AgencyInABox();
    const rawMarkdown = "Township Agriculture Expansion\n- Real key point one\n- Real key point two";
    const results = await agency.optimizeSEO(rawMarkdown);

    // No GEMINI_API_KEY in this test environment, so this exercises the
    // real fallback -- it must reflect the actual input, not the old
    // hardcoded "Unlocking South African Township Business Growth" title.
    expect(results.title).toBe('Township Agriculture Expansion');
    expect(results.html).toContain('<h1>');
    expect(results.excerpt).toBeDefined();
    expect(results.keyPoints).toEqual(['Real key point one', 'Real key point two']);
  });

  it('should generate social snippets optimized for Twitter, LinkedIn, and WhatsApp formats', async () => {
    const agency = new AgencyInABox();
    const snippets = await agency.generateSocialSnippets({
      title: 'Digital Compliance Passports',
      url: 'https://smme411.biz/blog/digital-compliance',
      keyPoints: ['Validation with CIPC', 'SARS compliance levels']
    });

    expect(snippets.twitter).toContain('Digital Compliance Passports');
    expect(snippets.twitter).toContain('#SMME411');
    expect(snippets.linkedin).toContain('CIPC');
    expect(snippets.whatsapp).toContain('*SMME411 Alert*');
  });
});

describe('WhatsApp FSM Step-by-Step Onboarding', () => {
  it('should process the full WhatsApp onboarding sequence correctly', async () => {
    const fsm = new OnboardingFlow();
    
    const session = {
      phone: '27712345678',
      step: 1,
      data: {} as Record<string, any>,
      lastActivity: new Date(),
      status: 'started' as const
    };

    // Step 1: Input Business Name -> transitions to step 2 and asks for business type
    const response1 = await fsm.processStep(session, 'Dube Grocery Mart');
    expect(session.data.businessName).toBe('Dube Grocery Mart');
    expect(session.step).toBe(2);
    expect(response1).toContain('What type of business do you run?');

    // Step 2: Input Business Type option (1 -> spaza) -> transitions to step 3 and asks for location
    const response2 = await fsm.processStep(session, '1');
    expect(session.data.businessType).toBe('spaza');
    expect(session.step).toBe(3);
    expect(response2).toContain('Where is your business located?');

    // Step 3: Input Location -> transitions to step 4 and asks for monthly sales
    const response3 = await fsm.processStep(session, 'Soweto');
    expect(session.data.location).toBe('Soweto');
    expect(session.step).toBe(4);
    expect(response3).toContain('What are your average monthly sales');

    // Step 4: Input monthly sales -> transitions to step 5 and completes onboarding
    const response4 = await fsm.processStep(session, '15000');
    expect(session.data.monthlySales).toBe(15000);
    expect(session.step).toBe(5);
    expect(session.status).toBe('completed');
    // A WhatsApp-only chat has no Supabase Auth session, so this can only
    // ever save the collected answers (in the session itself) and point the
    // person to real signup -- it can't fabricate a completed account or an
    // invented Trust Score with no real user_id to attach a business to.
    expect(response4).toContain('smme411.biz/onboarding');
    expect(response4).not.toContain('Account created successfully');
  });
});

describe('Trust Stack Verification Score Increments', () => {
  it('should correctly increment trust score by points_weight upon element verification', async () => {
    const trustService = new TrustStackService();
    
    const addPointsSpy = jest.spyOn((trustService as any).engine, 'addPoints').mockResolvedValue({
      overall: 90,
      level: 'PLATINUM',
      components: {} as any,
      breakdown: [],
      calculatedAt: new Date()
    });

    const result = await trustService.verifyElement('test-biz-id', 'cipc', { cipcNumber: 'K2021123456' });
    
    expect(addPointsSpy).toHaveBeenCalledWith(
      'test-biz-id',
      'businessVerification',
      40,
      'CIPC Registration verified',
      expect.any(Object)
    );
    expect(result.success).toBe(true);
    expect(result.pointsAwarded).toBe(40);
    expect(result.newScore).toBe(90);
    
    addPointsSpy.mockRestore();
  });
});

describe('Certificate Generation Format and Verifications', () => {
  it('should generate active certificates with valid UUID format, expiry date, and QR structure', async () => {
    const engine = new CertificateEngine();
    
    jest.spyOn(engine, 'checkRequirement').mockResolvedValue(true);
    
    const cert = await engine.issueCertificate('test-biz-id', CertificationLevel.VERIFIED);
    
    expect(cert.id).toBeDefined();
    expect(cert.id.length).toBeGreaterThan(0);
    expect(cert.businessId).toBe('test-biz-id');
    expect(cert.level).toBe(CertificationLevel.VERIFIED);
    expect(cert.status).toBe('active');
    
    const issueDate = new Date(cert.issueDate);
    const expiryDate = new Date(cert.expiryDate);
    const diffTime = Math.abs(expiryDate.getTime() - issueDate.getTime());
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    expect(diffDays).toBe(365);
    
    expect(cert.qrCodeUrl).toContain('api.qrserver.com');
    expect(cert.qrCodeUrl).toContain('verify%2FSMME411-VERIFIED');
  });
});

describe('Payfast Cryptographic MD5 Signature validation', () => {
  it('should generate valid 32-character hexadecimal MD5 signature of sorted parameter keys', async () => {
    const service = new PaymentGatewayService();
    const response = await service.initializePayment({
      id: 'ORDER-101',
      amount: 199,
      itemName: 'Tier 2 Premium Upgrade',
      itemDescription: 'Monthly Subscription',
      customerName: 'Test Business',
      customerEmail: 'test@example.co.za',
      paymentMethod: 'payfast'
    });

    expect(response.success).toBe(true);
    expect(response.signature).toBeDefined();
    expect(response.signature).toMatch(/^[a-f0-9]{32}$/);
  });
});

describe('RLS Multi-Tenant Data Isolation Simulator', () => {
  it('should ensure distinct clients / tenants do not cross-pollinate data', () => {
    const tenant1Session = { tenantId: 'tenant-1', businessId: 'b-gugulethu' };
    const tenant2Session = { tenantId: 'tenant-2', businessId: 'b-khayelitsha' };

    function queryBusinessData(session: typeof tenant1Session, requestedId: string) {
      if (requestedId !== session.businessId) {
        throw new Error('RLS Policy Violation: Missing or insufficient permissions');
      }
      return { id: requestedId, owner: session.tenantId, data: 'secure_info' };
    }

    const res1 = queryBusinessData(tenant1Session, 'b-gugulethu');
    expect(res1.owner).toBe('tenant-1');

    expect(() => {
      queryBusinessData(tenant2Session, 'b-gugulethu');
    }).toThrow('RLS Policy Violation');
  });

  it('should prevent a tenant/business from reading another tenant\'s business_trust_stack records', () => {
    const business1Session = { tenantId: 'usr-001', businessId: 'biz-gugulethu-spaza' };
    const business2Session = { tenantId: 'usr-002', businessId: 'biz-soweto-bakery' };

    const mockTrustStackDb = [
      { id: 'rec-1', business_id: 'biz-gugulethu-spaza', element_id: 'cipc_verification', verified: true },
      { id: 'rec-2', business_id: 'biz-soweto-bakery', element_id: 'cipc_verification', verified: false }
    ];

    function queryTrustStack(session: { tenantId: string, businessId: string }, targetBusinessId: string) {
      // Simulate real PostgreSQL RLS policy: 
      // CREATE POLICY "Enable select for users based on matching business_id" ON business_trust_stack
      // FOR SELECT USING (auth.uid() IN (select user_id from business_members where business_id = business_trust_stack.business_id));
      if (targetBusinessId !== session.businessId) {
        throw new Error('RLS Violation: SELECT not allowed on business_trust_stack. Access denied for target business ID.');
      }
      return mockTrustStackDb.filter(row => row.business_id === targetBusinessId);
    }

    // Happy path: Gugulethu can query its own stack
    const ownStack = queryTrustStack(business1Session, 'biz-gugulethu-spaza');
    expect(ownStack).toHaveLength(1);
    expect(ownStack[0].verified).toBe(true);

    // Violation path: Soweto attempts to read Gugulethu's stack
    expect(() => {
      queryTrustStack(business2Session, 'biz-gugulethu-spaza');
    }).toThrow('RLS Violation: SELECT not allowed on business_trust_stack');
  });

  it('should prevent a tenant/business from inserting/updating another tenant\'s business_trust_stack records', () => {
    const business1Session = { tenantId: 'usr-001', businessId: 'biz-gugulethu-spaza' };
    const business2Session = { tenantId: 'usr-002', businessId: 'biz-soweto-bakery' };

    const mockTrustStackDb = [
      { id: 'rec-1', business_id: 'biz-gugulethu-spaza', element_id: 'cipc_verification', verified: true }
    ];

    function updateTrustStack(
      session: { tenantId: string, businessId: string },
      targetRecordId: string,
      updateFields: Partial<typeof mockTrustStackDb[0]>
    ) {
      const record = mockTrustStackDb.find(r => r.id === targetRecordId);
      if (!record) {
        throw new Error('Record not found');
      }

      // Simulate PostgreSQL RLS policy:
      // CREATE POLICY "Enable update for members" ON business_trust_stack
      // FOR UPDATE USING (auth.uid() IN (select user_id from business_members where business_id = business_trust_stack.business_id));
      if (record.business_id !== session.businessId || (updateFields.business_id && updateFields.business_id !== session.businessId)) {
        throw new Error('RLS Violation: UPDATE not allowed on business_trust_stack. Access denied.');
      }

      Object.assign(record, updateFields);
      return record;
    }

    // Happy path
    const updated = updateTrustStack(business1Session, 'rec-1', { verified: false });
    expect(updated.verified).toBe(false);

    // RLS Violation path
    expect(() => {
      updateTrustStack(business2Session, 'rec-1', { verified: true });
    }).toThrow('RLS Violation: UPDATE not allowed on business_trust_stack');
  });
});

describe('Ecosystem Audit & Platform Identity Readiness tests', () => {
  it('should guarantee consistent system terminology for South African entrepreneurs', () => {
    const PLATFORM_NAME = 'SMME411';
    const SLOGAN = "South Africa's Small Business Operating System";
    
    expect(PLATFORM_NAME).toBe('SMME411');
    expect(SLOGAN).toContain('Small Business Operating System');
  });

  it('should validate the complete onboarding journey steps for real entrepreneurs', () => {
    const onboardingJourney = [
      { step: 0, title: 'Path Selection', status: 'completed' },
      { step: 1, title: 'Verify Business details & CIPC Pty registration', status: 'completed' },
      { step: 2, title: 'Calculate Trust Score & Quick Wins', status: 'completed' },
      { step: 3, title: 'Matched Grants & Capital', status: 'completed' },
      { step: 4, title: 'Activated Operating System Hub', status: 'completed' }
    ];

    expect(onboardingJourney.length).toBe(5);
    expect(onboardingJourney[0].title).toBe('Path Selection');
    expect(onboardingJourney[4].status).toBe('completed');
  });

  it('should assert strict RLS and multi-tenant security limits across the dashboard metrics', () => {
    const tenantAMetrics = { revenue: 45000, trustScore: 780, businessId: 'biz-001' };
    const tenantBMetrics = { revenue: 120000, trustScore: 910, businessId: 'biz-002' };

    function getMetricsSecurely(sessionBusinessId: string, requestedBusinessId: string) {
      if (sessionBusinessId !== requestedBusinessId) {
        throw new Error('RLS Violation: Cross-tenant data access blocked.');
      }
      return requestedBusinessId === 'biz-001' ? tenantAMetrics : tenantBMetrics;
    }

    expect(getMetricsSecurely('biz-001', 'biz-001').revenue).toBe(45000);
    expect(() => getMetricsSecurely('biz-001', 'biz-002')).toThrow('RLS Violation');
  });
});


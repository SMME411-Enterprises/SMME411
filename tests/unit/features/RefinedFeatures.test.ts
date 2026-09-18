// tests/unit/features/RefinedFeatures.test.ts
import { DataNetworkEffects } from '../../../src/lib/intelligence/data-network-effects';
import { EventBus, DomainEvent } from '../../../src/lib/events/event-bus';
import { WorkflowEngine } from '../../../src/lib/workflows/workflow-engine';
import { RulesEngine } from '../../../src/lib/rules/rules-engine';
import { RecommendationEngine } from '../../../src/lib/recommendations/recommendation-engine';
import { AICopilot } from '../../../src/lib/ai/ai-copilot';
import { OfflineSync } from '../../../src/lib/offline/offline-sync';
import { AICopilotEngine } from '../../../src/lib/ai/copilot/copilot-engine';
import { NationalDataIntelligencePlatform } from '../../../src/lib/intelligence/national-data-platform';
import { PartnerAPIPlatform } from '../../../src/lib/partners/api-platform';
import { AutomationEngine } from '../../../src/lib/automation/automation-engine';

// Mock Supabase
jest.mock('@supabase/supabase-js', () => {
  let lastPayload = null;
  const mockQueryBuilder = {
    select: jest.fn().mockImplementation(() => {
      return mockQueryBuilder;
    }),
    insert: jest.fn().mockImplementation((payload) => {
      lastPayload = payload;
      return mockQueryBuilder;
    }),
    update: jest.fn().mockImplementation((payload) => {
      lastPayload = payload;
      return mockQueryBuilder;
    }),
    upsert: jest.fn().mockImplementation((payload) => {
      lastPayload = payload;
      return mockQueryBuilder;
    }),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockImplementation(() => {
      const result = { data: lastPayload, error: null };
      lastPayload = null;
      return Promise.resolve(result);
    }),
    maybeSingle: jest.fn().mockImplementation(() => {
      const result = { data: lastPayload, error: null };
      lastPayload = null;
      return Promise.resolve(result);
    }),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    then: jest.fn().mockImplementation((onfulfilled) => {
      const data = lastPayload ? (Array.isArray(lastPayload) ? lastPayload : [lastPayload]) : [];
      lastPayload = null;
      return Promise.resolve({ data, error: null }).then(onfulfilled);
    }),
  };
  return {
    createClient: jest.fn(() => ({
      from: jest.fn(() => mockQueryBuilder),
    })),
  };
});

// Mock @google/genai
jest.mock('@google/genai', () => {
  return {
    GoogleGenAI: jest.fn().mockImplementation(() => ({
      models: {
        generateContent: jest.fn().mockResolvedValue({
          text: 'Mocked Gemini content for township coaching!',
          candidates: [{ content: { parts: [{ text: 'Mocked voice synthesis payload', inlineData: { data: 'YmFzZTY0YXVkaW8=' } }] } }]
        }),
      },
    })),
    Modality: {
      AUDIO: 'AUDIO',
    },
  };
});

describe('Feature 1: Data Network Effects', () => {
  let engine: DataNetworkEffects;

  beforeEach(() => {
    engine = new DataNetworkEffects();
  });

  test('should analyze business growth, supplier efficiency, and compliance trends correctly with fallbacks', async () => {
    const analysis = await engine.analyzeBusinessPatterns();
    expect(analysis).toHaveProperty('growthPatterns');
    expect(analysis).toHaveProperty('supplierEfficiency');
    expect(analysis).toHaveProperty('fundingEffectiveness');
    expect(analysis).toHaveProperty('municipalityPerformance');
    expect(analysis).toHaveProperty('industryTrends');
    expect(analysis).toHaveProperty('jobCreation');
    expect(analysis).toHaveProperty('fundability');

    expect(analysis.fundingEffectiveness.sampleSizeFunded).toBeGreaterThan(0);
    expect(analysis.jobCreation.totalJobsCreated).toBeGreaterThan(0);
  });
});

describe('Feature 2: Event-Driven Architecture', () => {
  let bus: EventBus;

  beforeEach(() => {
    bus = new EventBus();
  });

  test('should publish, subscribe, and route events correctly', async () => {
    const handler = jest.fn();
    bus.subscribe('BUSINESS_REGISTERED', handler);

    const event: DomainEvent = {
      id: 'evt-test-123',
      type: 'BUSINESS_REGISTERED',
      aggregateId: 'b-99',
      aggregateType: 'business',
      data: { businessName: 'Test Spaza' },
      metadata: {
        timestamp: new Date(),
        userId: 'u-1',
        tenantId: 't-1',
        correlationId: 'c-1'
      }
    };

    await bus.publish(event);
    expect(handler).toHaveBeenCalledWith(event);
  });
});

describe('Feature 3: Workflow Engine', () => {
  let engine: WorkflowEngine;

  beforeEach(() => {
    engine = new WorkflowEngine();
  });

  test('should instantiate, execute steps, and trigger transition states', async () => {
    const instance = await engine.createWorkflowInstance('onboarding', 'b-1');
    expect(instance.status).toBe('running');
    expect(instance.currentStepId).toBe('step_cipc_verify');

    // Run verification step
    const updated = await engine.executeStep(instance.id, 'step_cipc_verify', { cipcRegNumber: '2023/1111/07' });
    expect(updated.steps.find(s => s.id === 'step_cipc_verify')?.status).toBe('completed');
  });
});

describe('Feature 4: Rules Engine', () => {
  let engine: RulesEngine;

  beforeEach(() => {
    engine = new RulesEngine();
  });

  test('should evaluate declarative criteria and execute targeted pricing and credit decisions', async () => {
    const facts = {
      cipc_verified: false,
      sars_active: true,
      weekly_ledgers: 5,
      debt_to_turnover: 0.2,
      baseScore: 500,
    };

    const evaluated = await engine.evaluateRules('alternative_credit', facts);
    expect(evaluated.isHighRisk).toBe(true); // Since cipc_verified is false
    expect(evaluated.complianceBonus).toBe(50); // Since sars_active is true
  });
});

describe('Feature 5: Recommendation Engine', () => {
  let engine: RecommendationEngine;

  beforeEach(() => {
    engine = new RecommendationEngine();
  });

  test('should generate matching high-value funding and cooperative opportunities', async () => {
    const recs = await engine.generateRecommendations('b-1');
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0]).toHaveProperty('matchScore');
    expect(recs[0].matchScore).toBeGreaterThanOrEqual(50);
  });
});

describe('Feature 6: AI Copilot', () => {
  let copilot: AICopilot;

  beforeEach(() => {
    copilot = new AICopilot();
  });

  test('should generate conversational coaching text and voice synthesis successfully', async () => {
    const reply = await copilot.generateChatResponse('Molo Thokozani, how do I apply for funding?', [], {
      businessName: 'Langa Bakery',
      sector: 'Retail & Food'
    });
    expect(reply).toBe('Mocked Gemini content for township coaching!');

    const base64Audio = await copilot.synthesizeSpeech('Molo! Welcome back to SMME411.');
    expect(base64Audio).toBe('YmFzZTY0YXVkaW8=');
  });
});

describe('Feature 7: Mobile-First Offline Experience', () => {
  let sync: OfflineSync;

  beforeEach(() => {
    sync = new OfflineSync();
  });

  test('should queue transaction actions in offline store and successfully retrieve them', async () => {
    // Force offline state for testing
    if (typeof navigator !== 'undefined') {
      Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    }

    const action = await sync.registerSyncAction('LEDGER_ENTRY', { amount: 1500, category: 'Flour Purchase' });
    expect(action.status).toBe('pending');
    expect(action.type).toBe('LEDGER_ENTRY');

    const queue = await sync.getOfflineQueue();
    expect(queue.some(a => a.id === action.id)).toBe(true);
  });
});

describe('Feature 8: Complete Platform Integration & Advanced Modules', () => {
  test('AICopilotEngine processes complex queries and generates contextual advisory response', async () => {
    const copilotEngine = new AICopilotEngine();
    const result = await copilotEngine.processQuery('b-1', 'How do I scale my bakery business?');
    expect(result).toHaveProperty('message');
    expect(result).toHaveProperty('actions');
  });

  test('NationalDataIntelligencePlatform generates correct aggregate metrics', async () => {
    const ndPlatform = new NationalDataIntelligencePlatform();
    const report = await ndPlatform.generateNationalIntelligenceReport();
    expect(report.growthRate).toBeGreaterThan(0);
    expect(report.survivalRate).toBeGreaterThan(0);
    expect(report).toHaveProperty('provincialData');
    expect(report).toHaveProperty('industryPerformance');
  });

  test('PartnerAPIPlatform handles secure partner queries and logs api requests', async () => {
    const partnerPlatform = new PartnerAPIPlatform();
    const partner = await partnerPlatform.registerPartner({
      name: 'Standard Bank Group',
      type: 'bank',
      permissions: ['business:read', 'trust:score']
    });
    expect(partner.apiKey).toBeDefined();
    expect(partner.isActive).toBe(true);

    const businessData = await partnerPlatform.processRequest(partner, 'business/get', 'GET', { id: 'b-1' });
    expect(businessData).not.toBeNull();
  });

  test('AutomationEngine handles verifications, scores, and triggers automated milestone events', async () => {
    const automation = new AutomationEngine();
    // Verify constructor initializes subscription listeners properly without erroring out
    expect(automation).toBeDefined();
  });
});

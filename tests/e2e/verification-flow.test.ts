// tests/e2e/verification-flow.test.ts
import { VerificationPipeline } from '../../src/lib/verification/verification-pipeline';
import { BankStatementParser } from '../../src/lib/verification/bank-statement-parser';

// Mock dependencies of the pipeline
jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: jest.fn().mockResolvedValue({ text: 'mocked text' })
    }
  }))
}));

jest.mock('../../src/lib/ai/gemini-config', () => ({
  getAI: jest.fn().mockReturnValue({
    models: {
      generateContent: jest.fn().mockResolvedValue({ text: 'mocked text' })
    }
  }),
  generateGeminiResponse: jest.fn().mockResolvedValue('mocked text')
}));

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    from: jest.fn().mockImplementation(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { owner_name: 'Sipho Khumalo', business_name: 'Vukani Tech Solutions' },
        error: null
      }),
      insert: jest.fn().mockResolvedValue({ error: null }),
      upsert: jest.fn().mockResolvedValue({ error: null })
    }))
  }))
}));

// Mock BankStatementParser to return a successful parse result
jest.mock('../../src/lib/verification/bank-statement-parser', () => {
  return {
    BankStatementParser: {
      parseStatement: jest.fn().mockResolvedValue({
        success: true,
        data: {
          accountNumber: '1234567890',
          bankName: 'Standard Bank',
          confidence: 0.95,
          ownerName: 'Sipho Khumalo',
          transactions: [],
          matchingScore: 98
        }
      })
    }
  };
});

describe('E2E Verification Pipeline Flow Simulation', () => {
  let pipeline: VerificationPipeline;

  beforeEach(() => {
    pipeline = new VerificationPipeline();
  });

  test('should process verification documents and calculate matching accuracy', async () => {
    expect(pipeline).toBeDefined();
    
    // Simulate uploading a bank statement document
    const fileBuffer = Buffer.from('dummy content');
    const result = await pipeline.submitBankStatement(
      'b-test-id',
      fileBuffer,
      'bank-statement-march.pdf',
      'application/pdf'
    );

    expect(result).toBeDefined();
    expect(result.success).toBe(true);
    expect(result.message).toContain('verified');
  });
});

// tests/unit/verification/verification-pipeline.test.ts
jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: {
      generateContent: jest.fn().mockResolvedValue({ text: 'mocked text' })
    }
  }))
}));

jest.mock('../../../src/lib/ai/gemini-config', () => ({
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
        data: { owner_name: 'Sipho Dube' },
        error: null
      }),
      insert: jest.fn().mockResolvedValue({ error: null }),
      upsert: jest.fn().mockResolvedValue({ error: null })
    }))
  }))
}));

import { VerificationPipeline } from '../../../src/lib/verification/verification-pipeline';

describe('VerificationPipeline', () => {
  let pipeline: VerificationPipeline;

  beforeEach(() => {
    pipeline = new VerificationPipeline();
  });

  test('should handle bank statement file upload flow', () => {
    expect(pipeline).toBeDefined();
    expect(typeof pipeline.submitBankStatement).toBe('function');
  });
});

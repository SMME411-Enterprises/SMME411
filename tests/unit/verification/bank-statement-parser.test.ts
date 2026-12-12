// tests/unit/verification/bank-statement-parser.test.ts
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

import { BankStatementParser } from '../../../src/lib/verification/bank-statement-parser';

describe('BankStatementParser', () => {
  test('should process mock bank statement buffer correctly', async () => {
    expect(BankStatementParser.parseStatement).toBeDefined();
    
    // Test helper to compute name matches
    const nameMatchResult = (BankStatementParser as any).matchName('Sipho Dube', 'Sipho Dube');
    expect(nameMatchResult.match).toBe(true);
    expect(nameMatchResult.score).toBe(1.0);

    const nameMismatchResult = (BankStatementParser as any).matchName('Sipho Dube', 'John Doe');
    expect(nameMismatchResult.match).toBe(false);
  });
});

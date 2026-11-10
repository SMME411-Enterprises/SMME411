// tests/unit/ai/intent-classifier.test.ts
import { classifyIntent } from '../../../src/lib/ai/intent-classifier';

describe('classifyIntent', () => {
  test('classifies CIPC/SARS/compliance questions', () => {
    expect(classifyIntent('How do I register my business with CIPC?')).toBe('compliance');
    expect(classifyIntent('Do I need to be VAT registered for SARS?')).toBe('compliance');
  });

  test('classifies funding/grant/Trust Score questions', () => {
    expect(classifyIntent('How can I apply for a SEFA grant?')).toBe('funding');
    expect(classifyIntent('What do I need to improve my trust score for a loan?')).toBe('funding');
  });

  test('classifies sales/stock/customer questions', () => {
    expect(classifyIntent('How do I get more customers to buy my stock?')).toBe('sales');
    expect(classifyIntent('My sales are down, how do I improve pricing?')).toBe('sales');
  });

  test('classifies everything else as general', () => {
    expect(classifyIntent('Molo, how are you today?')).toBe('general');
    expect(classifyIntent(undefined)).toBe('general');
    expect(classifyIntent(null)).toBe('general');
    expect(classifyIntent('')).toBe('general');
  });

  test('first matching rule wins when a message spans topics', () => {
    expect(classifyIntent('I need to register with CIPC before I can apply for a loan')).toBe('compliance');
  });
});

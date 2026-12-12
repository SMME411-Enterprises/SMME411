// tests/unit/trust/trust-levels.test.ts
import { TrustScoreEngine } from '../../../src/lib/trust/TrustScoreEngine';

describe('Trust Score Level Determinations', () => {
  let engine: TrustScoreEngine;

  beforeEach(() => {
    engine = new TrustScoreEngine();
  });

  test('should return correct levels based on overall scores', () => {
    // We can access private methods using indexing if TypeScript permits, 
    // or test overall calculations for level boundaries
    const getLevel = (engine as any).getLevel;
    expect(getLevel(980)).toBe('DIAMOND');
    expect(getLevel(880)).toBe('PLATINUM');
    expect(getLevel(780)).toBe('GOLD');
    expect(getLevel(650)).toBe('SILVER');
    expect(getLevel(400)).toBe('BRONZE');
  });
});

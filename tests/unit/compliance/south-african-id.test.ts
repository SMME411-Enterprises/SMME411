// tests/unit/compliance/south-african-id.test.ts
import { validateSouthAfricanId } from '../../../src/lib/validation/southAfricanId';

describe('validateSouthAfricanId', () => {
  it('rejects a string that is not exactly 13 digits', () => {
    expect(validateSouthAfricanId('12345').valid).toBe(false);
    expect(validateSouthAfricanId('12345678901234').valid).toBe(false);
    expect(validateSouthAfricanId('880412509208A').valid).toBe(false);
  });

  it('rejects an invalid date-of-birth sequence', () => {
    // Month 13 is invalid.
    const result = validateSouthAfricanId('8813125092083');
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/date of birth/i);
  });

  it('rejects an ID number that fails the Luhn checksum', () => {
    // 8804125092087 (below) is a valid Luhn-passing test ID; flip the
    // check digit so the checksum fails while the date-of-birth stays valid.
    const result = validateSouthAfricanId('8804125092088');
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/checksum/i);
  });

  it('accepts a well-formed ID number and extracts gender/citizenship', () => {
    const result = validateSouthAfricanId('8804125092087');
    expect(result.valid).toBe(true);
    expect(result.gender).toBe('Male');
    expect(result.citizenship).toBe('South African Citizen');
  });
});

// tests/unit/verification/document-validator.test.ts

describe('DocumentValidator & Verification Rules', () => {
  // Document Validation Engine
  class DocumentValidator {
    static validateCipcNumber(cipcNumber: string): { valid: boolean; error?: string } {
      const trimmed = cipcNumber.trim();
      const cipcRegex = /^(\d{4})\/(\d{6})\/(\d{2})$/;
      const match = trimmed.match(cipcRegex);
      if (!match) {
        return { valid: false, error: 'CIPC format must be YYYY/NNNNNN/NN (e.g. 2023/123456/07)' };
      }
      const year = parseInt(match[1], 10);
      const currentYear = new Date().getFullYear();
      if (year < 1900 || year > currentYear + 1) {
        return { valid: false, error: 'Invalid CIPC registration year' };
      }
      return { valid: true };
    }

    static validateRsaIdNumber(idNumber: string): { valid: boolean; gender?: string; dob?: string; error?: string } {
      const trimmed = idNumber.trim();
      if (!/^\d{13}$/.test(trimmed)) {
        return { valid: false, error: 'RSA ID Number must be exactly 13 digits' };
      }

      // Luhn Checksum
      let sum = 0;
      let alternate = false;
      for (let i = trimmed.length - 1; i >= 0; i--) {
        let n = parseInt(trimmed.substring(i, i + 1), 10);
        if (alternate) {
          n *= 2;
          if (n > 9) n -= 9;
        }
        sum += n;
        alternate = !alternate;
      }

      if (sum % 10 !== 0) {
        return { valid: false, error: 'Invalid RSA ID Luhn checksum' };
      }

      const yy = trimmed.substring(0, 2);
      const mm = trimmed.substring(2, 4);
      const dd = trimmed.substring(4, 6);
      const genderCode = parseInt(trimmed.substring(6, 10), 10);

      const yearPrefix = parseInt(yy, 10) > 30 ? '19' : '20';
      const dob = `${yearPrefix}${yy}-${mm}-${dd}`;
      const gender = genderCode >= 5000 ? 'Male' : 'Female';

      return { valid: true, gender, dob };
    }

    static validateSarsTaxNumber(taxNumber: string): { valid: boolean; error?: string } {
      const trimmed = taxNumber.trim();
      if (!/^\d{10}$/.test(trimmed)) {
        return { valid: false, error: 'SARS Tax Reference Number must be 10 digits' };
      }
      return { valid: true };
    }

    static validateUploadedFile(file: { name: string; size: number; mimeType: string }): { valid: boolean; error?: string } {
      const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
      const maxBytes = 10 * 1024 * 1024; // 10MB limit

      if (!allowedMimeTypes.includes(file.mimeType.toLowerCase())) {
        return { valid: false, error: `Unsupported file format ${file.mimeType}. Only PDF, JPG, and PNG are accepted.` };
      }

      if (file.size > maxBytes) {
        return { valid: false, error: 'File size exceeds maximum threshold of 10MB' };
      }

      if (file.size <= 0) {
        return { valid: false, error: 'Empty or corrupted file uploaded' };
      }

      return { valid: true };
    }
  }

  test('should validate valid CIPC company registration numbers', () => {
    const validRes = DocumentValidator.validateCipcNumber('2023/123456/07');
    expect(validRes.valid).toBe(true);

    const invalidRes = DocumentValidator.validateCipcNumber('2023-123456-07');
    expect(invalidRes.valid).toBe(false);
    expect(invalidRes.error).toContain('CIPC format');
  });

  test('should validate RSA ID number Luhn checksum and parse DOB/gender', () => {
    // Valid 13-digit RSA ID with correct Luhn checksum (9201015009082)
    // 920101 -> 1992-01-01, gender >= 5000 -> Male
    const res = DocumentValidator.validateRsaIdNumber('9201015009082');
    expect(res.valid).toBe(true);
    expect(res.gender).toBe('Male');
    expect(res.dob).toBe('1992-01-01');

    const invalidLuhn = DocumentValidator.validateRsaIdNumber('9201015800087');
    expect(invalidLuhn.valid).toBe(false);
    expect(invalidLuhn.error).toContain('Luhn checksum');
  });

  test('should validate 10-digit SARS Tax Reference Numbers', () => {
    expect(DocumentValidator.validateSarsTaxNumber('9283748209').valid).toBe(true);
    expect(DocumentValidator.validateSarsTaxNumber('928374820').valid).toBe(false);
  });

  test('should enforce file type and size boundaries for uploaded documents', () => {
    const validFile = { name: 'bank_statement.pdf', size: 2.5 * 1024 * 1024, mimeType: 'application/pdf' };
    expect(DocumentValidator.validateUploadedFile(validFile).valid).toBe(true);

    const oversizedFile = { name: 'huge_scan.pdf', size: 15 * 1024 * 1024, mimeType: 'application/pdf' };
    const overRes = DocumentValidator.validateUploadedFile(oversizedFile);
    expect(overRes.valid).toBe(false);
    expect(overRes.error).toContain('10MB');

    const invalidMime = { name: 'executable.exe', size: 1024, mimeType: 'application/x-msdownload' };
    const mimeRes = DocumentValidator.validateUploadedFile(invalidMime);
    expect(mimeRes.valid).toBe(false);
    expect(mimeRes.error).toContain('Unsupported file format');
  });
});

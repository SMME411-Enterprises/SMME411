// src/lib/validation/field-agent-validation.ts
/**
 * Real-time Validation Engine for SMME Field Agent Onboarding Forms
 * Validates South African mobile numbers, owner names, business trade names, and sector selections.
 */

export interface RegistrationValidationErrors {
  ownerName?: string;
  businessName?: string;
  phone?: string;
  selectedSector?: string;
  registrationNumber?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: RegistrationValidationErrors;
}

/**
 * Validates South African phone numbers:
 * - 10-digit local format: starting with 06, 07, 08 (e.g. 082 123 4567)
 * - International format: +27 6x, +27 7x, +27 8x followed by 7 digits
 */
export function validateSouthAfricanPhone(phone: string): { isValid: boolean; formatted: string; message?: string } {
  if (!phone || !phone.trim()) {
    return { isValid: false, formatted: phone, message: 'Phone number is required' };
  }

  // Strip spaces, dashes, parentheses
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  // Check 10-digit SA local format (e.g., 0821234567, 0712345678, 0601234567)
  const saLocalRegex = /^0[678]\d{8}$/;

  // Check international format (+27821234567)
  const saIntlRegex = /^\+27[678]\d{8}$/;

  if (saLocalRegex.test(cleaned)) {
    // Format nicely as 082 123 4567
    const formatted = `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
    return { isValid: true, formatted };
  }

  if (saIntlRegex.test(cleaned)) {
    const formatted = `+27 ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`;
    return { isValid: true, formatted };
  }

  return {
    isValid: false,
    formatted: phone,
    message: 'Enter a valid SA mobile number (e.g. 082 123 4567 or +27821234567)',
  };
}

/**
 * Validates Owner Full Name (min 2 chars, letters, spaces, hyphens)
 */
export function validateOwnerName(name: string): { isValid: boolean; message?: string } {
  if (!name || !name.trim()) {
    return { isValid: false, message: 'Owner full name is required' };
  }
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { isValid: false, message: 'Owner name must be at least 2 characters' };
  }
  if (!/^[a-zA-Z\s\-\'\’\.]+$/.test(trimmed)) {
    return { isValid: false, message: 'Owner name should contain only valid letters and spaces' };
  }
  return { isValid: true };
}

/**
 * Validates Business Trade Name
 */
export function validateBusinessName(name: string): { isValid: boolean; message?: string } {
  if (!name || !name.trim()) {
    return { isValid: false, message: 'Business trade name is required' };
  }
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { isValid: false, message: 'Business name must be at least 2 characters' };
  }
  return { isValid: true };
}

/**
 * Comprehensive registration form validator
 */
export function validateRegistrationForm(form: {
  ownerName: string;
  businessName: string;
  phone: string;
  selectedSector?: string;
  registrationNumber?: string;
}): ValidationResult {
  const errors: RegistrationValidationErrors = {};

  const ownerVal = validateOwnerName(form.ownerName);
  if (!ownerVal.isValid) {
    errors.ownerName = ownerVal.message;
  }

  const bizVal = validateBusinessName(form.businessName);
  if (!bizVal.isValid) {
    errors.businessName = bizVal.message;
  }

  const phoneVal = validateSouthAfricanPhone(form.phone);
  if (!phoneVal.isValid) {
    errors.phone = phoneVal.message;
  }

  if (form.registrationNumber && form.registrationNumber.trim()) {
    const trimmedReg = form.registrationNumber.trim();
    // CIPC format e.g. 2021/123456/07 or K2021123456
    const cipcRegex = /^([Kk]?\d{4}\/?\d{6}\/?\d{2}|\d{10})$/;
    if (!cipcRegex.test(trimmedReg)) {
      errors.registrationNumber = 'Invalid CIPC Enterprise Number format (e.g. 2021/123456/07)';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

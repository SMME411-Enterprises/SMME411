// src/lib/validation/southAfricanId.ts
//
// Real South African ID number validation (13 digits, YYMMDD date-of-birth
// prefix, Luhn checksum). This is the ONE implementation -- backend/routes/
// trust/verification.js's validateSouthAfricanID used to be a hand-ported
// duplicate of this exact logic (a fix to one Luhn/date edge case would not
// have automatically reached the other); it now imports and calls this
// module directly, the same way it already imports other pure src/lib/
// logic (e.g. src/lib/score/trustScale.js) with no Node/browser-specific
// dependencies to get in the way.
export interface SouthAfricanIdValidation {
  valid: boolean;
  error?: string;
  gender?: 'Female' | 'Male';
  citizenship?: 'South African Citizen' | 'Permanent Resident';
  dob?: string;
}

export function validateSouthAfricanId(idNumber: string): SouthAfricanIdValidation {
  if (!idNumber || idNumber.length !== 13 || !/^\d{13}$/.test(idNumber)) {
    return { valid: false, error: 'South African ID must be exactly 13 digits' };
  }

  const yy = parseInt(idNumber.substring(0, 2), 10);
  const mm = parseInt(idNumber.substring(2, 4), 10);
  const dd = parseInt(idNumber.substring(4, 6), 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) {
    return { valid: false, error: 'Invalid date of birth sequence in ID number' };
  }

  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let digit = parseInt(idNumber.charAt(i), 10);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  if (sum % 10 !== 0) {
    return { valid: false, error: 'ID checksum verification failed (Luhn Checksum Error)' };
  }

  const genderCode = parseInt(idNumber.substring(6, 10), 10);
  const citizenshipCode = parseInt(idNumber.charAt(10), 10);

  return {
    valid: true,
    gender: genderCode < 5000 ? 'Female' : 'Male',
    citizenship: citizenshipCode === 0 ? 'South African Citizen' : 'Permanent Resident',
    dob: `${dd.toString().padStart(2, '0')}/${mm.toString().padStart(2, '0')}/${yy < 30 ? '20' + yy : '19' + yy}`
  };
}

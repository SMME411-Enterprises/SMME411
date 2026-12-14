// src/lib/validation/cipcNumber.ts
//
// CIPC enterprise registration number format: YYYY/NNNNNN/NN for companies,
// K + the same pattern for close corporations, or a bare 10-digit
// enterprise number. This exact pattern used to be duplicated verbatim
// (two separate regex literals with no shared source) between backend/
// routes/trust/verification.js's POST /verify/cipc and
// src/components/verification/VerifyPage.tsx's client-side pre-check --
// a future format fix to one would not have automatically reached the
// other. Backend re-validates server-side regardless; this shared pattern
// is what both now import.
export const CIPC_NUMBER_PATTERN = /^(K?\d{4}\/\d{6}\/\d{2})|(\d{10})$/i;

export function isValidCipcNumberFormat(value: string): boolean {
  return CIPC_NUMBER_PATTERN.test(value);
}

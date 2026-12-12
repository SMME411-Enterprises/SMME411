// src/lib/qr/parseScannedPayload.ts
//
// Shared parser for whatever a certificate/business QR scanner decodes, or
// a user types/pastes manually, across QRScanner.tsx, QrScannerModal.tsx,
// BulkCertificateScannerModal.tsx and the certificate detail page's own
// embedded scanner.
//
// Certificate QR codes (StorefrontQrPosterGenerator.ts,
// VerificationQrGenerator.ts, the certificate page's own printed/downloaded
// QR) encode `/verify/certificate/{certificateNumber}`. Business QR Cards
// (BusinessQRCardGenerator.ts, qrUtility.ts) encode a different shape,
// `/business/{businessId}` -- a business profile, not a certificate. The
// scanner components used to only strip `/verify/` and `/certificate/`
// prefixes, so a Business QR Card's full URL was passed on as a
// "certificate id" and was guaranteed to fail any certificate lookup, with
// no indication of why. This recognizes both shapes (plus a bare typed
// certificate number) and says which kind of record -- and which route --
// the scanned value points at.
export type ScannedPayloadKind = 'certificate' | 'business';

export interface ParsedScannedPayload {
  kind: ScannedPayloadKind;
  id: string;
}

export function parseScannedPayload(rawPayload: string): ParsedScannedPayload {
  const trimmed = rawPayload.trim();

  const businessMatch = trimmed.match(/\/business\/([^/?#]+)/);
  if (businessMatch) {
    return { kind: 'business', id: decodeURIComponent(businessMatch[1]) };
  }

  if (trimmed.includes('/verify/certificate/')) {
    return { kind: 'certificate', id: trimmed.split('/verify/certificate/')[1].split(/[?#/]/)[0] };
  }
  if (trimmed.includes('/certificate/')) {
    return { kind: 'certificate', id: trimmed.split('/certificate/')[1].split(/[?#/]/)[0] };
  }
  if (trimmed.includes('/verify/')) {
    return { kind: 'certificate', id: trimmed.split('/verify/')[1].split(/[?#/]/)[0] };
  }

  // No recognized URL shape -- a bare certificate number/ID, typed, pasted,
  // or already stripped down by an earlier scanner-specific pre-pass.
  return { kind: 'certificate', id: trimmed };
}

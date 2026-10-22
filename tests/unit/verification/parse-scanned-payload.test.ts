import { parseScannedPayload } from '../../../src/lib/qr/parseScannedPayload';

describe('parseScannedPayload', () => {
  test('extracts a certificate id from a /verify/certificate/{id} URL', () => {
    expect(parseScannedPayload('https://smme411.biz/verify/certificate/CERT-2026-0819')).toEqual({
      kind: 'certificate',
      id: 'CERT-2026-0819'
    });
  });

  test('extracts a certificate id from a bare /certificate/{id} URL', () => {
    expect(parseScannedPayload('https://smme411.biz/certificate/CERT-2026-0819?ref=poster')).toEqual({
      kind: 'certificate',
      id: 'CERT-2026-0819'
    });
  });

  test('extracts a certificate id from a /verify/{id} URL', () => {
    expect(parseScannedPayload('https://smme411.biz/verify/CERT-2026-0819')).toEqual({
      kind: 'certificate',
      id: 'CERT-2026-0819'
    });
  });

  test('recognizes a /business/{id} Business QR Card URL as a different scan target', () => {
    expect(parseScannedPayload('https://smme411.biz/business/biz-abc123')).toEqual({
      kind: 'business',
      id: 'biz-abc123'
    });
  });

  test('treats a bare typed certificate number with no URL shape as a certificate id', () => {
    expect(parseScannedPayload('CERT-2026-0819')).toEqual({
      kind: 'certificate',
      id: 'CERT-2026-0819'
    });
  });

  test('trims surrounding whitespace', () => {
    expect(parseScannedPayload('  CERT-2026-0819  ')).toEqual({
      kind: 'certificate',
      id: 'CERT-2026-0819'
    });
  });
});

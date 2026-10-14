// src/lib/security/OfflineQRVerifier.ts
//
// This used to "verify" ANY QR/NFC payload: certificateId/businessName/
// trustScore/tier all had plausible-looking hardcoded fallbacks
// ('CERT-ZA-2026-UNKNOWN', 'Verified SMME', '2024/000000/07', a trust
// score of 785) for whatever the payload didn't supply, ROOT_PUBLIC_KEY
// was just a string literal (not a real key), and the "tamper check" was
// `signature.length >= 8` -- any 8+ character string passed.
// generateOfflineQRPayload() fabricated a fake "sig": a
// Date.now()+Math.random() string, never a real signature.
//
// Real offline verification: a QR/NFC payload now carries the SAME
// RSA-SHA256 signature CertificateEngine.issueCertificate() already
// produces (src/lib/certificates/CertificateEngine.ts), over the SAME
// canonical payload (buildCertificateSigningPayload). Verifying it here
// uses the certificate signing key's PUBLIC half -- not a secret, safe to
// ship in the browser bundle, same as any TLS certificate -- via the Web
// Crypto API, so a field agent can confirm a certificate's authenticity
// and expiry with zero network access.
//
// Only the fields that are actually part of the signed payload (id,
// businessId, level, issueDate, expiryDate, verificationHash) are ever
// reported as verified -- nothing is fabricated for a field the payload
// didn't supply. A certificate's live revocation status can only be
// confirmed online (backend/routes/public.js's GET /api/public/verify/
// :hash), which this result's `note` field says explicitly -- offline
// verification is a weaker, narrower guarantee by nature, not a full
// substitute.

import { buildCertificateSigningPayload, Certificate } from '../certificates/CertificateEngine';
import { getSafeEnv } from '../env/safeEnv';

export interface OfflineVerificationResult {
  isValid: boolean;
  certificateId?: string;
  businessId?: string;
  level?: string;
  issuedAt?: string;
  expiresAt?: string;
  isExpired: boolean;
  signatureAlgorithm?: string;
  signingKeyVersion?: string;
  tamperCheckPassed: boolean;
  verifiedOffline: true;
  note: string;
  error?: string;
}

interface OfflineCertificatePayload {
  id: string;
  businessId: string;
  level: string;
  issueDate: string;
  expiryDate: string;
  verificationHash: string;
  signature: string;
  signatureAlgorithm: string;
  signingKeyVersion: string;
}

const OFFLINE_NOTE =
  "Offline verification confirms this certificate's signature and expiry only -- it cannot detect a certificate that has since been revoked. Verify online for current status.";

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const base64 = pem
    .replace(/-----BEGIN [^-]+-----/, '')
    .replace(/-----END [^-]+-----/, '')
    .replace(/\s+/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

// The public key is the CURRENT signing key's public half only -- a
// certificate signed with a previous (rotated-out) key will not verify
// offline, the same single-key limitation backend/lib/certificate-
// signing.js documents for online verification. Loaded once per page load
// and cached; never a secret, so no fail-closed handling is needed here --
// a missing key just means this device can't verify offline yet.
let publicKeyPromise: Promise<CryptoKey | null> | null = null;
function getPublicKey(): Promise<CryptoKey | null> {
  if (!publicKeyPromise) {
    publicKeyPromise = (async () => {
      const b64 = getSafeEnv('VITE_CERT_SIGNING_PUBLIC_KEY') || getSafeEnv('CERT_SIGNING_PUBLIC_KEY');
      if (!b64) {
        console.warn(
          '[OfflineQRVerifier] VITE_CERT_SIGNING_PUBLIC_KEY is not configured on this device -- offline verification cannot cryptographically confirm any certificate.'
        );
        return null;
      }
      try {
        const pem = atob(b64);
        return await crypto.subtle.importKey(
          'spki',
          pemToArrayBuffer(pem),
          { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
          false,
          ['verify']
        );
      } catch (err) {
        console.warn('[OfflineQRVerifier] Failed to load the certificate signing public key:', err);
        return null;
      }
    })();
  }
  return publicKeyPromise;
}

export class OfflineQRVerifier {
  /**
   * Cryptographically verifies a base64/JSON payload extracted from an
   * SMME411 QR code or NFC tag against the real RSA-SHA256 signature
   * CertificateEngine.issueCertificate() produced for it -- no network
   * access required.
   */
  public static async verifyOfflinePayload(rawPayload: string): Promise<OfflineVerificationResult> {
    try {
      let parsed: any;
      if (rawPayload.startsWith('SMME411://')) {
        parsed = JSON.parse(atob(rawPayload.replace('SMME411://', '')));
      } else if (rawPayload.startsWith('{')) {
        parsed = JSON.parse(rawPayload);
      } else {
        parsed = JSON.parse(atob(rawPayload));
      }

      const { id, businessId, level, issueDate, expiryDate, verificationHash, signature, signatureAlgorithm, signingKeyVersion } =
        parsed as Partial<OfflineCertificatePayload>;

      if (!id || !businessId || !level || !issueDate || !expiryDate || !verificationHash || !signature || !signatureAlgorithm || !signingKeyVersion) {
        return {
          isValid: false,
          isExpired: true,
          tamperCheckPassed: false,
          verifiedOffline: true,
          note: OFFLINE_NOTE,
          error: 'Payload is missing required signed fields'
        };
      }

      const isExpired = new Date(expiryDate).getTime() < Date.now();

      if (signatureAlgorithm !== 'RSA-SHA256') {
        return {
          isValid: false,
          certificateId: id,
          businessId,
          level,
          issuedAt: issueDate,
          expiresAt: expiryDate,
          isExpired,
          signatureAlgorithm,
          signingKeyVersion,
          tamperCheckPassed: false,
          verifiedOffline: true,
          note: OFFLINE_NOTE,
          error: 'Unsupported signature algorithm'
        };
      }

      const publicKey = await getPublicKey();
      if (!publicKey) {
        return {
          isValid: false,
          certificateId: id,
          businessId,
          level,
          issuedAt: issueDate,
          expiresAt: expiryDate,
          isExpired,
          signatureAlgorithm,
          signingKeyVersion,
          tamperCheckPassed: false,
          verifiedOffline: true,
          note: OFFLINE_NOTE,
          error: 'No certificate signing public key is configured on this device'
        };
      }

      const payload = buildCertificateSigningPayload({
        id,
        businessId,
        level: level as Certificate['level'],
        issueDate,
        expiryDate,
        verificationHash
      });

      let tamperCheckPassed = false;
      try {
        tamperCheckPassed = await crypto.subtle.verify(
          { name: 'RSASSA-PKCS1-v1_5' },
          publicKey,
          base64ToArrayBuffer(signature),
          new TextEncoder().encode(payload)
        );
      } catch {
        tamperCheckPassed = false;
      }

      return {
        isValid: tamperCheckPassed && !isExpired,
        certificateId: id,
        businessId,
        level,
        issuedAt: issueDate,
        expiresAt: expiryDate,
        isExpired,
        signatureAlgorithm,
        signingKeyVersion,
        tamperCheckPassed,
        verifiedOffline: true,
        note: OFFLINE_NOTE
      };
    } catch (err: any) {
      return {
        isValid: false,
        isExpired: true,
        tamperCheckPassed: false,
        verifiedOffline: true,
        note: OFFLINE_NOTE,
        error: err?.message || 'Malformed QR/NFC payload'
      };
    }
  }

  /**
   * Encodes an ALREADY-SIGNED certificate (from CertificateEngine.
   * issueCertificate(), which holds the real private key) into a
   * QR/NFC payload. This never signs anything itself -- the frontend has
   * no access to the private key, and never should.
   */
  public static generateOfflineQRPayload(
    cert: Pick<Certificate, 'id' | 'businessId' | 'level' | 'issueDate' | 'expiryDate' | 'verificationHash' | 'signature' | 'signatureAlgorithm' | 'signingKeyVersion'>
  ): string {
    if (!cert.signature || !cert.signatureAlgorithm || !cert.signingKeyVersion) {
      throw new Error('Cannot generate an offline QR payload for a certificate that has not been signed');
    }
    const payload: OfflineCertificatePayload = {
      id: cert.id,
      businessId: cert.businessId,
      level: cert.level,
      issueDate: cert.issueDate,
      expiryDate: cert.expiryDate,
      verificationHash: cert.verificationHash,
      signature: cert.signature,
      signatureAlgorithm: cert.signatureAlgorithm,
      signingKeyVersion: cert.signingKeyVersion
    };
    return `SMME411://${btoa(JSON.stringify(payload))}`;
  }
}

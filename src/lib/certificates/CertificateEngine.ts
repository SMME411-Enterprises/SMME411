// src/lib/certificates/CertificateEngine.ts

import { certificationLevels, CertificationLevel } from './CertificationLevels';
import { supabase } from '../db/supabase';
import { getSafeEnv } from '../env/safeEnv';

export interface Certificate {
  id: string;
  businessId: string;
  level: CertificationLevel;
  issueDate: string; // ISO string for robustness over serializing Date objects
  expiryDate: string;
  verificationHash: string;
  status: 'active' | 'expired' | 'revoked';
  qrCodeUrl: string;
  pdfUrl: string;
  // RSA-SHA256 signature over buildCertificateSigningPayload(this cert),
  // base64-encoded. Absent on certificates issued before signing existed
  // (see 427_certificate_signing.sql) -- verifyCertificate() treats that as
  // "not cryptographically verifiable" rather than invalid, for backward
  // compatibility.
  signature?: string;
  signatureAlgorithm?: string;
  signingKeyVersion?: string;
  // Set when the certifications insert couldn't reach the database (e.g. a
  // dropped connection) and was instead handed to the offline queue for
  // retry -- the object returned to the caller is real and fully signed,
  // but not yet confirmed persisted. Callers should show this as "queued,
  // will sync" rather than treating issuance as complete.
  pendingSync?: boolean;
}

// Deliberately not Node's `crypto` module -- this file is imported by both
// backend routes (with a real injected signer) and frontend code, and
// Node's `crypto` module doesn't bundle into a browser build. Every actual
// cryptographic operation goes through the global Web Crypto API
// (`crypto.subtle`), which is natively available in both Node 19+ and every
// browser -- same reasoning as this file's existing `crypto.randomUUID()`
// usage above.
export interface CertificateSigner {
  sign(payload: string): Promise<{ signature: string; algorithm: string; keyVersion: string }>;
  verify(payload: string, signature: string, algorithm: string, keyVersion: string): Promise<boolean>;
}

// The exact, deterministic string that gets signed -- both issuance and
// verification must build this identically from the same stored fields, or
// a correctly-signed certificate would fail to verify.
export function buildCertificateSigningPayload(
  cert: Pick<Certificate, 'id' | 'businessId' | 'level' | 'issueDate' | 'expiryDate' | 'verificationHash'>
): string {
  return [cert.id, cert.businessId, cert.level, cert.issueDate, cert.expiryDate, cert.verificationHash].join('|');
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(b64, 'base64');
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

const EPHEMERAL_KEY_VERSION = 'ephemeral-dev';

// Lazily generated once per process and shared by every CertificateEngine
// instance that wasn't given a real signer. This is a dev/test convenience
// ONLY -- signatures made with it stop verifying the moment the process
// restarts, and backend/routes/certificates.js refuses to issue certificates
// in production unless a real signer (backend/lib/certificate-signing.js,
// backed by CERT_SIGNING_PRIVATE_KEY/CERT_SIGNING_PUBLIC_KEY) is configured,
// so this fallback is never reached there.
let ephemeralKeyPairPromise: Promise<CryptoKeyPair> | null = null;
function getEphemeralSigningKeyPair(): Promise<CryptoKeyPair> {
  if (!ephemeralKeyPairPromise) {
    console.warn(
      '[CertificateEngine] No certificate signing key configured -- generating an ephemeral in-memory RSA key for this process only (dev/test use). Signatures made with it will not verify after a restart; this must never happen in production.'
    );
    ephemeralKeyPairPromise = crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify']
    ) as Promise<CryptoKeyPair>;
  }
  return ephemeralKeyPairPromise;
}

export interface Badge {
  id: string;
  businessId: string;
  badgeType: CertificationLevel;
  status: 'active' | 'inactive';
  issuedAt: string;
  embedCode: string;
}

export interface VerificationResult {
  valid: boolean;
  message?: string;
  businessName?: string;
  level?: string;
  trustScore?: number;
  issueDate?: string;
  expiryDate?: string;
  badge?: string;
  // Whether this certificate record carries a signature at all (false for
  // ones issued before signing existed) and, if so, whether it verified.
  signaturePresent?: boolean;
  signatureVerified?: boolean;
}

export interface CertificationReadiness {
  level: CertificationLevel;
  name: string;
  price: number;
  available: boolean;
  requirementsMet: { requirement: string; met: boolean }[];
  current: boolean;
}

export class CertificateEngine {

  // Defaults to the frontend (anon/authenticated) Supabase client so every
  // existing caller keeps working unchanged. The backend certificate
  // issuance route (backend/routes/certificates.js) instantiates this with
  // the service-role client instead, so the exact same requirement-checking
  // and issuance logic runs there with elevated write privileges -- there
  // is only one implementation of "what counts as certified," never a
  // duplicated/divergent server-side copy.
  // signer is the real production-grade signing key (backend/lib/
  // certificate-signing.js), injected by the backend routes. Left
  // undefined, this.signCertificate/verifySignature fall back to the
  // ephemeral per-process key above -- fine for frontend reads and local
  // dev/test, never used for a real production issuance (see
  // backend/routes/certificates.js's explicit production guard).
  constructor(private db: any = supabase, private signer?: CertificateSigner) {}

  // Returns null (never throws) when there is no way to sign in this
  // environment -- e.g. a test/browser-like environment without the Web
  // Crypto API's `subtle` (real Node and every real browser have it; this
  // only matters for environments like jsdom that simulate `crypto` without
  // implementing all of it). issueCertificate() then honestly leaves the
  // certificate unsigned rather than crashing, the same "signaturePresent:
  // false" state a pre-signing legacy certificate already has.
  private async signCertificate(payload: string): Promise<{ signature: string; algorithm: string; keyVersion: string } | null> {
    if (this.signer) {
      return this.signer.sign(payload);
    }
    if (typeof crypto === 'undefined' || !crypto.subtle) {
      console.warn('[CertificateEngine] Web Crypto (crypto.subtle) is not available in this environment -- issuing this certificate without a signature.');
      return null;
    }
    const keyPair = await getEphemeralSigningKeyPair();
    const sig = await crypto.subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, keyPair.privateKey, new TextEncoder().encode(payload));
    return { signature: arrayBufferToBase64(sig), algorithm: 'RSA-SHA256', keyVersion: EPHEMERAL_KEY_VERSION };
  }

  private async verifySignature(payload: string, signature: string, algorithm: string, keyVersion: string): Promise<boolean> {
    if (this.signer) {
      return this.signer.verify(payload, signature, algorithm, keyVersion);
    }
    if (keyVersion !== EPHEMERAL_KEY_VERSION || typeof crypto === 'undefined' || !crypto.subtle) {
      // Signed with a real key this engine instance doesn't have (no
      // signer was injected), or this environment can't do Web Crypto at
      // all -- cannot be verified here, not necessarily invalid.
      return false;
    }
    try {
      const keyPair = await getEphemeralSigningKeyPair();
      return await crypto.subtle.verify(
        { name: 'RSASSA-PKCS1-v1_5' },
        keyPair.publicKey,
        base64ToArrayBuffer(signature),
        new TextEncoder().encode(payload)
      );
    } catch {
      return false;
    }
  }

  private async getBusiness(businessId: string): Promise<any> {
    // .eq()/.single() only exist on the filter builder returned by
    // .select()/.update()/.insert()/.delete() -- calling .eq() straight off
    // .from() (as this used to) has no such method on the real
    // @supabase/supabase-js client and throws immediately, silently working
    // only against the schema-less local mock. Same fix applied to every
    // other .from(x).eq(...) call in this file.
    const { data, error } = await this.db
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    if (error || !data) {
      // Fallback or throw
      throw new Error(`Business not found: ${businessId}`);
    }
    return data;
  }

  generateVerificationHash(businessId: string, level: CertificationLevel): string {
    // A cryptographically random token, not Math.random() -- this hash is
    // the public proof string anyone can use to look up and trust a
    // certificate, so it must not be practically guessable/enumerable.
    const token = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').toUpperCase()
      : Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
    return `SMME411-${level.toUpperCase()}-${businessId.substring(2, 6)}-${token.substring(0, 16)}`;
  }

  private generateQRCode(url: string): string {
    // Generate a valid direct QR code image via qrserver API
    return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(url)}&color=0f172a&bgcolor=ffffff`;
  }

  private generateCertificatePDF(business: any, level: CertificationLevel): string {
    // Returns a dummy downloadable or viewable certificate PDF path/UI link
    return `#certificate-pdf-${business.id}-${level}`;
  }

  // The real `certifications`/`badges` tables (supabase/migrations/006_
  // certifications.sql) use snake_case columns (business_id, issue_date,
  // verification_hash, qr_code_url, pdf_url, badge_type, issued_at,
  // embed_code). issueCertificate/verifyCertificate previously inserted and
  // read the camelCase Certificate/Badge shape directly -- PostgREST rejects
  // an insert/update containing any unrecognized column for the whole
  // request, so against a real configured Supabase project this insert has
  // always failed outright (silently, since the result was never checked),
  // while appearing to "succeed" against the schema-less local offline mock.
  // These map at the DB boundary so the rest of the app can keep using the
  // camelCase Certificate/Badge shape.
  private toCertificationRow(cert: Certificate): Record<string, any> {
    return {
      id: cert.id,
      business_id: cert.businessId,
      level: cert.level,
      issue_date: cert.issueDate,
      expiry_date: cert.expiryDate,
      verification_hash: cert.verificationHash,
      status: cert.status,
      qr_code_url: cert.qrCodeUrl,
      pdf_url: cert.pdfUrl,
      signature: cert.signature || null,
      signature_algorithm: cert.signatureAlgorithm || null,
      signing_key_version: cert.signingKeyVersion || null
    };
  }

  private fromCertificationRow(row: any): Certificate {
    return {
      id: row.id,
      businessId: row.business_id || row.businessId,
      level: row.level,
      issueDate: row.issue_date || row.issueDate,
      expiryDate: row.expiry_date || row.expiryDate,
      verificationHash: row.verification_hash || row.verificationHash,
      status: row.status,
      qrCodeUrl: row.qr_code_url || row.qrCodeUrl,
      pdfUrl: row.pdf_url || row.pdfUrl,
      signature: row.signature || undefined,
      signatureAlgorithm: row.signature_algorithm || undefined,
      signingKeyVersion: row.signing_key_version || undefined
    };
  }

  private toBadgeRow(badge: Badge): Record<string, any> {
    return {
      id: badge.id,
      business_id: badge.businessId,
      badge_type: badge.badgeType,
      status: badge.status,
      issued_at: badge.issuedAt,
      embed_code: badge.embedCode
    };
  }

  private async updatePublicProfile(businessId: string, level: CertificationLevel) {
    // Upgrades the business's certification_level field
    await this.db
      .from('businesses')
      .update({ certification_level: level })
      .eq('id', businessId);
  }

  private async sendCertificateNotification(business: any, certificate: Certificate) {
    // Append to notifications in the system info
    const notification = {
      id: `cert-notify-${Date.now()}`,
      businessId: business.id,
      title: 'Certification Outstanding Achievement!',
      description: `Your business has officially been certified as a SMME411 ${certificate.level.toUpperCase()} business. View and download your badge/certificate now!`,
      type: 'success',
      timestamp: new Date().toISOString(),
      read: false
    };
    
    await this.db.from('notifications').insert(notification);
  }

  public async checkRequirement(businessId: string, req: string): Promise<boolean> {
    try {
      const business = await this.getBusiness(businessId);

      // NOTE: certification_requirements was previously consulted here as a
      // client-writable "override" that short-circuited every real check
      // below to true (including "Trust Score > 800"). Any authenticated
      // trader could upsert a row into that table directly and self-certify
      // any requirement, so it must never be trusted as a source of truth --
      // every requirement below is evaluated only against real business data.

      const normalizedReq = req.toLowerCase();
      const scaledScore = business.trustScore || 0;

      // Part 1: Member requirements
      if (normalizedReq.includes('registered account')) {
        return !!business.id;
      }
      if (normalizedReq.includes('business profile completed')) {
        return !!(business.name && business.owner && business.location);
      }
      if (normalizedReq.includes('contact details verified')) {
        return !!(business.location && String(business.location).trim().length > 3);
      }

      // Part 2: Verified requirements
      if (normalizedReq.includes('identity verification')) {
        return !!business.owner;
      }
      if (normalizedReq.includes('business registration verification')) {
        return !!(business.registered || (business.cipcNumber && business.cipcNumber !== 'None'));
      }
      if (normalizedReq.includes('basic compliance checks')) {
        return business.permitStatus === 'approved' || business.registered;
      }

      // Part 3: Trusted requirements
      if (normalizedReq.includes('trust score > 600')) {
        return scaledScore > 600;
      }
      if (normalizedReq.includes('financial records uploaded')) {
        return !!(business.bankAccountOpened || business.registered);
      }
      if (normalizedReq.includes('compliance completed')) {
        return !!(business.registered && business.bankAccountOpened);
      }
      if (normalizedReq.includes('6+ months active')) {
        return Number(business.established || 2021) <= 2025;
      }

      // Part 4: Elite requirements
      if (normalizedReq.includes('trust score > 800')) {
        return scaledScore > 800;
      }
      if (normalizedReq.includes('verified dna complete')) {
        // Requires the same identity + registration + bank verification that
        // feed the DNA trust component to actually be true for this business,
        // rather than a score-based proxy weaker than the sibling
        // "Trust Score > 800" requirement above.
        return !!(
          business.owner &&
          (business.registered || (business.cipcNumber && business.cipcNumber !== 'None')) &&
          business.bankAccountOpened
        );
      }
      if (normalizedReq.includes('growth metrics')) {
        return (business.monthlyRevenue || 0) > 15000;
      }
      if (normalizedReq.includes('customer references')) {
        // No real customer reference/testimonial collection is wired up yet,
        // so this can never honestly be satisfied by fabricating a pass.
        return false;
      }
      if (normalizedReq.includes('12+ months active')) {
        return Number(business.established || 2021) <= 2024;
      }

      return false;
    } catch (e) {
      return false;
    }
  }

  async verifyRequirements(businessId: string, level: CertificationLevel): Promise<boolean> {
    const levelDef = certificationLevels.find(l => l.level === level);
    if (!levelDef) return false;
    
    for (const req of levelDef.requirements) {
      const met = await this.checkRequirement(businessId, req);
      if (!met) return false;
    }
    
    return true;
  }

  async issueCertificate(businessId: string, level: CertificationLevel): Promise<Certificate> {
    const business = await this.getBusiness(businessId);
    const levelDef = certificationLevels.find(l => l.level === level);
    
    if (!levelDef) throw new Error('Invalid certification level');
    
    // Verify requirements are met
    const requirementsMet = await this.verifyRequirements(businessId, level);
    if (!requirementsMet) {
      throw new Error(`Requirements not met for ${levelDef.name} level`);
    }
    
    const verificationHash = this.generateVerificationHash(businessId, level);
    // This used to point at an unrelated Cloud Run hostname this app
    // doesn't control, using a path shape (/verify/:hash) that didn't match
    // this app's real verify endpoint either -- every issued certificate's
    // QR code 404'd or hit an unrelated service instead of verifying.
    // public-site/app/verify/[id]/page.tsx is the real human-facing page
    // (it calls GET /api/public/verify/:hash under the hood).
    const siteBaseUrl = (getSafeEnv('PUBLIC_SITE_URL', 'https://www.smme411.co.za') || 'https://www.smme411.co.za').replace(/\/$/, '');
    const qrCodeUrl = this.generateQRCode(`${siteBaseUrl}/verify/${verificationHash}`);
    const pdfUrl = this.generateCertificatePDF(business, level);
    
    const certificate: Certificate = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `cert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      businessId,
      level,
      issueDate: new Date().toISOString(),
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      verificationHash,
      status: 'active',
      qrCodeUrl,
      pdfUrl
    };

    // Cryptographically sign the certificate's own fields, not just a
    // random lookup token -- verifyCertificate() can now detect a row that
    // was altered after issuance, not just look it up by hash and trust
    // whatever columns come back.
    const signingPayload = buildCertificateSigningPayload(certificate);
    const signResult = await this.signCertificate(signingPayload);
    if (signResult) {
      certificate.signature = signResult.signature;
      certificate.signatureAlgorithm = signResult.algorithm;
      certificate.signingKeyVersion = signResult.keyVersion;
    }

    let insertCertError: any = null;
    try {
      const { error } = await this.db.from('certifications').insert(this.toCertificationRow(certificate));
      insertCertError = error;
    } catch (err: any) {
      insertCertError = err;
    }

    if (insertCertError) {
      // Previously this just threw, silently losing the certificate on a
      // dropped connection -- unlike every other offline-queueable write in
      // this app (sales, orders, stock, field visits via offlineFirstEngine).
      // `window` only exists in the browser/frontend context; the backend
      // issuance route (backend/routes/certificates.js) has no device-local
      // queue to fall back to and must keep throwing so its HTTP caller can
      // retry the request itself.
      if (typeof window !== 'undefined') {
        const { offlineFirstEngine } = await import('../offline-first');
        await offlineFirstEngine.queueAction('certificate', { certificate, businessId }, 'high');
        return { ...certificate, pendingSync: true };
      }
      throw new Error(`Failed to persist certificate: ${insertCertError.message || insertCertError}`);
    }

    await this.finalizeCertificateIssuance(business, businessId, certificate);
    return certificate;
  }

  // The steps that only make sense once the certifications row is actually
  // confirmed persisted -- run either right after a successful insert above,
  // or later by retryPersistCertificate() once a queued retry succeeds.
  private async finalizeCertificateIssuance(business: any, businessId: string, certificate: Certificate) {
    await this.updatePublicProfile(businessId, certificate.level);
    await this.sendCertificateNotification(business, certificate);

    // Business Timeline (BusinessIntelligenceDashboard.tsx's "Ledger
    // Activity History") reads business_events, but nothing in the live
    // app ever wrote to it -- its only prior writer (AutomatedJourneyEngine.ts)
    // has no real caller. Certificate issuance is a genuinely real,
    // already-wired action, so it's recorded directly here rather than via
    // EventTracker (which posts to our own HTTP API and only makes sense
    // called from a browser) -- `this.db` runs this either through the
    // service role (backend issuance route, which bypasses RLS) or the
    // owner-scoped INSERT policy added for this table in
    // 453_business_events_owner_insert.sql.
    const { error: eventError } = await this.db.from('business_events').insert({
      business_id: businessId,
      event_name: 'Certificate Earned',
      event_category: 'certification',
      event_data: { level: certificate.level, certificateId: certificate.id },
      source: typeof window !== 'undefined' ? 'web' : 'system',
      importance_score: 15,
      is_noteworthy: true,
      occurred_at: certificate.issueDate
    });
    if (eventError) {
      console.warn('CertificateEngine: failed to record certificate-earned event:', eventError);
    }

    const badgePayload: Badge = {
      id: `badge-${Date.now()}`,
      businessId,
      badgeType: certificate.level,
      status: 'active',
      issuedAt: new Date().toISOString(),
      embedCode: `<iframe src="https://ais-pre-u6kuxxhcmg4dvpuhqs6af6-768924482935.europe-west2.run.app/badge/${businessId}" title="SMME411 Verified Business" width="220" height="180" style="border:none;"></iframe>`
    };
    await this.db.from('badges').insert(this.toBadgeRow(badgePayload));
  }

  // Called by offline-first.ts's sync queue when a 'certificate' item comes
  // up for retry. Re-attempts the insert for the exact same already-signed
  // certificate (a duplicate-key error here means a prior attempt actually
  // succeeded server-side before the client learned about it -- that's not
  // a real failure, just confirmation the row exists) and then runs the
  // same finalize steps issueCertificate() would have run on first success.
  public async retryPersistCertificate(certificate: Certificate, businessId: string): Promise<void> {
    const { error } = await this.db.from('certifications').insert(this.toCertificationRow(certificate));
    if (error && !/duplicate key|already exists/i.test(error.message || String(error))) {
      throw new Error(`Failed to persist certificate on retry: ${error.message || error}`);
    }
    const business = await this.getBusiness(businessId);
    await this.finalizeCertificateIssuance(business, businessId, certificate);
  }

  async verifyCertificate(verificationHash: string): Promise<VerificationResult> {
    const { data } = await this.db
      .from('certifications')
      .select('*')
      .eq('verification_hash', verificationHash);

    if (!data || data.length === 0) {
      return { valid: false, message: 'Certificate not found' };
    }

    const cert = this.fromCertificationRow(data[0]);

    if (cert.status !== 'active') {
      return { valid: false, message: `Certificate is ${cert.status}` };
    }

    if (new Date(cert.expiryDate) < new Date()) {
      return { valid: false, message: 'Certificate has expired' };
    }

    // A certificate issued before signing existed (see 427_certificate_
    // signing.sql) has no signature at all -- that's a legacy record, not
    // a tampered one, so it stays valid by status/expiry alone with
    // signatureVerified: false. One WITH a signature that fails to verify
    // means the row's own fields were altered after issuance -- that must
    // invalidate it outright, not just report it as "unverified."
    const signaturePresent = !!(cert.signature && cert.signatureAlgorithm && cert.signingKeyVersion);
    let signatureVerified = false;
    if (signaturePresent) {
      const payload = buildCertificateSigningPayload(cert);
      signatureVerified = await this.verifySignature(payload, cert.signature!, cert.signatureAlgorithm!, cert.signingKeyVersion!);
      if (!signatureVerified) {
        return {
          valid: false,
          message: 'Certificate signature is invalid -- this record may have been altered after issuance',
          signaturePresent: true,
          signatureVerified: false
        };
      }
    }

    const business = await this.getBusiness(cert.businessId);
    const levelDef = certificationLevels.find(l => l.level === cert.level);

    return {
      valid: true,
      businessName: business.name || business.business_name,
      level: levelDef?.name,
      trustScore: business.trustScore,
      issueDate: cert.issueDate,
      expiryDate: cert.expiryDate,
      badge: levelDef?.badge,
      signaturePresent,
      signatureVerified
    };
  }

  async getCertificationReadiness(businessId: string): Promise<CertificationReadiness[]> {
    const business = await this.getBusiness(businessId);
    const readiness: CertificationReadiness[] = [];
    
    for (const level of certificationLevels) {
      const requirementsMet = [];
      let allMet = true;
      
      for (const req of level.requirements) {
        const met = await this.checkRequirement(businessId, req);
        requirementsMet.push({ requirement: req, met });
        if (!met) allMet = false;
      }
      
      readiness.push({
        level: level.level,
        name: level.name,
        price: level.price,
        available: allMet,
        requirementsMet,
        current: business.certification_level === level.level
      });
    }
    
    return readiness;
  }
}

export const certificateEngine = new CertificateEngine();

// src/lib/certificates/verifyScannedCertificate.ts
//
// Real lookup for a scanned/typed certificate QR payload, shared by field
// scanner components that need to confirm a certificate actually exists
// before treating it as verified. Queries the same `certificates` then
// `certifications` tables, by id/certificate_number/verification_hash, that
// src/components/verification/CertificateVerificationPage.tsx already queries directly from
// the client (both tables carry a public SELECT RLS policy -- see
// supabase/migrations/438_fix_trust_certificate_rls_gaps.sql). Returns
// found: false rather than throwing or fabricating a record when nothing
// matches or the lookup fails -- callers must show an honest "not found"
// state instead of marking an unmatched scan "verified".
//
// `found` alone used to be treated by callers as "verified" -- a row that
// exists but is revoked or past its expiry_date was reported identically
// to a genuinely current one, with no signal that it had lapsed. This now
// also derives `valid`/`invalidReason` honestly from the row's own
// status/expiry_date, the same check CertificateEngine.verifyCertificate()
// already does correctly for the main certificate detail page. `found`
// itself is unchanged (still true whenever a row matches) so an existing
// caller that only reads `found` keeps working exactly as before; a
// caller that also wants to distinguish "found but lapsed" from "found and
// current" can now read `valid`/`invalidReason`.
import { supabase } from '../db/supabase';
import { parseScannedPayload } from '../qr/parseScannedPayload';

export interface ScannedCertificateLookupResult {
  found: boolean;
  certificateNumber: string;
  businessId?: string;
  businessName?: string;
  level?: string;
  status?: string;
  issueDate?: string;
  expiryDate?: string;
  verificationHash?: string;
  // Only meaningful when found is true: whether the matched record is
  // currently active AND not past its expiry_date. Absent (not just
  // false) would be ambiguous with "not checked", so this is always a
  // real boolean whenever found is true.
  valid?: boolean;
  // Set alongside valid: false, naming which check failed.
  invalidReason?: 'revoked' | 'expired' | 'inactive';
}

// Certificates issued via src/lib/certificates/CertificateEngine.ts into
// `certifications` use lowercase 'active'/'expired'/'revoked'
// (CertificateEngine.verifyCertificate() checks `cert.status !== 'active'`
// literally); certificates issued via
// src/lib/trust/TrustScoreEngine.ts.generateCertificate() into
// `certificates` use uppercase 'ACTIVE'. Comparing case-insensitively
// handles both real sources rather than assuming one convention.
function deriveValidity(status: unknown, expiryDate: unknown): { valid: boolean; invalidReason?: 'revoked' | 'expired' | 'inactive' } {
  const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : '';

  if (normalizedStatus === 'revoked') {
    return { valid: false, invalidReason: 'revoked' };
  }
  if (normalizedStatus && normalizedStatus !== 'active') {
    return { valid: false, invalidReason: 'inactive' };
  }
  if (expiryDate) {
    const expiry = new Date(expiryDate as string);
    if (!Number.isNaN(expiry.getTime()) && expiry < new Date()) {
      return { valid: false, invalidReason: 'expired' };
    }
  }
  return { valid: true };
}

export async function verifyScannedCertificate(rawPayload: string): Promise<ScannedCertificateLookupResult> {
  const { id } = parseScannedPayload(rawPayload);
  if (!id) {
    return { found: false, certificateNumber: rawPayload.trim() };
  }

  try {
    // `id` comes from a scanned QR code's raw payload -- anyone can print
    // a QR code with arbitrary text, and supabase-js's .or() takes this
    // filter string as-is, with no parameterization of its own. A
    // comma/dot/paren in a crafted payload could widen or rewrite the
    // filter instead of just matching one row. Real ids/certificate
    // numbers/verification hashes are always simple alphanumeric tokens,
    // so stripping anything outside that shape removes the injection
    // surface without rejecting any legitimate value.
    const safeId = id.replace(/[^A-Za-z0-9_-]/g, '');
    const { data } = await supabase
      .from('certificates')
      .select('*, businesses(name, business_name)')
      .or(`id.eq.${safeId},certificate_number.eq.${safeId},verification_hash.eq.${safeId}`)
      .maybeSingle();

    if (data) {
      const biz = (data as any).businesses;
      const { valid, invalidReason } = deriveValidity(data.status, data.expiry_date);
      return {
        found: true,
        certificateNumber: data.certificate_number || id,
        businessId: data.business_id,
        // RLS only grants a business owner SELECT on their own `businesses`
        // row, so this join resolves to null for any certificate the
        // current viewer doesn't own -- an honest "Registered SMME"
        // fallback, not a guess.
        businessName: biz?.business_name || biz?.name || 'Registered SMME',
        level: data.level,
        status: data.status,
        issueDate: data.issue_date,
        expiryDate: data.expiry_date,
        verificationHash: data.verification_hash,
        valid,
        invalidReason
      };
    }

    const { data: altData } = await supabase
      .from('certifications')
      .select('*, businesses(name, business_name)')
      .or(`id.eq.${safeId},verification_hash.eq.${safeId}`)
      .maybeSingle();

    if (altData) {
      const biz = (altData as any).businesses;
      const { valid, invalidReason } = deriveValidity((altData as any).status, (altData as any).expiry_date);
      return {
        found: true,
        certificateNumber: (altData as any).verification_hash || id,
        businessId: (altData as any).business_id,
        businessName: biz?.business_name || biz?.name || 'Registered SMME',
        level: (altData as any).level,
        status: (altData as any).status,
        issueDate: (altData as any).issue_date,
        expiryDate: (altData as any).expiry_date,
        verificationHash: (altData as any).verification_hash,
        valid,
        invalidReason
      };
    }

    return { found: false, certificateNumber: id };
  } catch (err) {
    console.warn('verifyScannedCertificate lookup failed:', err);
    return { found: false, certificateNumber: id };
  }
}

// src/lib/certificates/verifyScannedCertificate.ts
//
// Real lookup for a scanned/typed certificate QR payload, shared by field
// scanner components that need to confirm a certificate actually exists
// before treating it as verified. Queries the same `certificates` then
// `certifications` tables, by id/certificate_number/verification_hash, that
// src/app/verify/certificate/[id]/page.tsx already queries directly from
// the client (both tables carry a public SELECT RLS policy -- see
// supabase/migrations/438_fix_trust_certificate_rls_gaps.sql). Returns
// found: false rather than throwing or fabricating a record when nothing
// matches or the lookup fails -- callers must show an honest "not found"
// state instead of marking an unmatched scan "verified".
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
}

export async function verifyScannedCertificate(rawPayload: string): Promise<ScannedCertificateLookupResult> {
  const { id } = parseScannedPayload(rawPayload);
  if (!id) {
    return { found: false, certificateNumber: rawPayload.trim() };
  }

  try {
    const { data } = await supabase
      .from('certificates')
      .select('*, businesses(name, business_name)')
      .or(`id.eq.${id},certificate_number.eq.${id},verification_hash.eq.${id}`)
      .maybeSingle();

    if (data) {
      const biz = (data as any).businesses;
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
        verificationHash: data.verification_hash
      };
    }

    const { data: altData } = await supabase
      .from('certifications')
      .select('*, businesses(name, business_name)')
      .or(`id.eq.${id},verification_hash.eq.${id}`)
      .maybeSingle();

    if (altData) {
      const biz = (altData as any).businesses;
      return {
        found: true,
        certificateNumber: (altData as any).verification_hash || id,
        businessId: (altData as any).business_id,
        businessName: biz?.business_name || biz?.name || 'Registered SMME',
        level: (altData as any).level,
        status: (altData as any).status,
        issueDate: (altData as any).issue_date,
        expiryDate: (altData as any).expiry_date,
        verificationHash: (altData as any).verification_hash
      };
    }

    return { found: false, certificateNumber: id };
  } catch (err) {
    console.warn('verifyScannedCertificate lookup failed:', err);
    return { found: false, certificateNumber: id };
  }
}

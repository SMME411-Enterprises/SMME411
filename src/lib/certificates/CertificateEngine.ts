// src/lib/certificates/CertificateEngine.ts

import { certificationLevels, CertificationLevel } from './CertificationLevels';
import { supabase } from '../db/supabase';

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
  constructor(private db: any = supabase) {}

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
      pdf_url: cert.pdfUrl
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
      pdfUrl: row.pdf_url || row.pdfUrl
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
      const scaledScore = (business.trustScore || 0) * 10;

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
    const qrCodeUrl = this.generateQRCode(`https://ais-pre-u6kuxxhcmg4dvpuhqs6af6-768924482935.europe-west2.run.app/verify/${verificationHash}`);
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
    
    const { error: insertCertError } = await this.db.from('certifications').insert(this.toCertificationRow(certificate));
    if (insertCertError) {
      throw new Error(`Failed to persist certificate: ${insertCertError.message}`);
    }

    // Update public profile
    await this.updatePublicProfile(businessId, level);

    // Notify business
    await this.sendCertificateNotification(business, certificate);

    // Also insert automatic badge for them
    const badgePayload: Badge = {
      id: `badge-${Date.now()}`,
      businessId,
      badgeType: level,
      status: 'active',
      issuedAt: new Date().toISOString(),
      embedCode: `<iframe src="https://ais-pre-u6kuxxhcmg4dvpuhqs6af6-768924482935.europe-west2.run.app/badge/${businessId}" title="SMME411 Verified Business" width="220" height="180" style="border:none;"></iframe>`
    };
    await this.db.from('badges').insert(this.toBadgeRow(badgePayload));

    return certificate;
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

    const business = await this.getBusiness(cert.businessId);
    const levelDef = certificationLevels.find(l => l.level === cert.level);

    return {
      valid: true,
      businessName: business.name || business.business_name || 'Gugulethu Spaza Traders',
      level: levelDef?.name,
      trustScore: business.trustScore,
      issueDate: cert.issueDate,
      expiryDate: cert.expiryDate,
      badge: levelDef?.badge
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

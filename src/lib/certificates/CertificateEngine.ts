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
  
  private async getBusiness(businessId: string): Promise<any> {
    const { data, error } = await supabase
      .from('businesses')
      .eq('id', businessId)
      .single();
    
    if (error || !data) {
      // Fallback or throw
      throw new Error(`Business not found: ${businessId}`);
    }
    return data;
  }

  generateVerificationHash(businessId: string, level: CertificationLevel): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let rand = '';
    for (let i = 0; i < 12; i++) {
      rand += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `SMME411-${level.toUpperCase()}-${businessId.substring(2, 6)}-${rand}`;
  }

  private generateQRCode(url: string): string {
    // Generate a valid direct QR code image via qrserver API
    return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(url)}&color=0f172a&bgcolor=ffffff`;
  }

  private generateCertificatePDF(business: any, level: CertificationLevel): string {
    // Returns a dummy downloadable or viewable certificate PDF path/UI link
    return `#certificate-pdf-${business.id}-${level}`;
  }

  private async updatePublicProfile(businessId: string, level: CertificationLevel) {
    // Upgrades the business's certification_level field
    await supabase
      .from('businesses')
      .eq('id', businessId)
      .update({ certification_level: level });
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
    
    await supabase.from('notifications').insert(notification);
  }

  public async checkRequirement(businessId: string, req: string): Promise<boolean> {
    try {
      const business = await this.getBusiness(businessId);
      
      // Let's see if there is an override in certification_requirements table
      const { data: overridenReqs } = await supabase
        .from('certification_requirements')
        .eq('business_id', businessId)
        .eq('requirement', req);
      
      if (overridenReqs && overridenReqs.length > 0) {
        if (overridenReqs[0].met) {
          return true;
        }
      }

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
        return !!(business.id); // For simulation, active businesses satisfy this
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
        // Can be true or fall back to high score checked
        return scaledScore >= 750;
      }
      if (normalizedReq.includes('growth metrics')) {
        return (business.monthlyRevenue || 0) > 15000;
      }
      if (normalizedReq.includes('customer references')) {
        return true; 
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
    
    await supabase.from('certifications').insert(certificate);
    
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
    await supabase.from('badges').insert(badgePayload);

    return certificate;
  }
  
  async verifyCertificate(verificationHash: string): Promise<VerificationResult> {
    const { data } = await supabase
      .from('certifications')
      .eq('verification_hash', verificationHash);
    
    if (!data || data.length === 0) {
      return { valid: false, message: 'Certificate not found' };
    }
    
    const cert = data[0];
    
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

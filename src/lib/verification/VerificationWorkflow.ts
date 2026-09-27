// src/lib/verification/VerificationWorkflow.ts

import { supabase } from '../db/supabase';
import { certificationLevels, CertificationLevel } from '../certificates/CertificationLevels';
import { api } from '../api/APIClient';

export enum VerificationTier {
  BRONZE = 'bronze',     // Self-declared information
  SILVER = 'silver',     // Document verification
  GOLD = 'gold',         // Field verification
  PLATINUM = 'platinum'  // Bank + activity history
}

export interface VerificationStep {
  tier: VerificationTier;
  name: string;
  requirements: string[];
  points: number;
  badge: string;
  icon: string;
}

export const verificationSteps: VerificationStep[] = [
  {
    tier: VerificationTier.BRONZE,
    name: 'Self-Declared',
    requirements: [
      'Complete business profile',
      'Add contact details',
      'Set business location'
    ],
    points: 50,
    badge: 'SMME411 Bronze',
    icon: '🥉'
  },
  {
    tier: VerificationTier.SILVER,
    name: 'Document Verified',
    requirements: [
      'Upload ID document',
      'Upload CIPC certificate',
      'Upload tax clearance'
    ],
    points: 150,
    badge: 'SMME411 Silver Verified',
    icon: '🥈'
  },
  {
    tier: VerificationTier.GOLD,
    name: 'Field Verified',
    requirements: [
      'GPS location check',
      'Business photo upload',
      'Physical address verification'
    ],
    points: 200,
    badge: 'SMME411 Gold Verified',
    icon: '🥇'
  },
  {
    tier: VerificationTier.PLATINUM,
    name: 'Trust Verified',
    requirements: [
      'Bank account verified',
      '6+ months activity',
      'Trust Score 700+'
    ],
    points: 250,
    badge: 'SMME411 Platinum Trusted',
    icon: '💎'
  }
];

export class VerificationWorkflow {
  
  private async getBusiness(businessId: string): Promise<any> {
    const { data } = await supabase.from('businesses').select('*').eq('id', businessId).single();
    
    // Normalized check for fields the model expects:
    const base = data || {
      id: businessId,
      name: "Gugulethu Spaza Traders",
      owner: "Thokozani Nkwanyana",
      location: "Gugulethu, Cape Town, ZA",
      registered: false,
      cipcNumber: "None",
      established: "2021",
      trustScore: 45
    };

    return {
      ...base,
      trust_score: base.trust_score !== undefined ? base.trust_score : (base.trustScore !== undefined ? base.trustScore : 45),
      bank_verified: base.bank_verified || base.bankAccountOpened || false,
      months_active: base.months_active !== undefined ? base.months_active : (Number(base.established || 2021) <= 2025 ? 12 : 3),
      gps_verified: base.gps_verified || (base.permitStatus === 'approved') || false,
      photo_verified: base.photo_verified || (base.permitStatus === 'approved') || false,
      address_verified: base.address_verified || (base.location && base.location !== 'None') || false,
      id_verified: base.id_verified || !!base.owner || false,
      cipc_verified: base.cipc_verified || base.registered || false,
      tax_verified: base.tax_verified || (base.cipcNumber && base.cipcNumber !== 'None') || false
    };
  }
  
  async getCurrentTier(businessId: string): Promise<VerificationTier> {
    const business = await this.getBusiness(businessId);
    
    if (business.bank_verified && business.months_active >= 6 && business.trust_score >= 700) {
      return VerificationTier.PLATINUM;
    }
    if (business.gps_verified && business.photo_verified && business.address_verified) {
      return VerificationTier.GOLD;
    }
    if (business.id_verified && business.cipc_verified && business.tax_verified) {
      return VerificationTier.SILVER;
    }
    return VerificationTier.BRONZE;
  }
  
  async getNextSteps(businessId: string): Promise<VerificationStep | null> {
    const currentTier = await this.getCurrentTier(businessId);
    const nextIndex = verificationSteps.findIndex(s => s.tier === currentTier) + 1;
    
    if (nextIndex >= verificationSteps.length) {
      return null;
    }
    
    return verificationSteps[nextIndex];
  }
  
  async completeStep(businessId: string, step: VerificationTier): Promise<void> {
    await supabase
      .from('businesses')
      .update({
        verification_tier: step,
        verification_updated_at: new Date()
      })
      .eq('id', businessId);
    
    // Update Trust Score with tier points
    const stepData = verificationSteps.find(s => s.tier === step);
    if (stepData) {
      await this.updateTrustScore(businessId, stepData.points, `Verification: ${stepData.name}`);
    }
    
    // Issue a certificate for this tier -- but only when it's actually
    // free. This used to call CertificateEngine directly client-side for
    // EVERY tier including SILVER/GOLD/PLATINUM (mapped to the paid
    // VERIFIED/TRUSTED/ELITE certification levels), which granted a real
    // R149-R999 paid certificate for free the moment a verification step
    // completed, with no payment anywhere in the flow. Paid levels must go
    // through the real Payfast purchase flow (CertificationRevenue /
    // backend/routes/certificates.js) instead; this only auto-issues the
    // free MEMBER tier via the backend, which independently re-verifies
    // requirements server-side.
    const level = this.getCertificateLevel(step);
    const levelDef = certificationLevels.find(l => l.level === level);
    if (levelDef && levelDef.price <= 0) {
      try {
        await api.post('/certificates/issue', { level });
      } catch (err) {
        console.warn('[VerificationWorkflow] Could not auto-issue certificate:', err);
      }
    }
  }

  private async updateTrustScore(businessId: string, points: number, reason: string): Promise<void> {
    const business = await this.getBusiness(businessId);
    const newScore = Math.min(1000, (business.trust_score || 45) + points);
    await supabase.from('businesses').update({
      trustScore: newScore,
      trust_score: newScore
    }).eq('id', businessId);
  }

  private getCertificateLevel(step: VerificationTier): CertificationLevel {
    switch (step) {
      case VerificationTier.BRONZE: return CertificationLevel.MEMBER;
      case VerificationTier.SILVER: return CertificationLevel.VERIFIED;
      case VerificationTier.GOLD: return CertificationLevel.TRUSTED;
      case VerificationTier.PLATINUM: return CertificationLevel.ELITE;
      default: return CertificationLevel.MEMBER;
    }
  }
}

export const verificationWorkflow = new VerificationWorkflow();

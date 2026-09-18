// src/lib/revenue/CertificationRevenue.ts

import { certificationLevels, CertificationLevel } from '../certificates/CertificationLevels';
import { certificateEngine, Certificate } from '../certificates/CertificateEngine';
import { supabase } from '../db/supabase';

export interface PurchaseResult {
  success: boolean;
  certificate?: Certificate;
  amount: number;
  agencyCommission: number;
  message?: string;
}

export interface CertificationRevenueReport {
  totalActive: number;
  totalExpiring: number;
  annualRecurringRevenue: number;
  byLevel: {
    member: number;
    verified: number;
    trusted: number;
    elite: number;
  };
  expiringSoon: any[];
}

export class CertificationRevenue {
  
  private async processPayment(businessId: string, amount: number): Promise<boolean> {
    // Simulated payment clearance. Returns true.
    console.log(`[Payment] Processed payment of R${amount} for business ${businessId}`);
    return true;
  }

  private async payAgencyCommission(agencyId: string, commission: number) {
    // Record agency commission payout
    console.log(`[Agency Commission] Disbursed R${commission} to Agency ${agencyId}`);
    
    const { data: agency } = await supabase.from('agency_partners').eq('id', agencyId).single();
    if (agency) {
      const currentOutstanding = Number(agency.earnings || 0);
      await supabase.from('agency_partners').eq('id', agencyId).update({
        earnings: currentOutstanding + commission,
        commission: Number(agency.commission || 0) + commission
      });
    }
  }

  private async recordRevenue(payload: {
    businessId: string;
    amount: number;
    type: string;
    level: CertificationLevel;
    agencyId?: string;
    agencyCommission: number;
  }) {
    // Register the financial transaction in the wallet and bookkeeping module
    const walletTx = {
      id: `cert-tx-${Date.now()}`,
      businessId: payload.businessId,
      amount: -payload.amount, // debit
      type: 'debit',
      category: 'Certification Fee',
      status: 'cleared',
      reference: `SMME411 ${payload.level.toUpperCase()} Cert`,
      description: `Annual subscription fee for ${payload.level.toUpperCase()}`,
      timestamp: new Date().toISOString()
    };
    await supabase.from('wallet_transactions').insert(walletTx);

    // If an agency exists, record a credit for them too
    if (payload.agencyId) {
      const agencyTx = {
        id: `agency-comm-${Date.now()}`,
        agencyId: payload.agencyId,
        businessId: payload.businessId,
        amount: payload.agencyCommission,
        type: 'commission',
        status: 'approved',
        reference: `Comm: Ref Centric`,
        timestamp: new Date().toISOString()
      };
      await supabase.from('agency_commissions').insert(agencyTx);
    }
  }

  async processCertificatePurchase(businessId: string, level: CertificationLevel, agencyId?: string, currentTier?: 'tier1' | 'tier2' | 'tier3'): Promise<PurchaseResult> {
    const levelDef = certificationLevels.find(l => l.level === level);
    if (!levelDef) {
       return { success: false, amount: 0, agencyCommission: 0, message: 'Invalid level selected' };
    }
    
    // Adjust amount based on subscription tier
    let amount = levelDef.price;
    if (currentTier === 'tier3') {
      amount = 0; // SMME Enterprise (Tier 3) gets all certifications 100% FREE
    } else if (currentTier === 'tier2') {
      if (level === CertificationLevel.VERIFIED) {
        amount = 0; // Growth Scale (Tier 2) gets Verified 100% FREE
      } else if (level === CertificationLevel.TRUSTED) {
        amount = Math.floor(amount * 0.5); // 50% discount on Trusted
      }
    }
    
    // Process payment
    await this.processPayment(businessId, amount);
    
    // Calculate commissions
    let agencyCommission = 0;
    if (agencyId) {
      agencyCommission = amount * 0.20; // 20% agency commission
      await this.payAgencyCommission(agencyId, agencyCommission);
    }
    
    // Issue certificate
    const certificate = await certificateEngine.issueCertificate(businessId, level);
    
    // Record revenue
    await this.recordRevenue({
      businessId,
      amount,
      type: 'certification',
      level,
      agencyId,
      agencyCommission
    });
    
    return {
      success: true,
      certificate,
      amount,
      agencyCommission
    };
  }
  
  async getRevenueReport(): Promise<CertificationRevenueReport> {
    const { data } = await supabase
      .from('certifications')
      .eq('status', 'active');
    
    if (!data) {
      return {
        totalActive: 0,
        totalExpiring: 0,
        annualRecurringRevenue: 0,
        byLevel: { member: 0, verified: 0, trusted: 0, elite: 0 },
        expiringSoon: []
      };
    }

    const active = data.filter((c: any) => new Date(c.expiryDate) > new Date());
    const expiring = data.filter((c: any) => {
      const daysUntilExpiry = (new Date(c.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
      return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
    });
    
    const revenue = active.reduce((sum: number, c: any) => {
      const levelDef = certificationLevels.find(l => l.level === c.level);
      return sum + (levelDef?.price || 0);
    }, 0);
    
    return {
      totalActive: active.length,
      totalExpiring: expiring.length,
      annualRecurringRevenue: revenue,
      byLevel: {
        member: active.filter((c: any) => c.level === 'member').length,
        verified: active.filter((c: any) => c.level === 'verified').length,
        trusted: active.filter((c: any) => c.level === 'trusted').length,
        elite: active.filter((c: any) => c.level === 'elite').length
      },
      expiringSoon: expiring
    };
  }
}

export const certificationRevenue = new CertificationRevenue();

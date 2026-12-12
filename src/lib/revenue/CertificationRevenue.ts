// src/lib/revenue/CertificationRevenue.ts

import { certificationLevels, CertificationLevel, CertificationLevelDefinition } from '../certificates/CertificationLevels';
import { Certificate } from '../certificates/CertificateEngine';
import { supabase } from '../db/supabase';
import { api, APIError } from '../api/APIClient';

export interface PurchaseResult {
  success: boolean;
  certificate?: Certificate;
  redirectUrl?: string;
  purchaseId?: string;
  amount: number;
  free?: boolean;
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

// Certificate issuance and payment now happen entirely server-side
// (backend/routes/certificates.js), wired to a real Payfast integration:
//
// - Free tiers (price 0) call POST /api/certificates/issue, which
//   re-verifies requirements against the caller's own business (resolved
//   from their auth token) before issuing anything.
// - Paid tiers call POST /api/certificates/purchase/initiate, which returns
//   a real, correctly-signed Payfast redirect URL for the FULL listed
//   price. There is no server-side subscription-tier discount system, so
//   a client-supplied "currentTier" is never trusted for pricing (that used
//   to let anyone claim a fake Enterprise-tier discount for a free
//   certificate) -- the certificate is only actually issued once Payfast's
//   signed ITN webhook confirms a real payment.
//
// This class is now a thin client for that backend flow -- it no longer
// decides "was this paid," fabricates a payment result, or writes
// certifications/wallet/agency-commission rows directly (those tables are
// RLS-locked to the service role as of migration 407).
export class CertificationRevenue {

  getLevelDefinition(level: CertificationLevel): CertificationLevelDefinition | undefined {
    return certificationLevels.find(l => l.level === level);
  }

  // No businessId parameter here anymore -- the backend resolves the
  // caller's own business from their auth token (getOrCreateOwnBusiness),
  // so passing one from the client would be meaningless at best and a
  // spoofing vector at worst.
  async processCertificatePurchase(level: CertificationLevel, agencyId?: string): Promise<PurchaseResult> {
    const levelDef = this.getLevelDefinition(level);
    if (!levelDef) {
      return { success: false, amount: 0, message: 'Invalid level selected' };
    }

    try {
      if (levelDef.price <= 0) {
        const res = await api.post<{ success: boolean; certificate?: Certificate; error?: string }>('/certificates/issue', { level });
        if (!res.success) {
          return { success: false, amount: 0, message: res.error || 'Could not issue certificate' };
        }
        return { success: true, certificate: res.certificate, amount: 0, free: true };
      }

      const res = await api.post<{ success: boolean; redirectUrl?: string; purchaseId?: string; amount?: number; free?: boolean; certificate?: Certificate; error?: string }>(
        '/certificates/purchase/initiate',
        { level, agencyId }
      );

      if (!res.success) {
        return { success: false, amount: levelDef.price, message: res.error || 'Payment could not be initiated.' };
      }

      if (res.free) {
        // Server determined this should be issued directly (shouldn't
        // normally happen for a paid tier, but honor whatever it decided).
        return { success: true, certificate: res.certificate, amount: 0, free: true };
      }

      return {
        success: true,
        redirectUrl: res.redirectUrl,
        purchaseId: res.purchaseId,
        amount: res.amount ?? levelDef.price
      };
    } catch (err: any) {
      const message = err instanceof APIError ? err.message : (err?.message || 'Transaction could not be completed.');
      return { success: false, amount: levelDef.price, message };
    }
  }

  async getPurchaseStatus(purchaseId: string): Promise<{ status: string; level?: string; amount?: number } | null> {
    try {
      const res = await api.get<{ success: boolean; status: string; level: string; amount: number }>(`/certificates/purchase/${purchaseId}`);
      if (!res.success) return null;
      return { status: res.status, level: res.level, amount: res.amount };
    } catch {
      return null;
    }
  }

  async getRevenueReport(): Promise<CertificationRevenueReport> {
    const { data } = await supabase
      .from('certifications')
      .select('*')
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

    // Rows from a real Supabase project use snake_case columns
    // (expiry_date); the local offline mock stores whatever shape was
    // inserted (expiryDate). Accept either.
    const expiryOf = (c: any) => c.expiry_date || c.expiryDate;

    const active = data.filter((c: any) => new Date(expiryOf(c)) > new Date());
    const expiring = data.filter((c: any) => {
      const daysUntilExpiry = (new Date(expiryOf(c)).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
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

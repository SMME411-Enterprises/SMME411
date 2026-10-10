// src/lib/network/referrals.ts
//
// trackReferral() used to push into an in-memory array that
// getReferralStats() never read -- every caller got the same hardcoded
// { given: 12, received: 8, conversionRate: 0.75, rewards: 1200 } no
// matter how many (zero) referrals they'd actually sent. Now a thin
// client over the real backend/routes/peer-referrals.js endpoints (real
// business_referrals table, real phone-match conversion detection).

import { api } from '../api/APIClient';

export interface ReferralStats {
  given: number;
  received: number;
  conversionRate: number;
  rewards: number;
}

export interface ReferralResult {
  success: boolean;
  whatsappNotified: boolean;
  error?: string;
}

export class ReferralNetwork {
  async getReferralStats(): Promise<ReferralStats> {
    try {
      const res = await api.get<{ stats: ReferralStats }>('/peer-referrals/stats');
      return res.stats || { given: 0, received: 0, conversionRate: 0, rewards: 0 };
    } catch (err) {
      console.error('[Referrals] Failed to load stats:', err);
      return { given: 0, received: 0, conversionRate: 0, rewards: 0 };
    }
  }

  async getReferralCode(): Promise<string | null> {
    try {
      const res = await api.get<{ referralCode: string }>('/peer-referrals/link');
      return res.referralCode || null;
    } catch (err) {
      console.error('[Referrals] Failed to load referral code:', err);
      return null;
    }
  }

  async referBusiness(businessName: string, phone: string): Promise<ReferralResult> {
    try {
      const res = await api.post<{ success: boolean; whatsappNotified?: boolean; error?: string }>('/peer-referrals', {
        businessName,
        phone
      });
      if (!res.success) {
        return { success: false, whatsappNotified: false, error: res.error || 'Referral failed' };
      }
      return { success: true, whatsappNotified: !!res.whatsappNotified };
    } catch (err: any) {
      return { success: false, whatsappNotified: false, error: err.message || 'Referral failed' };
    }
  }
}

export const referralNetwork = new ReferralNetwork();

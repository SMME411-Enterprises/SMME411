// src/lib/network/referrals.ts

export interface ReferralStats {
  given: number;
  received: number;
  conversionRate: number;
  rewards: number;
}

export class ReferralNetwork {
  private referrals: Array<{ from: string; to: string; date: string; reward: number }> = [];

  async trackReferral(fromBusiness: string, toBusiness: string): Promise<void> {
    this.referrals.push({
      from: fromBusiness,
      to: toBusiness,
      date: new Date().toISOString(),
      reward: 100
    });
  }

  async getReferralStats(_businessId: string): Promise<ReferralStats> {
    return {
      given: 12,
      received: 8,
      conversionRate: 0.75,
      rewards: 1200,
    };
  }
}

export const referralNetwork = new ReferralNetwork();

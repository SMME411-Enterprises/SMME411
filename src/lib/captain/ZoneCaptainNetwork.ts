// src/lib/captain/ZoneCaptainNetwork.ts
//
// No real zone_captains table or businesses.zone_captain_id column exists
// in any migration -- every Supabase call below fails silently and falls
// back to fabricated data (4 hardcoded captains with invented earnings,
// a commission formula that used to default to a made-up number when the
// real one was 0, and a payout that only ever touched localStorage while
// claiming money was "disbursed via local micro-credit rails"). The one
// place this was ever mounted in the UI (FieldAgentApp.tsx, under a
// hardcoded businessId="AG-411" shown to every field agent) has been
// removed. This module is currently unreachable from any screen; it is
// kept, with its worst fabrications fixed below, as the seed of a real
// future zone-captain product rather than deleted outright, since
// assignCaptain/calculateCommission/getCaptainBusinesses already
// correctly try the real Supabase schema first.
import { supabase } from '../db/supabase';
import { TRUST_SCORE_BASELINE, isFundingReady } from '../score/trustScale';

export interface CommissionLedgerEntry {
  id: string;
  captainId: string;
  amount: number;
  type: 'onboarding' | 'bonus' | 'subscription' | 'payout';
  description: string;
  timestamp: string;
  status: 'pending' | 'cleared' | 'paid';
}

export interface ZoneCaptain {
  id: string;
  name?: string;
  territory: string;
  businesses?: string[];
  commission: number;
  earnings?: number;
  unpaidBalance?: number; // Accumulated balance waiting for cashout
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  phone?: string;
  location?: string;
  businessesManaged?: number;
  onboardingRate?: number;    // Businesses per month
  supportResolution?: number; // % resolved without escalation
}

// Simple comms messenger simulation to mock WhatsApp dispatch alerts
const comms = {
  sendMessage: async (phone: string, template: string, params: any) => {
    console.log(`[WhatsApp Comms Gateway API] Direct recruiting/assignment dispatch. Phone: ${phone}, Template: ${template}`, params);
    return { success: true, messageId: `msg-${Math.floor(Math.random() * 89999 + 10000)}` };
  }
};

export class ZoneCaptainNetwork {
  private initialCaptains: ZoneCaptain[] = [
    { id: 'zc-1', name: 'Zolani Ndlovu', territory: 'Gugulethu, WC', businessesManaged: 42, onboardingRate: 8, supportResolution: 92, commission: 3400, tier: 'silver', phone: '+27768883001', location: 'Gugulethu', earnings: 3400, unpaidBalance: 1200 },
    { id: 'zc-2', name: 'Naledi Mabaso', territory: 'Khayelitsha, WC', businessesManaged: 48, onboardingRate: 11, supportResolution: 96, commission: 5100, tier: 'gold', phone: '+27768883002', location: 'Khayelitsha', earnings: 5100, unpaidBalance: 2100 },
    { id: 'zc-3', name: 'Sphiwe Molefe', territory: 'Soweto, GP', businessesManaged: 35, onboardingRate: 6, supportResolution: 89, commission: 2800, tier: 'bronze', phone: '+27768883003', location: 'Soweto', earnings: 2800, unpaidBalance: 800 },
    { id: 'zc-4', name: 'Mervin Jacobs', territory: 'Mitchells Plain, WC', businessesManaged: 20, onboardingRate: 4, supportResolution: 85, commission: 1600, tier: 'bronze', phone: '+27768883004', location: 'Mitchells Plain', earnings: 1600, unpaidBalance: 400 }
  ];

  // For compatibility with ZoneCaptainNetworkService
  async getAllCaptains(): Promise<ZoneCaptain[]> {
    try {
      const { data } = await supabase.from('zone_captains').select('*');
      if (data && data.length > 0) {
        return data as ZoneCaptain[];
      }
    } catch (e) {
      console.warn("Failed to fetch zone captains from supabase, falling back to local memory", e);
    }
    
    // Fallback to localStorage or default list
    return this.getActiveCaptains();
  }

  // Active Captains for Scalability simulation
  async getActiveCaptains(): Promise<ZoneCaptain[]> {
    try {
      const stored = localStorage.getItem('trader_os_scalability_captains');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    
    return this.initialCaptains;
  }

  async setCaptains(caps: ZoneCaptain[]): Promise<void> {
    try {
      localStorage.setItem('trader_os_scalability_captains', JSON.stringify(caps));
    } catch (e) {}
  }

  async getCaptainById(id: string): Promise<ZoneCaptain | null> {
    try {
      const { data } = await supabase.from('zone_captains').select('*').eq('id', id).single();
      if (data) return data as ZoneCaptain;
    } catch (e) {}

    const captains = await this.getAllCaptains();
    return captains.find(c => c.id === id) || null;
  }

  async assignCaptain(businessId: string): Promise<ZoneCaptain> {
    const business = await this.getBusiness(businessId);
    const nearestCaptain = await this.findNearestCaptain(business.location);
    
    // Assign captain ID inside state
    try {
      await supabase
        .from('businesses')
        .update({ zone_captain_id: nearestCaptain.id })
        .eq('id', businessId);
    } catch (e) {}
    
    // Add business ID to captain's portfolio
    const updatedBusinesses = [...new Set([...(nearestCaptain.businesses || []), businessId])];
    
    try {
      await supabase
        .from('zone_captains')
        .update({ businesses: updatedBusinesses })
        .eq('id', nearestCaptain.id);
    } catch (e) {}

    // Notify captain on WhatsApp
    await comms.sendMessage(nearestCaptain.phone || '+27768883001', 'new_business_assigned', {
      businessName: business.name,
      businessId: business.id
    });
    
    // Recalculate commissions and update captain details
    const newCommission = await this.calculateCommission(nearestCaptain.id);
    const updatedEarnings = (nearestCaptain.earnings || 0) + newCommission - (nearestCaptain.commission || 0);

    // Update locally or remotely
    const allCaptains = await this.getActiveCaptains();
    const updatedList = allCaptains.map(c => {
      if (c.id === nearestCaptain.id) {
        return {
          ...c,
          businesses: updatedBusinesses,
          businessesManaged: updatedBusinesses.length,
          commission: newCommission,
          earnings: updatedEarnings
        };
      }
      return c;
    });
    await this.setCaptains(updatedList);

    try {
      await supabase
        .from('zone_captains')
        .update({ 
          businesses: updatedBusinesses,
          commission: newCommission,
          earnings: updatedEarnings
        })
        .eq('id', nearestCaptain.id);
    } catch (e) {}
    
    // Fetch and return updated captain
    const updatedCap = await this.getCaptainById(nearestCaptain.id);
    return (updatedCap || nearestCaptain) as ZoneCaptain;
  }
  
  async calculateCommission(captainId: string): Promise<number> {
    const businesses = await this.getCaptainBusinesses(captainId);
    let commission = 0;
    
    for (const business of businesses) {
      const subscriptionFee = business.subscriptionFee || 250;
      const referrals = business.referrals || 0;
      const trustScore = business.trustScore || 0;

      // 5% of subscription fees
      commission += subscriptionFee * 0.05;
      
      // R 50 per referral
      commission += referrals * 50;
      
      // Bonus for each business the captain has brought to funding-ready
      if (isFundingReady(trustScore)) {
        commission += 100;
      }
    }
    
    // A captain with no qualifying businesses yet has genuinely earned
    // R0 -- that's a real fact, not a reason to substitute an invented
    // number to "look rich."
    return commission;
  }

  async getTotalBusinesses(): Promise<number> {
    const { count, error } = await supabase.from('businesses').select('id', { count: 'exact', head: true });
    if (error || count == null) return 0;
    return count;
  }

  async getTopBusinesses(limit: number = 100) {
    const { data, error } = await supabase
      .from('businesses')
      .select('id, business_name, name, location, phone, trust_score')
      .order('trust_score', { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return data.map((b: any) => ({
      id: b.id,
      name: b.business_name || b.name || 'Unnamed business',
      location: b.location || 'Unknown',
      phone: b.phone || '',
      tier: this.calculateTier({ score: b.trust_score || 0 }),
      score: b.trust_score || 0
    }));
  }

  async isCaptain(businessId: string): Promise<boolean> {
    const active = await this.getActiveCaptains();
    return active.some(c => c.id === `zc-${businessId}` || c.id === businessId);
  }

  async calculatePotentialEarnings(location: string): Promise<number> {
    // estimation: base R 1,500 + R 50 per business managed inside matching location
    const volumeIndex = location.includes('WC') || location.includes('Cape') ? 35 : 15;
    return 1500 + (volumeIndex * 50);
  }

  calculateTier(business: any): ZoneCaptain['tier'] {
    if (business.score >= 88) return 'platinum';
    if (business.score >= 80) return 'gold';
    if (business.score >= 65) return 'silver';
    return 'bronze';
  }
  
  async calculateCapacity(): Promise<{
    currentCapacity: number;
    maxCapacity: number;
    requiredCaptains: number;
  }> {
    const activeCaptains = await this.getActiveCaptains();
    const optimalLoad = 50; // Optimal businesses per captain
    
    const currentCapacity = activeCaptains.length * optimalLoad;
    const totalBusinesses = await this.getTotalBusinesses();
    const requiredCaptains = Math.ceil(totalBusinesses / optimalLoad);
    
    return {
      currentCapacity,
      maxCapacity: activeCaptains.length * 100, // Max 100 per captain
      requiredCaptains
    };
  }
  
  async autoRecruitCaptains(): Promise<any[]> {
    // Identify top-performing businesses
    const topBusinesses = await this.getTopBusinesses(100);
    const recruited: any[] = [];
    const activeCaptains = [...await this.getActiveCaptains()];
    
    for (const business of topBusinesses) {
      // Check if already a captain
      const isCap = await this.isCaptain(business.id);
      if (isCap) continue;
      
      const potentialEarnings = await this.calculatePotentialEarnings(business.location);
      const computedTier = this.calculateTier(business);

      // Send recruitment notification
      await comms.sendMessage(business.phone, 'captain_recruitment', {
        territory: business.location,
        estimatedEarnings: potentialEarnings,
        tier: computedTier
      });

      // Simulation append recruited captain
      const candidateId = `zc-${business.id}`;
      if (!activeCaptains.some(c => c.id === candidateId)) {
        activeCaptains.push({
          id: candidateId,
          name: business.name,
          territory: business.location,
          businessesManaged: 1,
          onboardingRate: 1,
          supportResolution: 100,
          commission: potentialEarnings,
          tier: computedTier,
          phone: business.phone,
          location: business.location.split(',')[0],
          earnings: potentialEarnings
        });
        recruited.push({
          name: business.name,
          territory: business.location,
          earnings: potentialEarnings,
          tier: computedTier
        });
      }
    }

    await this.setCaptains(activeCaptains);
    return recruited;
  }

  // Auxiliary methods for state retrieval
  private async getBusiness(businessId: string) {
    try {
      const { data } = await supabase.from('businesses').select('*').eq('id', businessId).single();
      if (data) return data;
    } catch (e) {}

    return {
      id: businessId,
      name: 'Gugulethu Spaza Traders',
      location: 'Gugulethu, Cape Town',
      subscriptionFee: 250,
      referrals: 3,
      trustScore: TRUST_SCORE_BASELINE
    };
  }

  private async findNearestCaptain(location: string): Promise<ZoneCaptain> {
    const captains = await this.getAllCaptains();
    if (captains.length === 0) {
      return this.initialCaptains[0];
    }
    // Match basic text substring
    const locLower = location.toLowerCase();
    const match = captains.find(c => {
      const cLoc = (c.location || '').toLowerCase();
      const cTerr = (c.territory || '').toLowerCase();
      return locLower.includes(cLoc) || cTerr.includes(locLower);
    });
    return match || captains[0];
  }

  private async getCaptainBusinesses(captainId: string): Promise<any[]> {
    try {
      const { data: bList } = await supabase.from('businesses').select('*');
      if (bList) {
        return bList.filter((b: any) => b.zone_captain_id === captainId);
      }
    } catch (e) {}
    return [];
  }

  getTierMultiplier(tier: ZoneCaptain['tier']): number {
    switch (tier) {
      case 'platinum': return 2.0;
      case 'gold': return 1.5;
      case 'silver': return 1.25;
      case 'bronze': default: return 1.0;
    }
  }

  async getLedger(captainId: string): Promise<CommissionLedgerEntry[]> {
    const key = `trader_os_captain_ledger_${captainId}`;
    try {
      const stored = localStorage.getItem(key);
      if (stored) return JSON.parse(stored);
    } catch (e) {}

    // A captain with no recorded transactions yet has an empty ledger --
    // not three invented ones ("Seed defaults for mock realistic
    // feeling" was the previous comment here).
    return [];
  }

  // No real bank/mobile-money disbursement rail is connected to captain
  // commissions anywhere in this codebase (Payfast/Ozow integrations
  // exist elsewhere for unrelated flows, never wired to a captain payout).
  // This always refuses rather than claim money moved when it didn't.
  async requestPayout(
    _captainId: string,
    _amount: number,
    _bankName: string,
    _accountNo: string
  ): Promise<{ success: boolean; txId: string; message: string }> {
    return {
      success: false,
      txId: '',
      message: 'Captain commission payouts are not yet connected to a real bank or mobile-money rail. This feature is coming soon.'
    };
  }
}

// Service class wrapper for backwards compatibility
export class ZoneCaptainNetworkService extends ZoneCaptainNetwork {}

export const zoneCaptainNetwork = new ZoneCaptainNetwork();

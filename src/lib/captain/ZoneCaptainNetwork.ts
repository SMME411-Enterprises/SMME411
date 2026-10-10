// src/lib/captain/ZoneCaptainNetwork.ts
import { supabase } from '../db/supabase';
import { TRUST_SCORE_BASELINE, isFundingReady } from '../score/trustScale';

export interface ZoneCaptain {
  id: string;
  name: string;
  territory: string;
  businesses: string[];
  commission: number;
  earnings: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  phone: string;
  location: string;
}

// Simple comms messenger simulation to mock WhatsApp dispatch alerts
const comms = {
  sendMessage: async (phone: string, template: string, params: any) => {
    console.log(`[WhatsApp Comms Gateway API] Message dispatched to ${phone}. Template: ${template}`, params);
    return { success: true, messageId: `msg-${Math.floor(Math.random() * 89999 + 10000)}` };
  }
};

export class ZoneCaptainNetworkService {
  
  async getAllCaptains(): Promise<ZoneCaptain[]> {
    const { data } = await supabase.from('zone_captains').select('*');
    return (data || []) as ZoneCaptain[];
  }

  async getCaptainById(id: string): Promise<ZoneCaptain | null> {
    const { data } = await supabase.from('zone_captains').select('*').eq('id', id).single();
    return data as ZoneCaptain | null;
  }

  async assignCaptain(businessId: string): Promise<ZoneCaptain> {
    const business = await this.getBusiness(businessId);
    const nearestCaptain = await this.findNearestCaptain(business.location);
    
    // Assign captain ID inside state
    await supabase
      .from('businesses')
      .update({ zone_captain_id: nearestCaptain.id })
      .eq('id', businessId);
    
    // Add business ID to captain's portfolio
    const updatedBusinesses = [...new Set([...(nearestCaptain.businesses || []), businessId])];
    await supabase
      .from('zone_captains')
      .update({ businesses: updatedBusinesses })
      .eq('id', nearestCaptain.id);

    // Notify captain on WhatsApp
    await comms.sendMessage(nearestCaptain.phone, 'new_business_assigned', {
      businessName: business.name,
      businessId: business.id
    });
    
    // Recalculate commissions and update captain details
    const newCommission = await this.calculateCommission(nearestCaptain.id);
    await supabase
      .from('zone_captains')
      .update({ 
        businesses: updatedBusinesses,
        commission: newCommission,
        earnings: (nearestCaptain.earnings || 0) + newCommission - (nearestCaptain.commission || 0)
      })
      .eq('id', nearestCaptain.id);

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
    
    return commission;
  }

  // Auxiliary methods for state retrieval
  private async getBusiness(businessId: string) {
    const { data } = await supabase.from('businesses').select('*').eq('id', businessId).single();
    if (!data) {
      return {
        id: businessId,
        name: 'Gugulethu Spaza Traders',
        location: 'Gugulethu, Cape Town',
        subscriptionFee: 250,
        referrals: 3,
        trustScore: TRUST_SCORE_BASELINE
      };
    }
    return data;
  }

  private async findNearestCaptain(location: string): Promise<ZoneCaptain> {
    const captains = await this.getAllCaptains();
    if (captains.length === 0) {
      return {
        id: 'cap-1',
        name: 'Zolani Ndlovu',
        territory: 'Gugulethu Zone 1',
        businesses: [],
        commission: 0,
        earnings: 1200,
        tier: 'silver',
        phone: '+27 82 555 0192',
        location: 'Gugulethu'
      };
    }
    // Match basic text substring
    const locLower = location.toLowerCase();
    const match = captains.find(c => locLower.includes(c.location.toLowerCase()) || c.territory.toLowerCase().includes(locLower));
    return match || captains[0];
  }

  private async getCaptainBusinesses(captainId: string): Promise<any[]> {
    const { data: bList } = await supabase.from('businesses').select('*');
    if (!bList) return [];
    return bList.filter((b: any) => b.zone_captain_id === captainId);
  }
}

export const zoneCaptainNetwork = new ZoneCaptainNetworkService();

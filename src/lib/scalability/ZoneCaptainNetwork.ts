// src/lib/scalability/ZoneCaptainNetwork.ts

export interface ZoneCaptain {
  id: string;
  territory: string;
  businessesManaged: number;
  onboardingRate: number;    // Businesses per month
  supportResolution: number; // % resolved without escalation
  commission: number;        // Monthly earnings
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  phone?: string;
  location?: string;
}

// Mock communication gateway
const comms = {
  sendMessage: async (phone: string, template: string, params: any) => {
    console.log(`[WhatsApp Comms Gateway API] Direct recruiting dispatch. Phone: ${phone}, Template: ${template}`, params);
    return { success: true, messageId: `rec-${Math.floor(Math.random() * 90000 + 10000)}` };
  }
};

export class ZoneCaptainNetwork {
  private captains: ZoneCaptain[] = [
    { id: 'zc-1', territory: 'Gugulethu, WC', businessesManaged: 42, onboardingRate: 8, supportResolution: 92, commission: 3400, tier: 'silver', phone: '+27768883001', location: 'Gugulethu' },
    { id: 'zc-2', territory: 'Khayelitsha, WC', businessesManaged: 48, onboardingRate: 11, supportResolution: 96, commission: 5100, tier: 'gold', phone: '+27768883002', location: 'Khayelitsha' },
    { id: 'zc-3', territory: 'Soweto, GP', businessesManaged: 35, onboardingRate: 6, supportResolution: 89, commission: 2800, tier: 'bronze', phone: '+27768883003', location: 'Soweto' },
    { id: 'zc-4', territory: 'Mitchells Plain, WC', businessesManaged: 20, onboardingRate: 4, supportResolution: 85, commission: 1600, tier: 'bronze', phone: '+27768883004', location: 'Mitchells Plain' }
  ];

  async getActiveCaptains(): Promise<ZoneCaptain[]> {
    try {
      const stored = localStorage.getItem('trader_os_scalability_captains');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return this.captains;
  }

  async setCaptains(caps: ZoneCaptain[]): Promise<void> {
    try {
      localStorage.setItem('trader_os_scalability_captains', JSON.stringify(caps));
    } catch (e) {}
  }

  async getTotalBusinesses(): Promise<number> {
    // Returns number of total active portfolio businesses
    return 1247; 
  }

  async getTopBusinesses(limit: number = 100) {
    // mock businesses that can qualify as a captain
    return [
      { id: 'b-top1', name: 'Zandile Fresh Produce', location: 'Gugulethu, WC', phone: '+27825550101', tier: 'gold', score: 88, sales: 24000 },
      { id: 'b-top2', name: 'Langa Cooperative Eggery', location: 'Langa, WC', phone: '+27825550202', tier: 'silver', score: 82, sales: 18500 },
      { id: 'b-top3', name: 'Soweto Bulk Coldroom', location: 'Soweto, GP', phone: '+27825550303', tier: 'gold', score: 90, sales: 32000 }
    ].slice(0, limit);
  }

  async isCaptain(businessId: string): Promise<boolean> {
    const active = await this.getActiveCaptains();
    return active.some(c => c.id === `zc-${businessId}`);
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
    const averageLoad = activeCaptains.reduce((sum, c) => sum + c.businessesManaged, 0) / activeCaptains.length;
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

      // Send recruitment message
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
          territory: business.location,
          businessesManaged: 1,
          onboardingRate: 1,
          supportResolution: 100,
          commission: potentialEarnings,
          tier: computedTier,
          phone: business.phone,
          location: business.location.split(',')[0]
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
}
export const zoneCaptainNetwork = new ZoneCaptainNetwork();

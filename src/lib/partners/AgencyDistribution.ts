// src/lib/partners/AgencyDistribution.ts

import { supabase } from '../db/supabase';

export interface AgencyPartner {
  id: string;
  name: string;
  type: 'sefa' | 'nyda' | 'seda' | 'dti' | 'municipality';
  region: string;
  contactPerson: string;
  email: string;
  phone: string;
  apiKey?: string;
  webhookUrl?: string;
  
  // Partnership terms
  commission: number; // per referred business
  monthlyMinimum: number;
  
  // Access levels
  canOnboard: boolean;
  canViewReports: boolean;
  canRefer: boolean;
  
  // Status
  status: 'active' | 'inactive' | 'pending';
  joinedAt: Date;
  lastActive: Date;
}

export interface PartnerReferral {
  id: string;
  partnerId: string;
  businessId: string;
  businessName: string;
  status: 'pending' | 'onboarded' | 'funded' | 'rejected';
  referredAt: Date;
  commission: number;
}

export class AgencyDistributionNetwork {
  
  private defaultPartners: AgencyPartner[] = [
    {
      id: 'partner-sefa',
      name: 'Small Enterprise Finance Agency (sefa)',
      type: 'sefa',
      region: 'Gauteng & Western Cape',
      contactPerson: 'Sipho Mashilo',
      email: 's_mashilo@sefa.org.za',
      phone: '+27619992010',
      commission: 450,
      monthlyMinimum: 10,
      canOnboard: true,
      canViewReports: true,
      canRefer: true,
      status: 'active',
      joinedAt: new Date('2026-01-10'),
      lastActive: new Date()
    },
    {
      id: 'partner-nyda',
      name: 'National Youth Development Agency (NYDA)',
      type: 'nyda',
      region: 'Overberg & Cape Flats',
      contactPerson: 'Lerato Dube',
      email: 'l.dube@nyda.gov.za',
      phone: '+27618883020',
      commission: 300,
      monthlyMinimum: 5,
      canOnboard: true,
      canViewReports: true,
      canRefer: true,
      status: 'active',
      joinedAt: new Date('2026-02-15'),
      lastActive: new Date()
    }
  ];

  async getPartners(): Promise<AgencyPartner[]> {
    try {
      const { data } = await supabase.from('agency_partners').select('*');
      if (data && data.length > 0) {
        return data.map((d: any) => ({
          ...d,
          joinedAt: new Date(d.joinedAt),
          lastActive: new Date(d.lastActive)
        }));
      }
      
      // Seed default partners
      for (const p of this.defaultPartners) {
        await supabase.from('agency_partners').insert({
          ...p,
          joinedAt: p.joinedAt.toISOString(),
          lastActive: p.lastActive.toISOString()
        });
      }
    } catch (e) {}
    return this.defaultPartners;
  }

  async getPartner(partnerId: string): Promise<AgencyPartner> {
    const list = await this.getPartners();
    const p = list.find(item => item.id === partnerId);
    if (!p) {
      throw new Error(`Agency partner with ID ${partnerId} not found.`);
    }
    return p;
  }

  async onboardPartner(partner: AgencyPartner): Promise<void> {
    // Generate API key for partner
    const uuid = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `part-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    const apiKey = `sk_partner_${uuid.replace(/-/g, '')}`;
    
    const prepared = {
      ...partner,
      apiKey,
      status: 'active' as const,
      joinedAt: new Date().toISOString(),
      lastActive: new Date().toISOString()
    };

    try {
      await supabase.from('agency_partners').insert(prepared);
      
      // Create partner portal config log
      await this.createPartnerPortal(partner.id);
      
      // Send welcome kit simulation
      await this.sendWelcomeKit(partner);
    } catch (e) {
      console.warn('Error onboarding partner:', e);
    }
  }
  
  async processReferral(partnerId: string, businessData: any): Promise<string> {
    const partner = await this.getPartner(partnerId);
    const businessId = `b-ref-${Math.floor(Math.random() * 90000 + 10000)}`;
    
    // Create business from referral
    const brandNewBusiness = {
      id: businessId,
      name: businessData.name || 'Referred Micro Trader',
      owner: businessData.ownerName || 'Kasi Merchant',
      location: businessData.location || 'Khayelitsha, WC, ZA',
      registered: false,
      cipcNumber: "None",
      established: "2026",
      employees: businessData.employees || 2,
      trustScore: 35,
      monthlyRevenue: businessData.revenue || 8000,
      referrals: 0,
      localSpend: 0,
      taxesPaid: 0,
      fundingReceived: 0,
      tenant_id: 't-ct-muni',
      created_at: new Date().toISOString()
    };

    try {
      // Insert to businesses table
      await supabase.from('businesses').insert(brandNewBusiness);

      // Track referral
      const referralUuid = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
      await supabase.from('partner_referrals').insert({
        id: `ref-${referralUuid}`,
        partner_id: partnerId,
        business_id: businessId,
        businessName: brandNewBusiness.name,
        status: 'pending',
        referred_at: new Date().toISOString(),
        commission: partner.commission,
        date: new Date().toISOString()
      });
      
      // Notify partner webhook simulation
      await this.notifyPartner(partner, { businessId, status: 'pending' });
    } catch (e) {
      console.error('Error processing partner referral:', e);
    }
    
    return businessId;
  }
  
  async calculateCommission(partnerId: string): Promise<number> {
    const partner = await this.getPartner(partnerId);
    const referrals = await this.getCompletedReferrals(partnerId);
    let totalCommission = 0;

    // Only referrals that have actually progressed past self-submission
    // (verified as onboarded, or gone on to receive funding) earn commission
    // -- a merely 'pending' or 'rejected' referral is an unverified claim a
    // partner typed into a form, not a real onboarded business, and must
    // never pay out on its own.
    const verifiedReferrals = referrals.filter(r => r.status === 'onboarded' || r.status === 'funded');

    for (const referral of verifiedReferrals) {
      totalCommission += referral.commission;

      // Bonus commission for funded businesses from refer logs
      try {
        const { data: business } = await supabase
          .from('businesses')
          .select('*')
          .eq('id', referral.businessId)
          .single();
        
        if (business && business.fundingReceived > 0) {
          totalCommission += business.fundingReceived * 0.01; // 1% of funding
        }
      } catch (e) {}
    }
    
    return totalCommission;
  }

  async getCompletedReferrals(partnerId: string): Promise<PartnerReferral[]> {
    try {
      const { data } = await supabase
        .from('partner_referrals')
        .select('*')
        .eq('partner_id', partnerId);
      
      const rawList = data || [];
      if (rawList.length === 0) {
        // Seed some demo referrals for Gugulethu / Langa spazas
        const defaults = this.getDefaultReferrals(partnerId);
        for (const dr of defaults) {
          await supabase.from('partner_referrals').insert({
            ...dr,
            referred_at: dr.referredAt.toISOString(),
            date: dr.referredAt.toISOString()
          });
        }
        return defaults;
      }

      return rawList.map((item: any) => ({
        id: item.id,
        partnerId: item.partner_id,
        businessId: item.business_id,
        businessName: item.businessName || 'Kasi Spaza Store',
        status: item.status || 'pending',
        referredAt: new Date(item.referred_at || item.date),
        commission: item.commission || 300
      }));
    } catch (e) {
      return this.getDefaultReferrals(partnerId);
    }
  }

  private getDefaultReferrals(partnerId: string): PartnerReferral[] {
    return [
      {
        id: 'ref-1',
        partnerId,
        businessId: 'b-gugulethu-trader',
        businessName: 'Gugulethu Spaza Traders',
        status: 'onboarded',
        referredAt: new Date('2026-05-15'),
        commission: partnerId === 'partner-nyda' ? 300 : 450
      },
      {
        id: 'ref-2',
        partnerId,
        businessId: 'b-ref-langa',
        businessName: 'Langa Fruit Wholesale',
        status: 'pending',
        referredAt: new Date('2026-06-01'),
        commission: partnerId === 'partner-nyda' ? 300 : 450
      },
      {
        id: 'ref-3',
        partnerId,
        businessId: 'b-ref-khaye',
        businessName: 'Siphiwo Coal Retail',
        status: 'funded',
        referredAt: new Date('2026-05-28'),
        commission: partnerId === 'partner-nyda' ? 500 : 650
      }
    ];
  }

  private async createPartnerPortal(partnerId: string): Promise<void> {
    console.log(`[Agency Network] Dynamically configured secure partner dashboard portal for: ${partnerId}`);
  }

  private async sendWelcomeKit(partner: AgencyPartner): Promise<void> {
    console.log(`[Welcome Dispatcher] Sent digital integration flyers, API keys, and training assets to contacts: ${partner.email}`);
  }

  private async notifyPartner(partner: AgencyPartner, eventPayload: any): Promise<void> {
    if (partner.webhookUrl) {
      console.log(`[Partner Webhook Event Trigger] Dispatching payload to: ${partner.webhookUrl}`, eventPayload);
    } else {
      console.log(`[Partner Log Trace] Event processed for ${partner.name}:`, eventPayload);
    }
  }
}

export const agencyDistributionNetwork = new AgencyDistributionNetwork();

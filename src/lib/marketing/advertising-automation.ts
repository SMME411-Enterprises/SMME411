export interface BudgetAllocation {
  facebook: number;
  google: number;
  whatsapp: number;
  linkedin: number;
  radio: number;
  total: number;
}

export interface ChannelCampaignResult {
  channel: string;
  impressions: number;
  clicks: number;
  conversions: number;
  cost: number;
}

export interface CampaignResults {
  campaigns: ChannelCampaignResult[];
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  costPerAcquisition: number;
}

export class AdvertisingAutomation {
  // Budget allocation
  async allocateBudget(): Promise<BudgetAllocation> {
    return {
      facebook: 40,
      google: 25,
      whatsapp: 20,
      linkedin: 10,
      radio: 5,
      total: 100,
    };
  }

  // Campaign management
  async runCampaigns(): Promise<CampaignResults> {
    const campaigns = await Promise.all([
      this.runFacebookCampaign(),
      this.runGoogleCampaign(),
      this.runWhatsAppCampaign(),
      this.runLinkedInCampaign(),
      this.runRadioCampaign(),
    ]);

    const totalImpressions = campaigns.reduce((sum, c) => sum + c.impressions, 0);
    const totalClicks = campaigns.reduce((sum, c) => sum + c.clicks, 0);
    const totalConversions = campaigns.reduce((sum, c) => sum + c.conversions, 0);

    return {
      campaigns,
      totalImpressions,
      totalClicks,
      totalConversions,
      costPerAcquisition: this.calculateCPA(campaigns),
    };
  }

  private async runFacebookCampaign(): Promise<ChannelCampaignResult> {
    return { channel: 'Facebook', impressions: 45000, clicks: 1800, conversions: 210, cost: 4000 };
  }
  private async runGoogleCampaign(): Promise<ChannelCampaignResult> {
    return { channel: 'Google', impressions: 22000, clicks: 1400, conversions: 160, cost: 2500 };
  }
  private async runWhatsAppCampaign(): Promise<ChannelCampaignResult> {
    return { channel: 'WhatsApp', impressions: 38000, clicks: 3100, conversions: 380, cost: 2000 };
  }
  private async runLinkedInCampaign(): Promise<ChannelCampaignResult> {
    return { channel: 'LinkedIn', impressions: 8500, clicks: 420, conversions: 45, cost: 1000 };
  }
  private async runRadioCampaign(): Promise<ChannelCampaignResult> {
    return { channel: 'Radio', impressions: 60000, clicks: 800, conversions: 90, cost: 500 };
  }

  private calculateCPA(campaigns: ChannelCampaignResult[]): number {
    const totalCost = campaigns.reduce((sum, c) => sum + c.cost, 0);
    const totalConversions = campaigns.reduce((sum, c) => sum + c.conversions, 0);
    return totalConversions > 0 ? parseFloat((totalCost / totalConversions).toFixed(2)) : 0;
  }
}

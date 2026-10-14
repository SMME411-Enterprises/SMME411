// src/lib/marketing/advertising-automation.ts
//
// runCampaigns() used to claim to have "run" real Facebook/Google/WhatsApp/
// LinkedIn/Radio ad campaigns and return entirely hardcoded impression/
// click/conversion/cost numbers -- no ad-platform API integration exists
// anywhere in this codebase (no Facebook Ads / Google Ads credentials or
// client), so those numbers described campaigns that never ran. Honest
// behavior is reporting that no campaign actually executed, not inventing
// performance metrics real budget decisions could get made against.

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
  status: 'not_configured';
}

export interface CampaignResults {
  campaigns: ChannelCampaignResult[];
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  costPerAcquisition: number;
}

export class AdvertisingAutomation {
  // A recommended starting split -- planning guidance, not a claim that
  // any budget has actually been spent.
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

  // No ad-platform API integration exists yet, so no campaign actually
  // runs -- every channel honestly reports zero activity instead of a
  // fabricated performance number.
  async runCampaigns(): Promise<CampaignResults> {
    const channels = ['Facebook', 'Google', 'WhatsApp', 'LinkedIn', 'Radio'];
    const campaigns: ChannelCampaignResult[] = channels.map((channel) => ({
      channel,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      cost: 0,
      status: 'not_configured',
    }));

    return {
      campaigns,
      totalImpressions: 0,
      totalClicks: 0,
      totalConversions: 0,
      costPerAcquisition: 0,
    };
  }
}

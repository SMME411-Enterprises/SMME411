export interface DailyContentItem {
  type: string;
  content: string;
  channel: string[];
}

export interface DailyContent {
  morning: DailyContentItem;
  afternoon: DailyContentItem;
  evening: DailyContentItem;
}

export interface WeeklyContent {
  founderArticle: string;
  aiAdvice: string;
  grantUpdate: string;
  fundingUpdate: string;
  businessSpotlight: string;
  certificateShowcase: string;
  passportSpotlight: string;
}

export interface CampaignContent {
  headline: string;
  keyMessage: string;
  targetAudience: string;
  channels: string[];
  ctaText: string;
}

export class ContentPipeline {
  // Daily Content Schedule
  async generateDailyContent(): Promise<DailyContent> {
    return {
      morning: {
        type: 'Funding Tip',
        content: await this.generateFundingTip(),
        channel: ['WhatsApp', 'Facebook'],
      },
      afternoon: {
        type: 'Business Tip',
        content: await this.generateBusinessTip(),
        channel: ['WhatsApp', 'Twitter', 'LinkedIn'],
      },
      evening: {
        type: 'Success Story',
        content: await this.generateSuccessStory(),
        channel: ['WhatsApp', 'Facebook', 'Email'],
      },
    };
  }

  // Weekly Content
  async generateWeeklyContent(): Promise<WeeklyContent> {
    return {
      founderArticle: await this.generateFounderArticle(),
      aiAdvice: await this.generateAIAdvice(),
      grantUpdate: await this.generateGrantUpdate(),
      fundingUpdate: await this.generateFundingUpdate(),
      businessSpotlight: await this.generateBusinessSpotlight(),
      certificateShowcase: await this.generateCertificateShowcase(),
      passportSpotlight: await this.generatePassportSpotlight(),
    };
  }

  // Campaign Themes
  async generateCampaignContent(theme: string): Promise<CampaignContent> {
    const themes: Record<string, CampaignContent> = {
      'become-fundable': await this.generateFundableCampaign(),
      'get-verified': await this.generateVerificationCampaign(),
      'build-trust': await this.generateTrustCampaign(),
      'business-passport': await this.generatePassportCampaign(),
      'free-tools': await this.generateFreeToolsCampaign(),
      'digital-identity': await this.generateDigitalIdentityCampaign(),
      'funding-ready': await this.generateFundingReadyCampaign(),
    };
    return themes[theme] || themes['become-fundable'];
  }

  // Helpers
  private async generateFundingTip(): Promise<string> {
    return 'Tip: Keep your CIPC annual returns up to date. Funders verify active registration status first!';
  }
  private async generateBusinessTip(): Promise<string> {
    return 'Tip: Separate business expenses from personal bank accounts to instantly raise your credit readiness.';
  }
  // Content *ideas* below are legitimate template copy (headlines, CTAs --
  // no claim about specific real data), same as CRM's INITIAL_TEMPLATES.
  // These two used to name a specific real-sounding person/business and a
  // specific real-sounding funding total that were never real -- a
  // fabricated success story and a fabricated platform statistic
  // presented as fact, not generic template copy.
  private async generateSuccessStory(): Promise<string> {
    return 'Spotlight: real SMME success stories go here once a verified business opts in to share theirs -- see /business/{slug} on the public directory for real, live examples.';
  }

  private async generateFounderArticle(): Promise<string> { return 'Unlocking Township Enterprise Growth Through Verified Digital Identities'; }
  private async generateAIAdvice(): Promise<string> { return 'How AI automates tax compliance and invoicing for micro-enterprises'; }
  private async generateGrantUpdate(): Promise<string> { return 'SEFA Micro-finance & NYDA Youth Fund round applications opening next week'; }
  private async generateFundingUpdate(): Promise<string> { return 'Check the live funding-unlocked total on the SMME411 homepage -- it updates in real time as loans and investor commitments are confirmed.'; }
  private async generateBusinessSpotlight(): Promise<string> { return 'Business spotlight: feature a real, verified business from the public directory here once one opts in.'; }
  private async generateCertificateShowcase(): Promise<string> { return 'Official Digital Certificate Verification System preview'; }
  private async generatePassportSpotlight(): Promise<string> { return 'Share your Business Passport with 1-click NFC and QR codes'; }

  private async generateFundableCampaign(): Promise<CampaignContent> {
    return {
      headline: 'Turn Your Business Into a Funder Magnet',
      keyMessage: 'Get verified, generate your Business Passport, and access non-repayable grants.',
      targetAudience: 'Informal & Micro SMMEs',
      channels: ['WhatsApp', 'Facebook', 'Radio'],
      ctaText: 'Claim Free Passport',
    };
  }
  private async generateVerificationCampaign(): Promise<CampaignContent> {
    return {
      headline: 'Get Verified in 5 Minutes',
      keyMessage: 'Official CIPC & SARS badge verification for SA entrepreneurs.',
      targetAudience: 'Registered & Unregistered Businesses',
      channels: ['WhatsApp', 'LinkedIn', 'Instagram'],
      ctaText: 'Start Verification',
    };
  }
  private async generateTrustCampaign(): Promise<CampaignContent> {
    return {
      headline: 'Build Unshakeable Business Trust',
      keyMessage: 'Track your real-time Trust Score and unlock corporate supply chains.',
      targetAudience: 'Township Suppliers & Service Providers',
      channels: ['WhatsApp', 'Facebook'],
      ctaText: 'Check My Trust Score',
    };
  }
  private async generatePassportCampaign(): Promise<CampaignContent> {
    return {
      headline: 'Your Digital Business Passport is Ready',
      keyMessage: 'One single digital profile containing all compliance, ratings, and financials.',
      targetAudience: 'All SMME Owners',
      channels: ['WhatsApp', 'Twitter', 'Email'],
      ctaText: 'Share Passport Now',
    };
  }
  private async generateFreeToolsCampaign(): Promise<CampaignContent> {
    return {
      headline: '100% Free Tools for Township Entrepreneurs',
      keyMessage: 'Invoice generator, TaxBee calculator, NFC cards, and AI coach.',
      targetAudience: 'Spaza shops, Tradespeople, Caterers',
      channels: ['WhatsApp', 'Radio'],
      ctaText: 'Access Free Tools',
    };
  }
  private async generateDigitalIdentityCampaign(): Promise<CampaignContent> {
    return {
      headline: 'Secure Your Official Business Digital Identity',
      // No blockchain integration exists anywhere in this codebase -- real
      // verification is a server-side certificate-number lookup against
      // Supabase (see VerifyPage.tsx / /api/verify), not a blockchain claim.
      keyMessage: 'Tamper-proof credentials, instantly verifiable online.',
      targetAudience: 'Established SMMEs & Contractors',
      channels: ['LinkedIn', 'Email'],
      ctaText: 'Get Verified ID',
    };
  }
  private async generateFundingReadyCampaign(): Promise<CampaignContent> {
    return {
      headline: 'Are You Funding Ready?',
      keyMessage: 'Automatic compliance check for grants, debt funding, and equity.',
      targetAudience: 'Growth-stage SMMEs',
      channels: ['WhatsApp', 'Facebook', 'LinkedIn'],
      ctaText: 'Run Funding Audit',
    };
  }
}

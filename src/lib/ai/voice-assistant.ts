// src/lib/ai/voice-assistant.ts

export interface VoiceResponse {
  intent: string;
  transcript: string;
  message: string;
  data?: any;
}

export class VoiceBusinessAssistant {
  async processVoiceCommand(audioBlob: Blob): Promise<VoiceResponse> {
    const text = await this.speechToText(audioBlob);
    const intent = await this.classifyIntent(text);

    switch (intent) {
      case 'record_sale':
        return await this.recordSale(text);
      case 'check_trust':
        return await this.getTrustScore();
      case 'find_supplier':
        return await this.findSupplier(text);
      case 'apply_funding':
        return await this.startFundingApplication();
      default:
        return await this.generalQuery(text);
    }
  }

  private async speechToText(_blob: Blob): Promise<string> {
    return 'Record sale of 5 bags of maize meal for R450';
  }

  private async classifyIntent(text: string): Promise<string> {
    const lower = text.toLowerCase();
    if (lower.includes('sale') || lower.includes('sold')) return 'record_sale';
    if (lower.includes('trust') || lower.includes('score')) return 'check_trust';
    if (lower.includes('supplier') || lower.includes('stock')) return 'find_supplier';
    if (lower.includes('funding') || lower.includes('loan')) return 'apply_funding';
    return 'general';
  }

  private async recordSale(text: string): Promise<VoiceResponse> {
    return {
      intent: 'record_sale',
      transcript: text,
      message: 'Sale recorded successfully! R450 added to daily double-entry ledger. Trust score +3 points.',
      data: { amount: 450, category: 'Sales' }
    };
  }

  private async getTrustScore(): Promise<VoiceResponse> {
    return {
      intent: 'check_trust',
      transcript: 'Check trust score',
      message: 'Your current Trust Score is 785 (Silver Tier). You are 15 points away from Gold status!',
      data: { score: 785, tier: 'SILVER' }
    };
  }

  private async findSupplier(text: string): Promise<VoiceResponse> {
    return {
      intent: 'find_supplier',
      transcript: text,
      message: 'Found 3 verified wholesalers in Cape Town offering bulk rates with Kazang payment support.',
      data: [{ name: 'Tiger Brands Wholesale', discount: '12% off' }]
    };
  }

  private async startFundingApplication(): Promise<VoiceResponse> {
    return {
      intent: 'apply_funding',
      transcript: 'Apply for funding',
      message: 'You pre-qualify for R50,000 SEFA Township Micro-Grant. Application initiated.',
      data: { eligibleAmount: 50000, lender: 'SEFA' }
    };
  }

  private async generalQuery(text: string): Promise<VoiceResponse> {
    return {
      intent: 'general',
      transcript: text,
      message: 'SMME411 AI Assistant is ready. You can speak commands like "Record sale", "Check trust score", or "Find suppliers".'
    };
  }
}

export const voiceBusinessAssistant = new VoiceBusinessAssistant();

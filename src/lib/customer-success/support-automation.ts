export interface SupportRequest {
  id: string;
  userId: string;
  query: string;
  category?: string;
}

export interface SupportResponse {
  requestId: string;
  intent: string;
  answer: string;
  actions: string[];
  confidence: number;
}

export class SupportAutomation {
  // Keyword-based intent routing with canned responses -- not a trained
  // model. `confidence` below is a static per-intent estimate, not
  // computed from any real classifier.
  async handleSupportRequest(request: SupportRequest): Promise<SupportResponse> {
    const intent = await this.classifyIntent(request);
    
    switch (intent) {
      case 'verification':
        return await this.handleVerificationQuery(request);
      case 'funding':
        return await this.handleFundingQuery(request);
      case 'passport':
        return await this.handlePassportQuery(request);
      case 'trust':
        return await this.handleTrustQuery(request);
      case 'certificate':
        return await this.handleCertificateQuery(request);
      case 'general':
      default:
        return await this.handleGeneralQuery(request);
    }
  }

  // Knowledge base management
  async updateKnowledgeBase(): Promise<void> {
    const articles = await this.getTopQuestions();
    for (const article of articles) {
      await this.createHelpArticle(article);
    }
  }

  private async classifyIntent(request: SupportRequest): Promise<string> {
    const q = request.query.toLowerCase();
    if (q.includes('verify') || q.includes('cipc') || q.includes('sars')) return 'verification';
    if (q.includes('fund') || q.includes('grant') || q.includes('money')) return 'funding';
    if (q.includes('passport') || q.includes('qr') || q.includes('nfc')) return 'passport';
    if (q.includes('score') || q.includes('trust')) return 'trust';
    if (q.includes('certif')) return 'certificate';
    return 'general';
  }

  private async handleVerificationQuery(request: SupportRequest): Promise<SupportResponse> {
    return {
      requestId: request.id,
      intent: 'verification',
      answer: 'CIPC and SARS verification can be initiated in 1-click under Compliance. Ensure your registration number is entered accurately.',
      actions: ['Go to Compliance Audit', 'Re-sync CIPC Status'],
      confidence: 0.96,
    };
  }

  private async handleFundingQuery(request: SupportRequest): Promise<SupportResponse> {
    return {
      requestId: request.id,
      intent: 'funding',
      answer: 'Check your Funding Hub to see which grant programs your business currently qualifies for based on your actual profile. Generate your Business Passport to auto-fill applications.',
      actions: ['View Grant Matches', 'Generate Business Passport'],
      confidence: 0.94,
    };
  }

  private async handlePassportQuery(request: SupportRequest): Promise<SupportResponse> {
    return {
      requestId: request.id,
      intent: 'passport',
      answer: 'Your Business Passport aggregates your Trust Score, CIPC verification, and financial history into a single shareable link or NFC card.',
      actions: ['Share Passport QR', 'Request Physical NFC Card'],
      confidence: 0.98,
    };
  }

  private async handleTrustQuery(request: SupportRequest): Promise<SupportResponse> {
    return {
      requestId: request.id,
      intent: 'trust',
      answer: 'Your SMME Trust Score increases as you add tax compliance proof, customer reviews, and complete transaction histories.',
      actions: ['View Trust Breakdown', 'Upload Tax Compliance Pin'],
      confidence: 0.95,
    };
  }

  private async handleCertificateQuery(request: SupportRequest): Promise<SupportResponse> {
    return {
      requestId: request.id,
      intent: 'certificate',
      answer: 'Verified SMME Digital Certificates are cryptographic proofs of your business standing, verifiable via the public Verify page.',
      actions: ['Download Certificate PDF', 'Verify Certificate ID'],
      confidence: 0.97,
    };
  }

  private async handleGeneralQuery(request: SupportRequest): Promise<SupportResponse> {
    return {
      requestId: request.id,
      intent: 'general',
      answer: 'SMME OS provides full business operations tools including invoicing, POS, TaxBee, and AI business coaching.',
      actions: ['Talk to AI Advisor', 'Browse All Modules'],
      confidence: 0.90,
    };
  }

  private async getTopQuestions(): Promise<string[]> {
    return [
      'How do I connect my bank account for instant verification?',
      'How long does CIPC verification take?',
      'Can informal businesses without CIPC registration get a Business Passport?',
    ];
  }

  private async createHelpArticle(_title: string): Promise<void> {
    /* help article created */
  }
}

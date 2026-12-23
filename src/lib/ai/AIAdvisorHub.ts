import { FUNDING_READY_SCORE, TRUST_SCORE_BASELINE, isFundingReady } from '../score/trustScale';

/**
 * AI Advisor Hub - Orchestrates personalized guidance checklists, Trust Scores calibrations,
 * and next-step actions matching specific South African Township development frameworks.
 */

export type AdvisorType =
  | 'funding'
  | 'compliance'
  | 'procurement'
  | 'growth'
  | 'health'
  | 'grant'
  | 'research';

export interface ActionItem {
  text: string;
  link: string;
}

export interface Resource {
  title: string;
  url: string;
}

export interface AdvisorResponse {
  recommendation: string;
  // A real, computed match strength (how far the business's actual trust
  // score sits from the relevant threshold for this advisor), not a
  // fabricated constant -- undefined where no scoring input exists for
  // this advisor type, rather than a made-up number with false precision.
  confidence?: number;
  reasoning: string[];
  actionItems: ActionItem[];
  resources: Resource[];
  // Same recommendation/reasoning/actionItems above, reformatted as a
  // "thinking mode" style walkthrough (step-by-step reasoning, then the
  // conclusion, then next steps). This is NOT a separate model call --
  // every advisor method here is deterministic/rule-based (no Gemini
  // call exists in this file; GEMINI_API_KEY isn't available client-side
  // anyway), so there's no real "system prompt" to attach. This just
  // presents the already-real reasoning this class already computed in
  // the step-by-step format, instead of inventing a parallel LLM path
  // for text that's already correct and already real.
  thinkingModeText: string;
}

// Converts a trust-score distance from a threshold into a 0-100 "how
// strongly does this apply" match strength -- the closer to (or further
// past) the threshold, the stronger the match, clamped to a sane range.
// This replaces the fixed confidence constants (96, 98, 100, etc.) that
// used to be hardcoded per branch regardless of the actual score.
function matchStrengthFromThreshold(score: number, threshold: number, spread = 200): number {
  const distance = score - threshold;
  const raw = 50 + (distance / spread) * 50;
  return Math.round(Math.max(55, Math.min(99, raw)));
}

export class AIAdvisorHub {

  // trustScore is the caller's real, backend-persisted businesses.trust_score
  // (see src/components/ai/AIAdvisorDashboard.tsx) -- this used to read a
  // 'smme411_trust_score' localStorage shadow value that POSEngine.ts
  // bumped independently of (and silently diverging from) the real score,
  // so the advice shown here could reference a different trust score than
  // the one displayed everywhere else in the app.
  //
  // cashInHand/walletBalance used to be read from a local-only
  // 'smme411_cash_drawer_v1'/'smme411_wallet_balance_v1' localStorage
  // shadow for the same reason -- now that backend/routes/wallet.js is
  // the real, synced source of truth (468_wallet_and_pos_sync.sql), the
  // caller passes the real current values (AIAdvisorDashboard.tsx fetches
  // them via walletEngine.getWallet()/getCashDrawerBalance()) instead of
  // this reaching into a stale local shadow itself.
  public async getAdvice(
    advisorType: AdvisorType,
    trustScore: number = TRUST_SCORE_BASELINE,
    walletBalance: number = 0,
    cashInHand: number = 0
  ): Promise<AdvisorResponse> {
    const score = trustScore;
    let response: Omit<AdvisorResponse, 'thinkingModeText'>;

    switch (advisorType) {
      case 'funding':
        response = this.fundingAdvisor(score, walletBalance);
        break;
      case 'compliance':
        response = this.complianceAdvisor(score);
        break;
      case 'procurement':
        response = this.procurementAdvisor();
        break;
      case 'growth':
        response = this.growthAdvisor(score);
        break;
      case 'health':
        response = this.healthAdvisor(cashInHand);
        break;
      case 'grant':
        response = this.grantAdvisor();
        break;
      case 'research':
        response = this.researchAdvisor();
        break;
      default:
        throw new Error(`Unknown advisor type: ${advisorType}`);
    }

    return { ...response, thinkingModeText: this.formatThinkingMode(response) };
  }

  // Formats this method's own already-real reasoning/recommendation/
  // actionItems as a step-by-step walkthrough (reasoning -> conclusion ->
  // recommendation), the same three-part shape a "thinking mode" system
  // prompt would ask a model to produce -- built here from real computed
  // data instead, since no model call is involved in this class.
  private formatThinkingMode(response: Omit<AdvisorResponse, 'thinkingModeText'>): string {
    const steps = response.reasoning.map(r => `  \u2192 ${r}`).join('\n');
    const nextSteps = response.actionItems.map(a => `  \u2022 ${a.text}`).join('\n');
    return [
      `\uD83D\uDCAD Reasoning:\n${steps}`,
      `\u2705 Conclusion: ${response.recommendation}`,
      nextSteps ? `\uD83D\uDCCB Recommendation:\n${nextSteps}` : null
    ].filter(Boolean).join('\n\n');
  }

  private fundingAdvisor(score: number, walletBalance: number): Omit<AdvisorResponse, 'thinkingModeText'> {
    if (!isFundingReady(score)) {
      return {
        recommendation: `Gain ${FUNDING_READY_SCORE - score} more Trust Score points to become funding-ready and unlock micro-capital options.`,
        confidence: matchStrengthFromThreshold(score, FUNDING_READY_SCORE),
        reasoning: [
          `Your active Trust Score index is currently ${score} (Requires ${FUNDING_READY_SCORE}+ for institutional funding matchers)`,
          'A missing SARS tax clearance or CIPC status is one of the most common reasons funding applications stall',
          'Closing that gap typically unlocks access to short-term cooperative credit lines'
        ],
        actionItems: [
          { text: 'Verify CIPC Enterprise filings', link: 'compliance' },
          { text: 'Enable SMS customer opt-in broadcasts', link: 'whatsapp' },
          { text: 'Settle outstanding wholesale supplier quotes', link: 'procure' }
        ],
        resources: [
          { title: 'Sefa Spaza Support Scheme guide (PDF)', url: 'https://www.sefa.org.za' },
          { title: 'Understanding trust scoring matrixes', url: '#' }
        ]
      };
    }

    return {
      recommendation: `Your Trust Score of ${score} meets common microloan thresholds -- explore SEFA and similar funding routes.`,
      confidence: matchStrengthFromThreshold(score, FUNDING_READY_SCORE),
      reasoning: [
        `Trust score ${score} exceeds the common funding-ready baseline of ${FUNDING_READY_SCORE}`,
        `Wallet activity suggests recurring cashflow (Current: R${walletBalance.toLocaleString()})`,
        'Keep CIPC & SARS filings current to maintain eligibility'
      ],
      actionItems: [
        { text: 'Draft SMME411 Funding Passport', link: 'passport' },
        { text: 'Apply for SEFA Low-Interest Spaza Support', link: 'funder' },
        { text: 'Request competitive credit quotes', link: 'funder' }
      ],
      resources: [
        { title: 'SEFA Microloan application handbook', url: '#' },
        { title: 'Optimizing your debt-to-income as a spaza cooperative', url: '#' }
      ]
    };
  }

  private complianceAdvisor(score: number): Omit<AdvisorResponse, 'thinkingModeText'> {
    const threshold = 550;
    if (score < threshold) {
      return {
        recommendation: 'Priority: Start CIPC incorporation & municipal trading permits to secure lawful status.',
        confidence: matchStrengthFromThreshold(score, threshold),
        reasoning: [
          'Municipal ward officers can penalize unregistered physical Spaza containers',
          'Informal structures often lack access to bulk cash & carry supplier tax exemptions',
          'Registering is one of the fastest ways to raise your Trust Score'
        ],
        actionItems: [
          { text: 'Launch CIPC automated registration pipeline', link: 'compliance' },
          { text: 'Draft Municipal Informal Trading Permits application', link: 'compliance' }
        ],
        resources: [
          { title: 'Gauteng Economic Development Informal sector support guide', url: '#' },
          { title: 'Municipal trading permit criteria breakdown', url: '#' }
        ]
      };
    }

    return {
      recommendation: 'Your Trust Score reflects a well-compliant profile -- keep your filings current to maintain it.',
      confidence: matchStrengthFromThreshold(score, threshold),
      reasoning: [
        'A score at this level typically indicates CIPC registration and active tax filings are in good standing',
        'Review your own Compliance tab for your exact CIPC/SARS/permit status',
        'Annual renewals are the most common way this status lapses'
      ],
      actionItems: [
        { text: 'Download CIPC registration certificate', link: 'compliance' },
        { text: 'Set reminders for annual file renewals', link: 'compliance' }
      ],
      resources: [
        { title: 'SARS Tax Compliance requirements for small firms', url: '#' }
      ]
    };
  }

  private procurementAdvisor(): Omit<AdvisorResponse, 'thinkingModeText'> {
    return {
      recommendation: 'Consolidate stock orders using collective pools to access better wholesale pricing.',
      reasoning: [
        'Buying single sacks or cases from secondary distributors usually costs more per unit than bulk wholesale',
        'Pooling orders with nearby Spazas lets a group collectively demand tier-1 wholesale pricing',
        'Some bulk wholesalers offer free delivery to verified cooperative pools above a minimum order size'
      ],
      actionItems: [
        { text: 'Explore local SMME411 bulk buying pools', link: 'procure' },
        { text: 'Query wholesale quotes from your regional suppliers', link: 'procure' }
      ],
      resources: [
        { title: 'A practical guide to Spaza co-op bargaining power', url: '#' }
      ]
    };
  }

  private growthAdvisor(_score: number): Omit<AdvisorResponse, 'thinkingModeText'> {
    return {
      recommendation: 'Enable WhatsApp customer receipts and bulk broadcasts to drive a subscription loop.',
      reasoning: [
        'WhatsApp is widely used for everyday business communication in South African townships',
        'Automating order confirmations builds consumer confidence without extra manual work',
        'Broadcast lists for daily specials are a low-cost way to drive repeat visits'
      ],
      actionItems: [
        { text: 'Activate WhatsApp marketing engine', link: 'whatsapp' },
        { text: 'Create daily specials broadcast list', link: 'whatsapp' }
      ],
      resources: [
        { title: 'WhatsApp Business API onboarding toolkit', url: '#' }
      ]
    };
  }

  private healthAdvisor(cashIn: number): Omit<AdvisorResponse, 'thinkingModeText'> {
    return {
      recommendation: 'Perform daily cash register reconciliations to isolate slippages and coordinate sales audits.',
      reasoning: [
        `You have R${cashIn.toLocaleString()} in physical drawer currency (local estimate)`,
        'Informal drawer handling without digital tickets makes small shortages hard to trace',
        'Matching physical counts with your real ledger (Bookkeeping tab) builds genuine financial records for grant applications'
      ],
      actionItems: [
        { text: 'Review outstanding ledger entries', link: 'ledger' },
        { text: 'Post today\'s sales and expenses to your real ledger', link: 'ledger' }
      ],
      resources: [
        { title: 'SMME cashflow handling controls SOP', url: '#' }
      ]
    };
  }

  private grantAdvisor(): Omit<AdvisorResponse, 'thinkingModeText'> {
    return {
      recommendation: 'Explore the National Youth Development Agency (NYDA) or similar Township Revitalisation Grants.',
      reasoning: [
        'Several non-refundable grants target spaza traders in specific age brackets -- check current eligibility directly with the agency',
        'Most require certified ID, proof of address, and a business bank account or wallet statement',
        'Your real SMME411 ledger entries can support financial-proof requirements for grant applications'
      ],
      actionItems: [
        { text: 'Review your real ledger for a financial summary', link: 'ledger' },
        { text: 'Draft NYDA capital application draft', link: 'funder' }
      ],
      resources: [
        { title: 'NYDA Grant program eligibility prerequisites', url: '#' },
        { title: 'Department of Small Business Development Township funding calendar', url: '#' }
      ]
    };
  }

  private researchAdvisor(): Omit<AdvisorResponse, 'thinkingModeText'> {
    return {
      recommendation: 'Use the AI Coach chat below to query real-time market data, fact-check policies, and cite recent economic news.',
      reasoning: [
        'Google Search Grounding allows the chat below to access real-time events, SARS/CIPC updates, and local market trends',
        'Useful for checking regional wholesale price shifts, fuel hikes, or youth grant announcements',
        'Fact-check any business concept, contract term, or government development funding news instantly'
      ],
      actionItems: [
        { text: 'Fact-Check Regulatory Requirements', link: 'compliance' },
        { text: 'Research Current Wholesaler Pricing', link: 'procure' }
      ],
      resources: [
        { title: 'Google Search Grounding Overview & Trust Guidelines', url: 'https://ai.google.dev' },
        { title: 'SARS Official Tax Rates & Tables Calendar', url: 'https://www.sars.gov.za' }
      ]
    };
  }
}

export const aiAdvisorHub = new AIAdvisorHub();

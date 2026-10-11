import { safeStorage as localStorage } from '../safeStorage';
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
  confidence: number;
  reasoning: string[];
  actionItems: ActionItem[];
  resources: Resource[];
}

export class AIAdvisorHub {
  
  // trustScore is the caller's real, backend-persisted businesses.trust_score
  // (see src/components/ai/AIAdvisorDashboard.tsx) -- this used to read a
  // 'smme411_trust_score' localStorage shadow value that POSEngine.ts
  // bumped independently of (and silently diverging from) the real score,
  // so the advice shown here could reference a different trust score than
  // the one displayed everywhere else in the app.
  public async getAdvice(advisorType: AdvisorType, trustScore: number = TRUST_SCORE_BASELINE): Promise<AdvisorResponse> {
    const score = trustScore;
    // cashInHand/walletBalance remain local-only convenience values (no
    // real backend cash-drawer/wallet ledger exists to source them from
    // yet) -- out of scope for this fix, which is specifically about the
    // trust score shadow diverging from the real one.
    const cashInHand = parseFloat(localStorage.getItem('smme411_cash_drawer_v1') || '1480');
    const walletBalance = parseFloat(localStorage.getItem('smme411_wallet_balance_v1') || '7850');
    
    switch (advisorType) {
      case 'funding':
        return this.fundingAdvisor(score, walletBalance);
      case 'compliance':
        return this.complianceAdvisor(score);
      case 'procurement':
        return this.procurementAdvisor();
      case 'growth':
        return this.growthAdvisor(score);
      case 'health':
        return this.healthAdvisor(cashInHand);
      case 'grant':
        return this.grantAdvisor();
      case 'research':
        return this.researchAdvisor();
      default:
        throw new Error(`Unknown advisor type: ${advisorType}`);
    }
  }

  private fundingAdvisor(score: number, walletBalance: number): AdvisorResponse {
    if (!isFundingReady(score)) {
      return {
        recommendation: `Gain ${FUNDING_READY_SCORE - score} more Trust Score points to become funding-ready and unlock micro-capital options.`,
        confidence: 96,
        reasoning: [
          `Your active Trust Score index is currently ${score} (Requires ${FUNDING_READY_SCORE}+ for institutional funding matchers)`,
          'Failing to submit active SARS tax clearance or CIPC status drops qualification potential by 40%',
          'Once index stabilizes, you qualify for R25,000 in short-term cooperative credit lines.'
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
      recommendation: `Congratulations! Your excellent score of ${score} qualifies your business for up to R75,000 SEFA microloans.`,
      confidence: 90,
      reasoning: [
        `Trust score ${score} exceeds the prime credit baseline`,
        `Wallet activities indicates healthy, recurring cashflow velocity (Current: R${walletBalance.toLocaleString()})`,
        'All standard CIPC & SARS filing requirements are validated'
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

  private complianceAdvisor(score: number): AdvisorResponse {
    if (score < 550) {
      return {
        recommendation: 'Priority: Start CIPC incorporation & municipal trading permits to secure lawful status.',
        confidence: 98,
        reasoning: [
          'Municipal ward officers can penalize unregistered physical Spaza containers',
          'Informal structures lack access to bulk cash & carry supplier tax exemptions',
          'Registering secures 80 immediate points toward your Trust Score passport'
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
      recommendation: 'Your SMME is fully registered and licensed! Maintain high score with continuous compliance.',
      confidence: 100,
      reasoning: [
        'CIPC registration is ACTIVE and verified',
        'Municipal informal trading permit is submitted & valid',
        'Tax clearance threshold currently optimized'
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

  private procurementAdvisor(): AdvisorResponse {
    return {
      recommendation: 'Consolidate stock orders using collective pools to shave up to 14% on core groceries.',
      confidence: 88,
      reasoning: [
        'Buying individual sacks of Albany bread or Selati Sugar leaks margin to local intermediate distributors',
        'Consolidated collective pools let 5 township Spazas demand tier-1 wholesale pricing',
        'Jumbo Cash & Carry offers free delivery to verified cooperative pools'
      ],
      actionItems: [
        { text: 'Explore local SMME411 bulk buying pools', link: 'procure' },
        { text: 'Query wholesale quotes from Jumbo/Metro', link: 'procure' }
      ],
      resources: [
        { title: 'A practical guide to Spaza co-op bargaining power', url: '#' }
      ]
    };
  }

  private growthAdvisor(score: number): AdvisorResponse {
    return {
      recommendation: 'Enable WhatsApp customer receipts and bulk broadcasts to drive a subscription loop.',
      confidence: 90,
      reasoning: [
        '92% of ward residents interact with businesses via active WhatsApp packages daily',
        'Automating order confirmations builds massive local consumer confidence',
        'WhatsApp marketing drives a repeat purchase rate uplift of 18%'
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

  private healthAdvisor(cashIn: number): AdvisorResponse {
    return {
      recommendation: 'Perform daily cash register reconciliations to isolate slippages and coordinate sales audits.',
      confidence: 92,
      reasoning: [
        `You have R${cashIn.toLocaleString()} in physical drawer currency`,
        'Informal drawer handling without POS tickets leaks up to R300 per week to unrecorded shortages',
        'Consistently matching physical counts with digital logs builds authentic ledger integrity for development grants'
      ],
      actionItems: [
        { text: 'Purge outstanding order caches', link: 'ledger' },
        { text: 'Trigger instant financial statement sync', link: 'ledger' }
      ],
      resources: [
        { title: 'SMME cashflow handling controls SOP', url: '#' }
      ]
    };
  }

  private grantAdvisor(): AdvisorResponse {
    return {
      recommendation: 'Apply for the National Youth Development Agency (NYDA) or Township Revitalisation Grants.',
      confidence: 85,
      reasoning: [
        'Non-refundable grants are available for spaza traders aged between 18 and 35',
        'Requires certified ID, proof of address, and an active business bank account or wallet statement',
        'SMME411 system ledgers are approved formats for NYDA financial proof audits'
      ],
      actionItems: [
        { text: 'Generate audited financial statement pdf', link: 'ledger' },
        { text: 'Draft NYDA capital application draft', link: 'funder' }
      ],
      resources: [
        { title: 'NYDA Grant program eligibility prerequisites', url: '#' },
        { title: 'Department of Small Business Development Township funding calendar', url: '#' }
      ]
    };
  }

  private researchAdvisor(): AdvisorResponse {
    return {
      recommendation: 'Use Coach Sipho to query real-time market data, fact-check policies, and cite recent economic news.',
      confidence: 99,
      reasoning: [
        'Google Search Grounding allows access to real-time events, SARS/CIPC updates, and local market trends.',
        'Perfect for checking regional spaza wholesale shifts, fuel hikes, or youth grant announcements.',
        'Fact-check any business concept, contract term, or government development funding news instantly.'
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

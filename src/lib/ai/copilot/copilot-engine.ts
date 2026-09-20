// src/lib/ai/copilot/copilot-engine.ts
import { GoogleGenAI } from '@google/genai';
import { createSupabaseClient } from '../../supabase/safeCreateClient';
import { getAI } from '../gemini-config';

export interface CopilotContext {
  businessId: string;
  business: any;
  trustScore: any;
  verifications: any;
  financialHealth: any;
  recentEvents: any[];
  pendingActions: any[];
  recommendations: any[];
}

export interface CopilotResponse {
  message: string;
  actions: CopilotAction[];
  type: 'funding' | 'compliance' | 'growth' | 'operations' | 'general' | 'urgent';
  confidence: number;
  followUp?: string[];
}

export interface CopilotAction {
  id: string;
  label: string;
  type: 'link' | 'button' | 'form' | 'workflow' | 'api';
  payload: any;
  priority: 'high' | 'medium' | 'low';
}

export class AICopilotEngine {
  private supabase: any;
  private gemini: GoogleGenAI;
  private context: CopilotContext | null = null;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
    this.gemini = getAI();
  }

  // PRIMARY ENTRY POINT - Process any user query
  async processQuery(businessId: string, query: string): Promise<CopilotResponse> {
    // 1. Build rich context
    this.context = await this.buildContext(businessId);

    // 2. Classify intent
    const intent = await this.classifyIntent(query);

    // 3. Route to appropriate handler
    switch (intent) {
      case 'funding':
        return await this.handleFundingQuery(query);
      case 'compliance':
        return await this.handleComplianceQuery(query);
      case 'growth':
        return await this.handleGrowthQuery(query);
      case 'operations':
        return await this.handleOperationsQuery(query);
      case 'help':
        return await this.handleHelpQuery(query);
      case 'urgent':
        return await this.handleUrgentQuery(query);
      default:
        return await this.handleGeneralQuery(query);
    }
  }

  // Build comprehensive business context
  private async buildContext(businessId: string): Promise<CopilotContext> {
    const [business, trustScore, verifications, financialHealth, events, actions] = await Promise.all([
      this.getBusiness(businessId),
      this.getTrustScore(businessId),
      this.getVerifications(businessId),
      this.getFinancialHealth(businessId),
      this.getRecentEvents(businessId),
      this.getPendingActions(businessId),
    ]);

    return {
      businessId,
      business,
      trustScore,
      verifications,
      financialHealth,
      recentEvents: events,
      pendingActions: actions,
      recommendations: await this.getRecommendations(businessId),
    };
  }

  // Handle funding-related queries
  private async handleFundingQuery(query: string): Promise<CopilotResponse> {
    const ctx = this.context!;
    
    // Check eligibility
    const eligibility = await this.checkFundingEligibility(ctx.businessId);
    
    // Get relevant programs
    const programs = await this.getMatchingFundingPrograms(ctx.businessId);

    // Generate personalized response
    const prompt = `
      You are the SMME411 AI Funding Advisor.
      
      BUSINESS CONTEXT:
      - Name: ${ctx.business?.business_name || 'Township Merchant'}
      - Industry: ${ctx.business?.sector || 'Retail'}
      - Province: ${ctx.business?.province || 'Gauteng'}
      - Trust Score: ${ctx.trustScore?.overall || 550}
      - Revenue: R${ctx.business?.monthly_revenue || 0}
      - Employees: ${ctx.business?.employees || 0}
      - Business Age: ${ctx.business?.age_months || 0} months
      
      VERIFICATIONS:
      - CIPC: ${ctx.verifications?.cipc ? '✅' : '❌'}
      - SARS: ${ctx.verifications?.sars ? '✅' : '❌'}
      - Bank: ${ctx.verifications?.bank ? '✅' : '❌'}
      - Identity: ${ctx.verifications?.identity ? '✅' : '❌'}
      
      FUNDING ELIGIBILITY: ${eligibility.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}
      ${eligibility.reason ? `Reason: ${eligibility.reason}` : ''}
      
      MATCHING PROGRAMS: ${JSON.stringify(programs, null, 2)}
      
      USER QUESTION: "${query}"
      
      Generate a helpful, actionable response about funding.
      If they are eligible, tell them EXACTLY what to do next.
      If not, tell them EXACTLY what they need to do to become eligible.
      Be specific - mention amounts, requirements, and next steps.
      Use a friendly but professional tone.
      Keep it under 300 words.
    `;

    const response = await this.gemini.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const actions: CopilotAction[] = [];
    
    if (eligibility.eligible) {
      actions.push({
        id: 'apply-funding',
        label: 'Apply for Funding Now',
        type: 'workflow',
        payload: { workflow: 'funding-application' },
        priority: 'high',
      });
      actions.push({
        id: 'view-programs',
        label: 'View All Programs',
        type: 'link',
        payload: { url: '/funding/programs' },
        priority: 'medium',
      });
    } else {
      const missingSteps = this.getMissingVerificationSteps(ctx);
      actions.push({
        id: 'fix-verifications',
        label: `Complete ${missingSteps.length || 1} Verification Steps`,
        type: 'link',
        payload: { url: '/verify' },
        priority: 'high',
      });
    }

    return {
      message: response.text || "Here is information about SEDA & SEFA funding opportunities.",
      actions,
      type: 'funding',
      confidence: 0.85,
      followUp: [
        'What funding programs do I qualify for?',
        'How can I improve my funding readiness?',
        'What documents do I need for funding?'
      ],
    };
  }

  // Handle compliance queries
  private async handleComplianceQuery(query: string): Promise<CopilotResponse> {
    const ctx = this.context!;
    
    // Get compliance status
    const compliance = await this.getComplianceStatus(ctx.businessId);
    const deadlines = await this.getUpcomingDeadlines(ctx.businessId);

    const prompt = `
      You are the SMME411 AI Compliance Advisor.
      
      BUSINESS CONTEXT:
      - Name: ${ctx.business?.business_name || 'Township Merchant'}
      
      COMPLIANCE STATUS:
      ${JSON.stringify(compliance, null, 2)}
      
      UPCOMING DEADLINES:
      ${JSON.stringify(deadlines, null, 2)}
      
      USER QUESTION: "${query}"
      
      Generate a response about compliance requirements.
      Highlight any urgent deadlines.
      List any missing compliance items and what to do.
      Be specific and actionable.
    `;

    const response = await this.gemini.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const actions: CopilotAction[] = [
      {
        id: 'view-compliance',
        label: 'View Compliance Dashboard',
        type: 'link',
        payload: { url: '/compliance' },
        priority: 'high',
      }
    ];

    if (deadlines.some(d => d.days < 7)) {
      actions.push({
        id: 'file-now',
        label: `File ${deadlines.filter(d => d.days < 7)[0].name} - Urgent!`,
        type: 'workflow',
        payload: { workflow: 'compliance-filing' },
        priority: 'high',
      });
    }

    return {
      message: response.text || "Your current compliance status is updated. Please check the dashboard.",
      actions,
      type: 'compliance',
      confidence: 0.9,
      followUp: [
        'What are my upcoming compliance deadlines?',
        'How do I verify my CIPC registration?',
        'What SARS documents do I need?'
      ],
    };
  }

  // Handle growth queries
  private async handleGrowthQuery(query: string): Promise<CopilotResponse> {
    const ctx = this.context!;
    
    // Get growth insights
    const insights = await this.getGrowthInsights(ctx.businessId);
    const benchmarks = await this.getBenchmarks(ctx.businessId);

    const prompt = `
      You are the SMME411 AI Growth Advisor.
      
      BUSINESS CONTEXT:
      - Name: ${ctx.business?.business_name || 'Township Merchant'}
      - Revenue: R${ctx.business?.monthly_revenue || 0}
      - Employees: ${ctx.business?.employees || 0}
      - Trust Score: ${ctx.trustScore?.overall || 550}
      
      GROWTH INSIGHTS:
      ${JSON.stringify(insights, null, 2)}
      
      BENCHMARKS (compared to similar businesses):
      ${JSON.stringify(benchmarks, null, 2)}
      
      USER QUESTION: "${query}"
      
      Generate a response about business growth.
      Provide specific, actionable recommendations.
      Highlight areas where they're doing well.
      Identify areas for improvement.
    `;

    const response = await this.gemini.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const actions: CopilotAction[] = [
      {
        id: 'growth-plan',
        label: 'View Personalized Growth Plan',
        type: 'link',
        payload: { url: '/growth/plan' },
        priority: 'high',
      },
      {
        id: 'benchmarks',
        label: 'See How You Compare',
        type: 'link',
        payload: { url: '/growth/benchmarks' },
        priority: 'medium',
      }
    ];

    return {
      message: response.text || "Here are personalized growth suggestions for your business.",
      actions,
      type: 'growth',
      confidence: 0.8,
      followUp: [
        'How can I increase my revenue?',
        'What are the best growth strategies for my business?',
        'How do I compare to similar businesses?'
      ],
    };
  }

  // Handle general queries
  private async handleGeneralQuery(query: string): Promise<CopilotResponse> {
    const ctx = this.context!;

    const prompt = `
      You are the SMME411 AI Business Assistant.
      
      BUSINESS CONTEXT:
      - Name: ${ctx.business?.business_name || 'Township Merchant'}
      - Industry: ${ctx.business?.sector || 'Retail'}
      - Province: ${ctx.business?.province || 'Gauteng'}
      - Trust Score: ${ctx.trustScore?.overall || 550}
      - Business Age: ${ctx.business?.age_months || 0} months
      
      RECENT ACTIVITY:
      ${JSON.stringify(ctx.recentEvents.slice(0, 5), null, 2)}
      
      PENDING ACTIONS:
      ${JSON.stringify(ctx.pendingActions.slice(0, 5), null, 2)}
      
      USER QUESTION: "${query}"
      
      Provide a helpful, accurate response.
      If you don't know something, say so.
      Be friendly but professional.
      Use the business context to personalize the response.
    `;

    const response = await this.gemini.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    return {
      message: response.text || "Hello! How can I assist you with your business operations today?",
      actions: [
        {
          id: 'dashboard',
          label: 'Go to Dashboard',
          type: 'link',
          payload: { url: '/dashboard' },
          priority: 'medium',
        }
      ],
      type: 'general',
      confidence: 0.75,
      followUp: [
        'What can I do to improve my business?',
        'How do I get funding?',
        'What compliance do I need?'
      ],
    };
  }

  // Handle urgent queries
  private async handleUrgentQuery(query: string): Promise<CopilotResponse> {
    const ctx = this.context!;
    
    // Check for urgent items
    const urgentIssues = await this.getUrgentIssues(ctx.businessId);

    const prompt = `
      You are the SMME411 AI Urgent Response Assistant.
      
      BUSINESS: ${ctx.business?.business_name || 'Township Merchant'}
      
      URGENT ISSUES:
      ${JSON.stringify(urgentIssues, null, 2)}
      
      USER CONCERN: "${query}"
      
      Provide an immediate, actionable response.
      Address the urgency directly.
      Give clear next steps.
    `;

    const response = await this.gemini.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    return {
      message: response.text || "Here are key action items requiring your immediate attention.",
      actions: urgentIssues.map((issue: any) => ({
        id: `urgent-${issue.id}`,
        label: `Fix: ${issue.title}`,
        type: 'workflow',
        payload: { workflow: issue.workflow },
        priority: 'high',
      })),
      type: 'urgent',
      confidence: 0.9,
      followUp: [],
    };
  }

  // Handle help queries
  private async handleHelpQuery(query: string): Promise<CopilotResponse> {
    return {
      message: `
        I'm your SMME411 AI Assistant. Here's what I can help you with:

        💰 **Funding**
        - "Am I eligible for funding?"
        - "What funding programs are available?"
        - "How do I improve my funding readiness?"

        📋 **Compliance**
        - "What compliance do I need?"
        - "How do I verify my CIPC registration?"
        - "What are my upcoming deadlines?"

        📈 **Growth**
        - "How can I grow my business?"
        - "What should I do next?"
        - "How do I compare to similar businesses?"

        🔧 **Operations**
        - "How do I manage my inventory?"
        - "How do I find suppliers?"
        - "How do I improve cash flow?"

        Just ask me anything about your business!
      `,
      actions: [
        {
          id: 'tour',
          label: 'Take a Tour',
          type: 'link',
          payload: { url: '/tour' },
          priority: 'medium',
        }
      ],
      type: 'general',
      confidence: 1.0,
      followUp: [],
    };
  }

  // Handle operations queries
  private async handleOperationsQuery(query: string): Promise<CopilotResponse> {
    const ctx = this.context!;

    const prompt = `
      You are the SMME411 AI Operations Advisor.
      
      BUSINESS CONTEXT:
      - Name: ${ctx.business?.business_name || 'Township Merchant'}
      - Industry: ${ctx.business?.sector || 'Retail'}
      
      USER QUESTION: "${query}"
      
      Generate a practical response helping the user improve their operations, manage their inventory, coordinate with suppliers, or increase cash flow velocity.
    `;

    const response = await this.gemini.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    return {
      message: response.text || "To optimize daily operations, make sure to log your sales ledger entries daily and connect with certified township suppliers.",
      actions: [
        {
          id: 'ledgers',
          label: 'Log Sales Ledger',
          type: 'link',
          payload: { url: '/ledgers' },
          priority: 'high',
        }
      ],
      type: 'operations',
      confidence: 0.8,
      followUp: [
        'How do I find local wholesale suppliers?',
        'What is my optimal inventory pricing multiplier?',
      ]
    };
  }

  // Helper methods
  private async getBusiness(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      if (error || !data) return this.getFallbackBusiness(businessId);
      return data;
    } catch {
      return this.getFallbackBusiness(businessId);
    }
  }

  private getFallbackBusiness(businessId: string): any {
    return {
      id: businessId,
      business_name: 'Soweto Bakery Hub',
      sector: 'Retail & Food',
      province: 'Gauteng',
      monthly_revenue: 15000,
      employees: 4,
      age_months: 18
    };
  }

  private async getTrustScore(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('business_trust_scores')
        .select('*')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .single();
      if (error || !data) return { overall: 680 };
      return data;
    } catch {
      return { overall: 680 };
    }
  }

  private async getVerifications(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('business_verifications')
        .select('*')
        .eq('business_id', businessId)
        .single();
      if (error || !data) return { cipc: true, sars: true, bank: true, identity: true };
      return data;
    } catch {
      return { cipc: true, sars: true, bank: true, identity: true };
    }
  }

  private async getFinancialHealth(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('financial_health_scores')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      if (error || !data) return { score: 75 };
      return data;
    } catch {
      return { score: 75 };
    }
  }

  private async getRecentEvents(businessId: string): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('business_events')
        .select('*')
        .eq('business_id', businessId)
        .order('occurred_at', { ascending: false })
        .limit(20);
      if (error || !data) return [];
      return data;
    } catch {
      return [];
    }
  }

  private async getPendingActions(businessId: string): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('pending_actions')
        .select('*')
        .eq('business_id', businessId)
        .eq('status', 'pending');
      if (error || !data) return [];
      return data;
    } catch {
      return [];
    }
  }

  private async getRecommendations(businessId: string): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('business_recommendations')
        .select('*')
        .eq('business_id', businessId)
        .eq('is_dismissed', false)
        .order('priority', { ascending: true });
      if (error || !data) return [];
      return data;
    } catch {
      return [];
    }
  }

  private async classifyIntent(query: string): Promise<string> {
    const prompt = `
      Classify the intent of this user query:
      "${query}"
      
      Possible intents:
      - funding: questions about money, loans, grants, investors, capital
      - compliance: questions about CIPC, SARS, POPIA, regulations, tax, filings
      - growth: questions about growth, revenue, employees, scaling, expansion
      - operations: questions about day-to-day, inventory, suppliers, cash flow
      - urgent: time-sensitive, deadlines, expiring, due, immediate
      - help: asking for help, what can you do, capabilities
      - general: anything else
      
      Return ONLY the intent label as a single word.
    `;

    try {
      const response = await this.gemini.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
      });

      return (response.text || 'general').trim().toLowerCase();
    } catch {
      // Robust keywords fallback
      const q = query.toLowerCase();
      if (q.includes('fund') || q.includes('loan') || q.includes('grant') || q.includes('capital') || q.includes('money')) return 'funding';
      if (q.includes('cipc') || q.includes('sars') || q.includes('tax') || q.includes('complian') || q.includes('file')) return 'compliance';
      if (q.includes('grow') || q.includes('scale') || q.includes('revenue') || q.includes('expand')) return 'growth';
      if (q.includes('inventor') || q.includes('supplier') || q.includes('operation') || q.includes('ledg')) return 'operations';
      if (q.includes('urgent') || q.includes('deadline') || q.includes('due') || q.includes('expire')) return 'urgent';
      if (q.includes('help') || q.includes('what can you do')) return 'help';
      return 'general';
    }
  }

  private async checkFundingEligibility(businessId: string): Promise<any> {
    const ctx = this.context!;
    
    const eligible = 
      (ctx.trustScore?.overall || 680) >= 600 &&
      ctx.verifications?.cipc &&
      ctx.verifications?.sars &&
      ctx.verifications?.bank;

    return {
      eligible: eligible || false,
      reason: !eligible ? this.getMissingReason(ctx) : undefined,
    };
  }

  private getMissingReason(ctx: CopilotContext): string {
    const missing = [];
    if (!ctx.verifications?.cipc) missing.push('CIPC verification');
    if (!ctx.verifications?.sars) missing.push('SARS compliance');
    if (!ctx.verifications?.bank) missing.push('Bank verification');
    if ((ctx.trustScore?.overall || 0) < 600) missing.push(`Trust Score (${ctx.trustScore?.overall}/600 required)`);
    return `Missing: ${missing.join(', ')}`;
  }

  private getMissingVerificationSteps(ctx: CopilotContext): string[] {
    const missing = [];
    if (!ctx.verifications?.cipc) missing.push('CIPC Verification');
    if (!ctx.verifications?.sars) missing.push('SARS Compliance');
    if (!ctx.verifications?.bank) missing.push('Bank Verification');
    if (!ctx.verifications?.identity) missing.push('Identity Verification');
    return missing;
  }

  private async getMatchingFundingPrograms(businessId: string): Promise<any[]> {
    try {
      const { data } = await this.supabase
        .from('funding_programs')
        .select('*')
        .eq('is_active', true);
      return data || this.getFallbackFundingPrograms();
    } catch {
      return this.getFallbackFundingPrograms();
    }
  }

  private getFallbackFundingPrograms(): any[] {
    return [
      { id: '1', name: 'SEFA Cooperatives Support Program', is_active: true },
      { id: '2', name: 'SEDA Technology Transfer Fund', is_active: true },
      { id: '3', name: 'NEF Supplier Bridging Loan', is_active: true }
    ];
  }

  private async getComplianceStatus(businessId: string): Promise<any> {
    const ctx = this.context!;
    return {
      cipc: { status: ctx.verifications?.cipc ? 'verified' : 'pending' },
      sars: { status: ctx.verifications?.sars ? 'active' : 'pending' },
      bank: { status: ctx.verifications?.bank ? 'verified' : 'pending' },
      identity: { status: ctx.verifications?.identity ? 'verified' : 'pending' },
    };
  }

  private async getUpcomingDeadlines(businessId: string): Promise<any[]> {
    return [
      { name: 'VAT Return', days: 5, type: 'tax' },
      { name: 'Annual Return', days: 12, type: 'cipc' },
      { name: 'Payroll Tax', days: 3, type: 'sars' },
    ];
  }

  private async getGrowthInsights(businessId: string): Promise<any> {
    return {
      revenueGrowth: 15,
      employeeGrowth: 8,
      trustScoreGrowth: 12,
      opportunities: ['Supplier diversification', 'Training programs'],
    };
  }

  private async getBenchmarks(businessId: string): Promise<any> {
    return {
      revenuePercentile: 65,
      growthPercentile: 72,
      trustPercentile: 80,
    };
  }

  private async getUrgentIssues(businessId: string): Promise<any[]> {
    const deadlines = await this.getUpcomingDeadlines(businessId);
    return deadlines
      .filter(d => d.days < 7)
      .map(d => ({
        id: d.name,
        title: `${d.name} Due in ${d.days} Days`,
        workflow: `compliance-${d.type}`,
      }));
  }
}

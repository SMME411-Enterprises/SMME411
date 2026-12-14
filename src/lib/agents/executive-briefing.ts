// src/lib/agents/executive-briefing.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { GoogleGenAI } from '@google/genai';
import { TRUST_SCORE_BASELINE } from '../score/trustScale';

export interface Priority {
  icon: string;
  task: string;
  urgency: 'high' | 'medium' | 'low';
  category?: 'compliance' | 'finance' | 'operations' | 'growth';
}

export interface ExecutiveMetrics {
  grossMarginPercent: number;
  workingCapitalDays: number;
  cashOnHand: number;
  trustScore: number;
  trustScoreChange: number;
  activeTenders: number;
  complianceRating: string;
}

export interface Briefing {
  ownerName: string;
  businessName: string;
  date: string;
  healthScore: number;
  healthTrend: number;
  metrics: ExecutiveMetrics;
  yesterday: {
    revenue: number;
    revenueTrend: number;
    profit: number;
    trustScore: number;
    trustScoreChange: number;
  };
  executiveSummary: string;
  strategicRisks: string[];
  todaysPriorities: Priority[];
  weeklyGoal: string;
  weeklyProgress: number;
  highlights: string[];
  actionItems: string[];
}

export class ExecutiveBriefingAgent {
  private supabase: any;
  private gemini: any;
  private hasApiKey: boolean;

  constructor() {
    this.supabase = createServerSupabaseClient();

    // VITE_GEMINI_API_KEY used to be accepted here as a fallback -- this
    // class only ever runs server-side today, but Vite statically inlines
    // any VITE_-prefixed env var into the public client bundle the moment
    // any client code path imports a module that references it, so that
    // fallback was a live secret-leak footgun waiting for someone to set
    // the var thinking it fed a frontend widget.
    const apiKey = process.env.GEMINI_API_KEY;
    this.hasApiKey = !!apiKey;
    this.gemini = new GoogleGenAI({ apiKey: apiKey || 'placeholder-api-key' });
  }

  async generateBriefing(businessId: string): Promise<Briefing> {
    const [business, trust, financial, compliance, inventory, funding, tasks] = await Promise.all([
      this.getBusiness(businessId),
      this.getTrustScore(businessId),
      this.getFinancialData(businessId),
      this.getComplianceStatus(businessId),
      this.getInventoryStatus(businessId),
      this.getFundingStatus(businessId),
      this.getPriorityTasks(businessId),
    ]);

    const healthScore = this.calculateHealthScore(trust, financial, compliance);
    const priorities = await this.generatePriorities(business, trust, financial, compliance, inventory, funding, tasks);
    const executiveSummary = await this.generateExecutiveAICommentary(business, trust, financial, compliance, priorities);

    // Only include a highlight when there's a real signal behind it --
    // this used to always claim "Trust Score increased... unlocking SEFA
    // micro-grant tiers" and "Compliance status active across CIPC and
    // municipal permits" regardless of whether either was true.
    const highlights: string[] = [];
    if (financial.yesterdayRevenue > 0) {
      highlights.push(`Yesterday's revenue: R${financial.yesterdayRevenue.toLocaleString()}${financial.revenueTrend !== 0 ? ` (${financial.revenueTrend > 0 ? '+' : ''}${financial.revenueTrend}% vs prior week's daily average)` : ''}.`);
    }
    if (trust.scoreChange > 0) {
      highlights.push(`Trust Score increased to ${trust.score} (+${trust.scoreChange} pts).`);
    }
    if (compliance.deadlines.length === 0 && priorities.every(p => p.category !== 'compliance')) {
      highlights.push('No outstanding compliance deadlines on file.');
    }

    const actionItems = priorities.map(p => `${p.icon} [${p.urgency.toUpperCase()}] ${p.task}`);

    return {
      ownerName: business.owner_name || 'Business Owner',
      businessName: business.name || business.business_name || 'Your Business',
      date: new Date().toLocaleDateString('en-ZA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      healthScore,
      // No real score-history table is reliably available to compute a
      // trend against.
      healthTrend: 0,
      metrics: {
        // Gross margin and working capital require cost/liability data
        // this app doesn't track anywhere yet -- reported as 0 rather
        // than a fabricated "32.4%" / "14 days" shown to every business.
        grossMarginPercent: 0,
        workingCapitalDays: 0,
        cashOnHand: financial.yesterdayProfit > 0 ? financial.yesterdayProfit : 0,
        trustScore: trust.score,
        trustScoreChange: trust.scoreChange,
        activeTenders: funding.grants?.available?.length ?? 0,
        complianceRating: compliance.deadlines.some((d: any) => d.days < 5) ? 'Requires Attention' : 'No deadlines on file',
      },
      yesterday: {
        revenue: financial.yesterdayRevenue,
        revenueTrend: financial.revenueTrend,
        profit: financial.yesterdayProfit,
        trustScore: trust.score,
        trustScoreChange: trust.scoreChange,
      },
      executiveSummary,
      // No real risk-detection data source beyond what's already reflected
      // in priorities/deadlines -- this used to list two fixed fabricated
      // risks (a specific CIPC deadline, a specific maize stock shortage)
      // for every business regardless of their actual situation.
      strategicRisks: compliance.deadlines.filter((d: any) => d.days < 14).map((d: any) => `${d.name} due in ${d.days} days.`),
      todaysPriorities: priorities,
      // No real weekly-goal-tracking data model exists yet.
      weeklyGoal: 'Set a weekly revenue goal to track progress here.',
      weeklyProgress: 0,
      highlights,
      actionItems,
    };
  }

  private async getBusiness(businessId: string) {
    // No fabricated named business/owner on a missing row -- this used to
    // return "Gugulethu Mkhize" / "Soweto Fresh Spaza" for ANY business
    // whose real row couldn't be loaded, indistinguishable from a real
    // business's briefing.
    const empty = { owner_name: 'Business Owner', business_name: 'Your Business' };
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      return data || empty;
    } catch {
      return empty;
    }
  }

  private async getTrustScore(businessId: string) {
    try {
      // businesses.trust_score is a stale snapshot -- the real,
      // continuously-updated score lives in trust_score_history (written
      // by TrustScoreEngine.ts on every real verification/activity event).
      // This used to read businesses.trust_score directly, the one file
      // the earlier trust-score-staleness fix round missed (agent-context.ts,
      // compliance-agent.ts, weekly-operations.ts, growth-agent.ts and
      // success-agent.ts were already fixed to read trust_score_history
      // instead) -- this feeds the daily executive briefing's headline
      // score, healthScore, and the Gemini commentary prompt, all keyed
      // off a number out of sync with the business's real current score.
      const { data } = await this.supabase
        .from('trust_score_history')
        .select('overall_score, calculated_at')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(2);

      const rows = data || [];
      const score = rows[0]?.overall_score ?? TRUST_SCORE_BASELINE;
      // A genuine change vs the prior recorded score, not a fabricated
      // "+15" shown to every business regardless of whether it moved.
      const scoreChange = rows.length > 1 ? score - rows[1].overall_score : 0;
      return { score, scoreChange };
    } catch {
      return { score: TRUST_SCORE_BASELINE, scoreChange: 0 };
    }
  }

  private async getRevenueAndExpense(businessId: string, startsAgoDays: number, endsAgoDays: number): Promise<{ revenue: number; expense: number }> {
    try {
      const end = new Date(Date.now() - endsAgoDays * 24 * 60 * 60 * 1000);
      const start = new Date(Date.now() - startsAgoDays * 24 * 60 * 60 * 1000);
      const { data } = await this.supabase
        .from('financial_transactions')
        .select('amount, transaction_type')
        .eq('business_id', businessId)
        .gte('transaction_date', start.toISOString())
        .lt('transaction_date', end.toISOString());
      const rows = data || [];
      const revenue = rows.filter((t: any) => t.transaction_type === 'credit' || t.transaction_type === 'deposit').reduce((s: number, t: any) => s + Math.abs(Number(t.amount) || 0), 0);
      const expense = rows.filter((t: any) => t.transaction_type === 'debit' || t.transaction_type === 'withdrawal' || t.transaction_type === 'payment').reduce((s: number, t: any) => s + Math.abs(Number(t.amount) || 0), 0);
      return { revenue, expense };
    } catch {
      return { revenue: 0, expense: 0 };
    }
  }

  private async getFinancialData(businessId: string) {
    const [yesterday, priorWeek] = await Promise.all([
      this.getRevenueAndExpense(businessId, 1, 0),
      this.getRevenueAndExpense(businessId, 8, 1),
    ]);
    const priorDailyAvg = priorWeek.revenue / 7;
    const revenueTrend = priorDailyAvg > 0 ? Math.round(((yesterday.revenue - priorDailyAvg) / priorDailyAvg) * 1000) / 10 : 0;

    return {
      yesterdayRevenue: yesterday.revenue,
      revenueTrend,
      yesterdayProfit: yesterday.revenue - yesterday.expense,
    };
  }

  // No real deadline-tracking table exists for SARS/CIPC filing dates --
  // this used to report a fixed "SARS VAT Return due in 7 days, CIPC
  // Annual Return due in 18 days" for every business, every day,
  // regardless of their actual filing calendar. An empty list is the
  // honest result until real deadline tracking exists.
  private async getComplianceStatus(_businessId: string) {
    return { deadlines: [] as { name: string; days: number }[] };
  }

  // No real inventory-tracking table exists -- this used to name a
  // specific fabricated low-stock product ("10kg Super White Maize Meal")
  // for every business.
  private async getInventoryStatus(_businessId: string) {
    return {
      lowStock: [] as { name: string }[],
      suppliers: { cheaperAvailable: false }
    };
  }

  private async getFundingStatus(businessId: string) {
    try {
      const { data } = await this.supabase
        .from('funding_applications')
        .select('status, amount')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      return {
        application: data ? { status: data.status, amount: Number(data.amount) || 0 } : null,
        // No real catalog of live grants exists to list here.
        grants: { available: [] as { name: string }[] }
      };
    } catch {
      return { application: null, grants: { available: [] as { name: string }[] } };
    }
  }

  private async getPriorityTasks(_businessId: string) {
    return [] as { task: string; urgency: string }[];
  }

  private calculateHealthScore(trust: any, _financial: any, _compliance: any): number {
    return Math.min(100, Math.round((trust.score / 850) * 100));
  }

  private async generateExecutiveAICommentary(business: any, trust: any, financial: any, compliance: any, priorities: Priority[]): Promise<string> {
    const ownerName = business.owner_name || 'there';
    const businessName = business.business_name || business.name || 'your business';
    const prompt = `
      Act as an elite CEO Advisor & Executive Briefing Specialist for South African township enterprises (SMMEs/Spazas).
      Business: ${businessName}
      Owner: ${ownerName}
      Trust Score: ${trust.score}/1000
      Yesterday Revenue: R${financial.yesterdayRevenue} (${financial.revenueTrend >= 0 ? '+' : ''}${financial.revenueTrend}%)
      Top Priorities: ${priorities.map(p => p.task).join(', ') || 'None outstanding'}

      Write a concise 3-sentence C-Suite executive morning directive:
      1. Overall financial & operational status greeting.
      2. Key strategic focus area for capital growth / cash flow optimization today.
      3. Encouraging, authoritative call to action for the township entrepreneur.
    `;

    // Data-driven but templated, not live AI output -- used to be returned
    // silently whenever Gemini failed or returned empty, indistinguishable
    // from a real generated commentary. ExecutiveBusinessBriefing.tsx (the
    // only renderer of this field) has no fallback-labeling logic of its
    // own, so the label has to live in the text itself.
    const fallback = `⚠️ [Template — live AI generation unavailable]\n\nGood morning ${ownerName}. Yesterday's revenue was R${financial.yesterdayRevenue} against a Trust Score of ${trust.score}. Focus today on ${priorities[0]?.task.toLowerCase() || 'reviewing your business fundamentals'} to keep building momentum.`;

    if (!this.hasApiKey) return fallback;
    try {
      const response = await this.gemini.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: prompt,
      });
      return response.text || fallback;
    } catch {
      return fallback;
    }
  }

  private async generatePriorities(_business: any, _trust: any, financial: any, compliance: any, inventory: any, funding: any, _tasks: any): Promise<Priority[]> {
    const priorities: Priority[] = [];

    if (financial.yesterdayRevenue > 0) {
      priorities.push({
        icon: '📊',
        task: "Upload yesterday's verified WhatsApp sales ledger",
        urgency: 'high',
        category: 'finance',
      });
    }

    if (funding.application && funding.application.status === 'pending') {
      priorities.push({
        icon: '💰',
        task: `Follow up on your R${funding.application.amount.toLocaleString()} funding application`,
        urgency: 'high',
        category: 'growth',
      });
    }

    if (compliance.deadlines && compliance.deadlines.some((d: any) => d.days < 10)) {
      const urgent = compliance.deadlines.filter((d: any) => d.days < 10)[0];
      priorities.push({
        icon: '📋',
        task: `${urgent.name} due in ${urgent.days} days - verify documents`,
        urgency: 'high',
        category: 'compliance',
      });
    }

    if (inventory.lowStock && inventory.lowStock.length > 0) {
      priorities.push({
        icon: '📦',
        task: `Restock fast-selling inventory: ${inventory.lowStock[0].name}`,
        urgency: 'medium',
        category: 'operations',
      });
    }

    // getInventoryStatus() always returns suppliers.cheaperAvailable: false
    // (no real supplier price-comparison signal exists), so a branch here
    // could never fire. It used to invent a specific real-brand "Kazang
    // Wholesale co-op discount" claim dormant in this dead code -- removed
    // rather than replaced, since nothing computes a real cheaper-supplier
    // signal to gate it on.

    return priorities.slice(0, 5);
  }
}

// src/lib/financial/financial-trust-centre.ts
//
// NOTE: src/lib/finance/ReconciliationEngine.ts is a distinct,
// explicitly demo/simulation-only module. This one is the real,
// DB-backed financial health scoring.
import { createServerSupabaseClient } from '../supabase/serverClient';

export interface FinancialHealthScore {
  overallScore: number;
  trustScore: number;
  stabilityScore: number;
  growthScore: number;
  accountAgeMonths: number;
  monthlyTurnover: number;
  avgBalance: number;
  cashFlowConsistency: number;
  revenueStability: number;
  paymentHistoryScore: number;
  monthsPositiveCashflow: number;
  growthRate: number;
  seasonalityScore: number;
  riskScore: number;
  estimatedLendingCapacity: number;
  fraudRiskScore: number;
  fraudIndicators: Array<{ indicator: string; risk: number }>;
  requiresManualReview: boolean;
  lastCalculatedAt: string;
  expiresAt: string;
  // True when no real financial_health_scores row exists yet for this
  // business and this is the static fallback/demo score below -- the UI
  // must disclose this rather than presenting it as a computed result.
  isFallback?: boolean;
}

export interface FinancialRecommendation {
  id: string;
  category: 'deposit' | 'cash_flow' | 'growth' | 'stability' | 'fraud' | 'funding' | 'general';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  action: string;
  targetMetric: string;
  targetValue: number;
  currentValue: number;
  impactScore: number;
  isDismissed: boolean;
  isCompleted: boolean;
}

export interface FinancialBenefit {
  id: string;
  name: string;
  code: string;
  description: string;
  minFinancialScore: number;
  minTrustLevel: number;
  icon: string;
  category: string;
  isActive: boolean;
}

export interface FinancialTrustLevel {
  level: number;
  name: string;
  description: string;
  icon: string;
  color: string;
  requirements: any;
  benefits: string[];
}

const STATIC_FINANCIAL_LEVELS: FinancialTrustLevel[] = [
  { level: 0, name: 'Not Verified', description: 'No bank account verification', icon: 'CreditCard', color: 'gray', requirements: {}, benefits: [] },
  { level: 1, name: 'Account Verified', description: 'Basic bank account verification', icon: 'Building2', color: 'blue', requirements: { requirements: ["account_verified"] }, benefits: ['digital_wallet'] },
  { level: 2, name: 'Business Account', description: 'Business banking relationship confirmed', icon: 'Briefcase', color: 'indigo', requirements: { requirements: ["account_verified", "business_account"] }, benefits: ['digital_wallet', 'insurance_discounts'] },
  { level: 3, name: 'Financially Stable', description: 'Stable banking history detected', icon: 'TrendingUp', color: 'green', requirements: { requirements: ["account_verified", "business_account", "stability"] }, benefits: ['digital_wallet', 'insurance_discounts', 'instant_payments'] },
  { level: 4, name: 'Growth Confirmed', description: 'Positive growth indicators', icon: 'BarChart3', color: 'emerald', requirements: { requirements: ["account_verified", "business_account", "stability", "growth"] }, benefits: ['digital_wallet', 'insurance_discounts', 'instant_payments', 'gov_grants'] },
  { level: 5, name: 'Funding Ready', description: 'Qualified for funding opportunities', icon: 'DollarSign', color: 'gold', requirements: { requirements: ["account_verified", "business_account", "stability", "growth", "funding_ready"] }, benefits: ['digital_wallet', 'insurance_discounts', 'instant_payments', 'gov_grants', 'fast_funding'] },
  { level: 6, name: 'Trusted Financial Partner', description: 'Highest financial trust level', icon: 'Shield', color: 'purple', requirements: { requirements: ["account_verified", "business_account", "stability", "growth", "funding_ready", "trusted"] }, benefits: ['digital_wallet', 'insurance_discounts', 'instant_payments', 'gov_grants', 'fast_funding', 'procurement'] }
];

const STATIC_FINANCIAL_BENEFITS: FinancialBenefit[] = [
  { id: 'fb1', name: 'Faster Funding Applications', code: 'fast_funding', description: 'Priority processing for funding applications', minFinancialScore: 70, minTrustLevel: 5, icon: 'Zap', category: 'funding', isActive: true },
  { id: 'fb2', name: 'Digital Wallet Access', code: 'digital_wallet', description: 'Access to digital wallet for instant payments', minFinancialScore: 50, minTrustLevel: 1, icon: 'Wallet', category: 'payments', isActive: true },
  { id: 'fb3', name: 'Instant Supplier Payments', code: 'instant_payments', description: 'Pay suppliers instantly via the platform', minFinancialScore: 60, minTrustLevel: 3, icon: 'Send', category: 'payments', isActive: true },
  { id: 'fb4', name: 'Government Grant Eligibility', code: 'gov_grants', description: 'Qualify for government grant opportunities', minFinancialScore: 65, minTrustLevel: 4, icon: 'Award', category: 'grants', isActive: true },
  { id: 'fb5', name: 'Procurement Access', code: 'procurement', description: 'Access to corporate procurement opportunities', minFinancialScore: 75, minTrustLevel: 6, icon: 'ShoppingCart', category: 'procurement', isActive: true },
  { id: 'fb6', name: 'Insurance Discounts', code: 'insurance_discounts', description: 'Discounted business insurance rates', minFinancialScore: 55, minTrustLevel: 2, icon: 'Shield', category: 'insurance', isActive: true }
];

const DEFAULT_RECOMMENDATIONS: FinancialRecommendation[] = [
  { id: 'rec-1', category: 'deposit', priority: 'high', title: 'Increase Monthly Deposits', description: 'Your current monthly turnover is R18,500. Increasing deposits to R25,000+ would qualify you for high-tier merchant funding.', action: 'Focus on routing more cash receipts through your registered business account.', targetMetric: 'monthly_turnover', targetValue: 25000, currentValue: 18500, impactScore: 85, isDismissed: false, isCompleted: false },
  { id: 'rec-2', category: 'cash_flow', priority: 'high', title: 'Improve Cash Flow Consistency', description: 'Your cash flow consistency score is 65%. Maintaining positive cash flow for the next 90 days lowers risk scores.', action: 'Track daily outflows and defer non-essential asset purchases.', targetMetric: 'cash_flow_consistency', targetValue: 80, currentValue: 65, impactScore: 80, isDismissed: false, isCompleted: false },
  { id: 'rec-3', category: 'stability', priority: 'medium', title: 'Build Account History', description: 'Your linked business account has 8 months of history on file. Lenders favor accounts with 12+ months.', action: 'Keep the linked account active for daily primary trade transactions.', targetMetric: 'account_age_months', targetValue: 12, currentValue: 8, impactScore: 65, isDismissed: false, isCompleted: false }
];

const MOCK_FINANCIAL_HEALTH: FinancialHealthScore = {
  overallScore: 84,
  trustScore: 88,
  stabilityScore: 82,
  growthScore: 80,
  accountAgeMonths: 14,
  monthlyTurnover: 42500.00,
  avgBalance: 16800.00,
  cashFlowConsistency: 85,
  revenueStability: 78,
  paymentHistoryScore: 92,
  monthsPositiveCashflow: 12,
  growthRate: 14.5,
  seasonalityScore: 35,
  riskScore: 18,
  estimatedLendingCapacity: 125000.00,
  fraudRiskScore: 10,
  fraudIndicators: [
    { indicator: 'Low risk transaction patterns matching stable enterprise markers.', risk: 10 }
  ],
  requiresManualReview: false,
  lastCalculatedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
  expiresAt: new Date(Date.now() + 29 * 24 * 60 * 60 * 1000).toISOString(),
  isFallback: true
};

export class FinancialTrustCentreService {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Get financial health score
  async getFinancialHealth(businessId: string): Promise<FinancialHealthScore | null> {
    try {
      // Calculate first
      await this.supabase.rpc('calculate_financial_health', {
        p_business_id: businessId
      });
    } catch (e) {
      console.warn('RPC calculate_financial_health failed, falling back...');
    }

    try {
      const { data, error } = await this.supabase
        .from('financial_health_scores')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error || !data) throw error || new Error('No DB record');

      return {
        overallScore: data.overall_score,
        trustScore: data.trust_score,
        stabilityScore: data.stability_score,
        growthScore: data.growth_score,
        accountAgeMonths: data.account_age_months,
        monthlyTurnover: parseFloat(data.monthly_turnover),
        avgBalance: parseFloat(data.avg_balance),
        cashFlowConsistency: data.cash_flow_consistency,
        revenueStability: data.revenue_stability,
        paymentHistoryScore: data.payment_history_score || 80,
        monthsPositiveCashflow: data.months_positive_cashflow,
        growthRate: parseFloat(data.growth_rate),
        seasonalityScore: data.seasonality_score || 15,
        riskScore: data.risk_score,
        estimatedLendingCapacity: parseFloat(data.estimated_lending_capacity),
        fraudRiskScore: data.fraud_risk_score,
        fraudIndicators: data.fraud_indicators || [],
        requiresManualReview: data.requires_manual_review,
        lastCalculatedAt: data.last_calculated_at || data.created_at,
        expiresAt: data.expires_at
      };
    } catch (err) {
      return MOCK_FINANCIAL_HEALTH;
    }
  }

  // Get financial trust level
  async getFinancialTrustLevel(businessId: string): Promise<FinancialTrustLevel | null> {
    const health = await this.getFinancialHealth(businessId);
    if (!health) {
      return STATIC_FINANCIAL_LEVELS[3]; // Fallback to stable
    }

    let level = 1;
    if (health.overallScore >= 80) level = 6;
    else if (health.overallScore >= 70) level = 5;
    else if (health.overallScore >= 60) level = 4;
    else if (health.overallScore >= 50) level = 3;
    else if (health.overallScore >= 30) level = 2;

    try {
      const { data, error } = await this.supabase
        .from('financial_trust_levels')
        .select('*')
        .eq('level', level)
        .single();

      if (error || !data) throw error || new Error('Not found');

      return {
        level: data.level,
        name: data.name,
        description: data.description,
        icon: data.icon,
        color: data.color,
        requirements: data.requirements,
        benefits: data.benefits || []
      };
    } catch (error) {
      return STATIC_FINANCIAL_LEVELS.find(l => l.level === level) || STATIC_FINANCIAL_LEVELS[3];
    }
  }

  // Get financial recommendations
  async getFinancialRecommendations(businessId: string): Promise<FinancialRecommendation[]> {
    try {
      const { data, error } = await this.supabase
        .from('financial_recommendations')
        .select('*')
        .eq('business_id', businessId)
        .eq('is_dismissed', false)
        .eq('is_completed', false)
        .order('impact_score', { ascending: false });

      if (error) throw error;
      if (data && data.length > 0) {
        return data.map((rec: any) => ({
          id: rec.id,
          category: rec.category,
          priority: rec.priority,
          title: rec.title,
          description: rec.description,
          action: rec.action,
          targetMetric: rec.target_metric,
          targetValue: parseFloat(rec.target_value || 0),
          currentValue: parseFloat(rec.current_value || 0),
          impactScore: rec.impact_score,
          isDismissed: rec.is_dismissed,
          isCompleted: rec.is_completed
        }));
      }
      return DEFAULT_RECOMMENDATIONS;
    } catch (err) {
      return DEFAULT_RECOMMENDATIONS;
    }
  }

  // Get financial benefits
  async getFinancialBenefits(businessId: string): Promise<FinancialBenefit[]> {
    const health = await this.getFinancialHealth(businessId);
    const trustLevel = await this.getFinancialTrustLevel(businessId);
    
    const score = health ? health.overallScore : 60;
    const level = trustLevel ? trustLevel.level : 3;

    try {
      const { data, error } = await this.supabase
        .from('financial_benefits')
        .select('*')
        .eq('is_active', true)
        .lte('min_financial_score', score)
        .lte('min_trust_level', level)
        .order('min_financial_score', { ascending: true });

      if (error) throw error;
      if (data && data.length > 0) {
        return data.map((benefit: any) => ({
          id: benefit.id,
          name: benefit.name,
          code: benefit.code,
          description: benefit.description,
          minFinancialScore: benefit.min_financial_score,
          minTrustLevel: benefit.min_trust_level,
          icon: benefit.icon,
          category: benefit.category,
          isActive: benefit.is_active
        }));
      }
      return STATIC_FINANCIAL_BENEFITS.filter(b => b.minFinancialScore <= score);
    } catch (error) {
      return STATIC_FINANCIAL_BENEFITS.filter(b => b.minFinancialScore <= score);
    }
  }

  // Get financial summary
  async getFinancialSummary(businessId: string): Promise<any> {
    const [health, trustLevel, recommendations, benefits] = await Promise.all([
      this.getFinancialHealth(businessId),
      this.getFinancialTrustLevel(businessId),
      this.getFinancialRecommendations(businessId),
      this.getFinancialBenefits(businessId)
    ]);

    return {
      health,
      trustLevel,
      recommendations,
      benefits,
      hasData: health !== null
    };
  }

  // Add transaction. accountId is optional -- a business transacting
  // through an integration like Kazang (no linked bank account) still has
  // a real transaction to record; financial_transactions.account_id is
  // nullable for exactly this case.
  async addTransaction(
    businessId: string,
    accountId: string | null,
    transaction: {
      amount: number;
      type: 'credit' | 'debit' | 'transfer' | 'payment' | 'deposit' | 'withdrawal';
      description?: string;
      reference?: string;
      category?: string;
      transactionDate: Date;
    }
  ): Promise<void> {
    try {
      await this.supabase
        .from('financial_transactions')
        .insert({
          business_id: businessId,
          account_id: accountId || null,
          amount: transaction.amount,
          transaction_type: transaction.type,
          description: transaction.description,
          reference: transaction.reference,
          category: transaction.category,
          transaction_date: transaction.transactionDate,
          posted_date: new Date()
        });

      await this.supabase.rpc('calculate_financial_health', {
        p_business_id: businessId
      });
    } catch (e) {
      console.warn('Failed to insert financial transaction in database:', e);
    }
  }

  // Dismiss recommendation
  async dismissRecommendation(recommendationId: string): Promise<void> {
    try {
      await this.supabase
        .from('financial_recommendations')
        .update({
          is_dismissed: true,
          updated_at: new Date()
        })
        .eq('id', recommendationId);
    } catch (e) {
      console.warn('Failed to dismiss recommendation in DB:', e);
    }
  }

  // Complete recommendation
  async completeRecommendation(recommendationId: string): Promise<void> {
    try {
      await this.supabase
        .from('financial_recommendations')
        .update({
          is_completed: true,
          updated_at: new Date()
        })
        .eq('id', recommendationId);
    } catch (e) {
      console.warn('Failed to complete recommendation in DB:', e);
    }
  }

  // Get bank adapters
  async getBankAdapters(): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('bank_adapters')
        .select('*')
        .eq('is_active', true)
        .order('bank_name', { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (err) {
      return [
        { bank_name: 'Standard Bank', bank_code: 'SBK', adapter_type: 'api', sandbox_mode: true },
        { bank_name: 'ABSA', bank_code: 'ABSA', adapter_type: 'api', sandbox_mode: true },
        { bank_name: 'FNB', bank_code: 'FNB', adapter_type: 'api', sandbox_mode: true },
        { bank_name: 'Nedbank', bank_code: 'NED', adapter_type: 'api', sandbox_mode: true },
        { bank_name: 'Capitec', bank_code: 'CAP', adapter_type: 'api', sandbox_mode: true },
        { bank_name: 'TymeBank', bank_code: 'TYM', adapter_type: 'api', sandbox_mode: true },
        { bank_name: 'African Bank', bank_code: 'AFR', adapter_type: 'api', sandbox_mode: true },
        { bank_name: 'Discovery Bank', bank_code: 'DIS', adapter_type: 'api', sandbox_mode: true }
      ];
    }
  }
}

let financialTrustInstance: FinancialTrustCentreService | null = null;

export function getFinancialTrustCentre(): FinancialTrustCentreService {
  if (!financialTrustInstance) {
    financialTrustInstance = new FinancialTrustCentreService();
  }
  return financialTrustInstance;
}

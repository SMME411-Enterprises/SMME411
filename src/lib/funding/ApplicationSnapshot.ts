// src/lib/funding/ApplicationSnapshot.ts
import { createServerSupabaseClient } from '../supabase/serverClient';

const supabase = createServerSupabaseClient();

export interface FundingApplication {
  id: string;
  businessId: string;
  amount: number;
  status: string;
  snapshot: {
    trustScore: number;
    complianceScore: number;
    monthlyRevenue: number;
    businessAge: number;
    registrationStatus: string;
    taxCompliant: boolean;
  };
  createdAt: string;
}

export interface ReviewResult {
  decision: 'approved' | 'referred' | 'declined';
  reason: string;
  underwrittenRate: string;
}

export class FundingApplicationService {
  
  async submitApplication(businessId: string, amount: number): Promise<FundingApplication> {
    const currentState = await this.getBusinessState(businessId);
    
    const application: FundingApplication = {
      id: `app-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      businessId,
      amount,
      status: 'pending',
      snapshot: {
        trustScore: currentState.trustScore,
        complianceScore: currentState.complianceScore,
        monthlyRevenue: currentState.monthlyRevenue,
        businessAge: currentState.businessAge,
        registrationStatus: currentState.registrationStatus,
        taxCompliant: currentState.taxCompliant
      },
      createdAt: new Date().toISOString()
    };
    
    await supabase.from('funding_applications').insert(application);
    
    return application;
  }
  
  async reviewApplication(applicationId: string): Promise<ReviewResult> {
    const application = await this.getApplication(applicationId);
    if (!application) {
      return { decision: 'declined', reason: 'Application records not found.', underwrittenRate: 'N/A' };
    }
    
    // Evaluation relies exclusively on locked snapshot data, not live mutated stats
    const decision = this.evaluateApplication(application.snapshot);
    
    // Auto-update status based on snapshot evaluation
    await supabase
      .from('funding_applications')
      .update({ status: decision.decision })
      .eq('id', applicationId);

    return decision;
  }

  private async getApplication(applicationId: string): Promise<FundingApplication | null> {
    const { data } = await supabase
      .from('funding_applications')
      .select('*')
      .eq('id', applicationId)
      .single();
    
    return data as FundingApplication | null;
  }

  private evaluateApplication(snapshot: FundingApplication['snapshot']): ReviewResult {
    if (snapshot.trustScore < 45) {
      return { 
        decision: 'declined', 
        reason: 'SMME trust scorecard falls below baseline qualification risk margin.', 
        underwrittenRate: 'N/A' 
      };
    }
    if (snapshot.trustScore < 70) {
      return {
        decision: 'referred',
        reason: 'Standard risk bracket. Assigned to local Ward Captain for creditworthiness review.',
        underwrittenRate: '12.0% simple annual interest rate'
      };
    }
    return {
      decision: 'approved',
      reason: 'Pristine compliance ledger. Fast-tracked for automated disbursement under SMME411 guidelines.',
      underwrittenRate: '7.5% subsidized annual rate'
    };
  }

  // Used to read data.registered/data.trustScore/data.bankAccountOpened/
  // data.permitStatus/data.monthlyRevenue/data.established -- none of
  // which are real columns on `businesses` (see 001_initial_schema.sql:
  // the real columns are cipc_active, sars_active, trust_score,
  // created_at, ...). Every one of those reads was always undefined, so
  // every application was evaluated against the SAME synthetic fallback
  // snapshot (trustScore 45, complianceScore 15) regardless of the
  // business's actual real state. Reading the real columns instead.
  private async getBusinessState(businessId: string) {
    const empty = {
      trustScore: 45,
      complianceScore: 15,
      monthlyRevenue: 0,
      businessAge: 0,
      registrationStatus: 'unregistered',
      taxCompliant: false
    };

    const { data } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    if (!data) return empty;

    const { data: bankAccounts } = await supabase
      .from('bank_accounts')
      .select('verification_status')
      .eq('business_id', businessId);
    const hasVerifiedBank = (bankAccounts || []).some((a: any) => a.verification_status === 'verified');

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data: transactions } = await supabase
      .from('financial_transactions')
      .select('amount, transaction_type')
      .eq('business_id', businessId)
      .gte('transaction_date', thirtyDaysAgo);
    const monthlyRevenue = (transactions || [])
      .filter((t: any) => t.transaction_type === 'credit' || t.transaction_type === 'deposit')
      .reduce((sum: number, t: any) => sum + Math.abs(Number(t.amount) || 0), 0);

    const isReg = !!data.cipc_active;
    let comp = 15;
    if (isReg) comp += 35;
    if (hasVerifiedBank) comp += 25;
    if (data.id_verified) comp += 25;

    const createdYear = data.created_at ? new Date(data.created_at).getFullYear() : new Date().getFullYear();

    return {
      trustScore: Number(data.trust_score) || 0,
      complianceScore: comp,
      monthlyRevenue,
      businessAge: Math.max(0, new Date().getFullYear() - createdYear),
      registrationStatus: isReg ? 'registered' : 'unregistered',
      taxCompliant: !!data.sars_active
    };
  }
}

export const fundingApplicationService = new FundingApplicationService();

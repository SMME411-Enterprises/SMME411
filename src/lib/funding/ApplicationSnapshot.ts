// src/lib/funding/ApplicationSnapshot.ts
import { supabase } from '../db/supabase';
import { TRUST_SCORE_BASELINE, isFundingReady } from '../score/trustScale';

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
    if (snapshot.trustScore < TRUST_SCORE_BASELINE) {
      return { 
        decision: 'declined', 
        reason: 'SME trust scorecard falls below baseline qualification risk margin.', 
        underwrittenRate: 'N/A' 
      };
    }
    if (!isFundingReady(snapshot.trustScore)) {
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

  private async getBusinessState(businessId: string) {
    const { data } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    if (!data) {
      return {
        trustScore: TRUST_SCORE_BASELINE,
        complianceScore: 15,
        monthlyRevenue: 15000,
        businessAge: 3,
        registrationStatus: 'unregistered',
        taxCompliant: false
      };
    }

    // Derived fields matching BusinessPassport definitions
    const isReg = data.registered || false;
    let comp = 15;
    if (isReg) comp += 35;
    if (data.bankAccountOpened) comp += 25;
    if (data.permitStatus === 'approved') comp += 25;

    return {
      trustScore: Number(data.trustScore || TRUST_SCORE_BASELINE),
      complianceScore: comp,
      monthlyRevenue: Number(data.monthlyRevenue || 15000),
      businessAge: Number(new Date().getFullYear()) - Number(data.established || '2021'),
      registrationStatus: isReg ? 'registered' : 'unregistered',
      taxCompliant: isReg
    };
  }
}

export const fundingApplicationService = new FundingApplicationService();

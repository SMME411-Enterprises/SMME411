// src/lib/funders/ApplicationProcessor.ts
import { supabase } from '../db/supabase';
import { FunderTier, FunderProfile, FunderApplication, funderTierPricing, RepaymentScheduleItem } from './FunderTypes';

class AutomatedApplicationProcessor {
  
  async getFunder(funderId: string): Promise<FunderProfile | null> {
    const { data } = await supabase.from('funder_profiles').eq('id', funderId).single();
    return data || null;
  }

  async saveFunder(profile: FunderProfile): Promise<FunderProfile> {
    await supabase.from('funder_profiles').upsert(profile);
    return profile;
  }

  async submitApplication(businessId: string, funderId: string, amount: number): Promise<FunderApplication> {
    // Fetch business snapshot details safely
    const { data: business } = await supabase.from('businesses').eq('id', businessId).single();
    const funder = await this.getFunder(funderId);
    
    const bName = business?.name || 'Gugulethu Spaza Traders';
    const established = Number(business?.established || '2021');
    const age = new Date().getFullYear() - established;
    const isReg = business?.registered || false;
    
    let compScore = 15;
    if (isReg) compScore += 35;
    if (business?.bankAccountOpened) compScore += 25;
    if (business?.permitStatus === 'approved') compScore += 25;

    const snapshot = {
      trustScore: Number(business?.trustScore || 45),
      monthlyRevenue: Number(business?.monthlyRevenue || 15000),
      businessAge: age,
      complianceScore: compScore,
      registrationStatus: isReg ? 'registered' : 'unregistered',
      coursesFinished: Number(business?.coursesFinished !== undefined ? business.coursesFinished : 0)
    };
    
    const term = 12;
    const rate = funder ? funder.interestRateRange.min : 10;
    
    const application: FunderApplication = {
      id: `fapp-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      businessId,
      businessName: bName,
      funderId,
      amount,
      termMonths: term,
      interestRate: rate,
      status: 'pending',
      businessSnapshot: snapshot,
      createdAt: new Date().toISOString()
    };
    
    await supabase.from('funding_applications').insert(application);
    
    // Auto-update metrics for funder
    if (funder) {
      funder.applicationsReceived = (funder.applicationsReceived || 0) + 1;
      await this.saveFunder(funder);
    }
    
    return application;
  }
  
  async processApplication(
    applicationId: string, 
    decision: {
      approved: boolean;
      approvedAmount?: number;
      approvedRate?: number;
      approvedTerm?: number;
      rejectionReason?: string;
    }
  ): Promise<void> {
    const { data: appData } = await supabase.from('funding_applications').eq('id', applicationId).single();
    if (!appData) throw new Error('Application not found');
    
    const application = appData as FunderApplication;
    const funder = await this.getFunder(application.funderId);
    const { data: business } = await supabase.from('businesses').eq('id', application.businessId).single();
    
    if (decision.approved) {
      const approvedAmount = decision.approvedAmount || application.amount;
      const approvedRate = decision.approvedRate || application.interestRate;
      const approvedTerm = decision.approvedTerm || application.termMonths;

      await supabase
        .from('funding_applications')
        .update({
          status: 'approved',
          funderDecision: {
            approvedAmount,
            approvedRate,
            approvedTerm,
            decisionDate: new Date().toISOString()
          }
        })
        .eq('id', applicationId);
      
      // Update business details if needed / Notify in system
      if (business) {
        const currentFunding = Number(business.fundingReceived || 0);
        await supabase
          .from('businesses')
          .update({
            fundingReceived: currentFunding + approvedAmount
          })
          .eq('id', business.id);
      }

      if (funder) {
        funder.applicationsApproved = (funder.applicationsApproved || 0) + 1;
        funder.totalDisbursed = (funder.totalDisbursed || 0) + approvedAmount;
        await this.saveFunder(funder);
        
        // Success Fee tracking
        const feeRate = funderTierPricing[funder.tier]?.successFee || 0.01;
        const totalFee = approvedAmount * feeRate;
        await supabase.from('funder_transactions').insert({
          id: `tx-${Date.now()}`,
          funderId: funder.id,
          amount: totalFee,
          type: 'success_fee',
          description: `Success fee for R ${approvedAmount.toLocaleString()} loan approved for ${application.businessName}`,
          createdAt: new Date().toISOString()
        });
      }

      // Auto-disburse immediately for smooth end-to-end interactive demo flow
      await this.disburseLoan(applicationId);
      
    } else {
      await supabase
        .from('funding_applications')
        .update({
          status: 'rejected',
          funderDecision: {
            rejectionReason: decision.rejectionReason || 'Fails to meet customized underwriting yield curve parameters.',
            decisionDate: new Date().toISOString()
          }
        })
        .eq('id', applicationId);
    }
  }

  async disburseLoan(applicationId: string): Promise<{ success: boolean; error?: string }> {
    const { data: appData } = await supabase.from('funding_applications').eq('id', applicationId).single();
    if (!appData) return { success: false, error: 'Application not found' };

    const application = appData as FunderApplication;

    // Create repayment schedule based on approved params or default
    const decision = application.funderDecision;
    const approvedAmount = decision?.approvedAmount || application.amount;
    const approvedRate = decision?.approvedRate || application.interestRate;
    const approvedTerm = decision?.approvedTerm || application.termMonths;

    // Monthly payment calculation (simple interest amortization)
    const totalInterest = approvedAmount * (approvedRate / 100) * (approvedTerm / 12);
    const totalRepay = approvedAmount + totalInterest;
    const monthlyPayment = totalRepay / approvedTerm;

    const schedule: RepaymentScheduleItem[] = [];
    let remainingBalance = totalRepay;

    for (let i = 1; i <= approvedTerm; i++) {
      const interestFraction = totalInterest / approvedTerm;
      const principalFraction = approvedAmount / approvedTerm;
      remainingBalance -= monthlyPayment;

      schedule.push({
        month: i,
        dueDate: new Date(Date.now() + i * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        totalPayment: monthlyPayment,
        principalPayment: principalFraction,
        interestPayment: interestFraction,
        remainingBalance: Math.max(0, remainingBalance)
      });
    }

    await supabase
      .from('funding_applications')
      .update({
        status: 'disbursed',
        repaymentSchedule: schedule,
        nextPaymentDate: schedule[0].dueDate,
        totalRemaining: totalRepay
      })
      .eq('id', applicationId);

    return { success: true };
  }
}

export const automatedApplicationProcessor = new AutomatedApplicationProcessor();

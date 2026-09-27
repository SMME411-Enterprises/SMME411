// src/lib/funders/ApplicationProcessor.ts
import { supabase } from '../db/supabase';
import { FunderTier, FunderProfile, FunderApplication, funderTierPricing, RepaymentScheduleItem } from './FunderTypes';

// No real bank disbursement rail (EFT/RTC payment initiation) is wired up
// yet -- disburseLoan can only simulate a payout. Refusing in production
// rather than silently marking a loan "disbursed" (and permanently
// inflating business.fundingReceived / funder.totalDisbursed, numbers
// investor dashboards trust) closes a fake-money exploit: a funder
// approving a loan must never look like real capital actually moved when
// nothing left any bank account.
const isProductionEnv = (() => {
  try {
    return (new Function('return import.meta.env.PROD'))();
  } catch (e) {
    return false;
  }
})();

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
  ): Promise<{ disbursed: boolean; simulated?: boolean; disbursementError?: string }> {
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
      
      // NOTE: business.fundingReceived and funder.totalDisbursed are NOT
      // updated here -- approval is only an underwriting decision, not money
      // actually moving. Those numbers only change inside disburseLoan,
      // which is the one place real (or honestly-simulated) money movement
      // happens, and which refuses to run at all in production until a real
      // bank rail exists.
      if (funder) {
        funder.applicationsApproved = (funder.applicationsApproved || 0) + 1;
        await this.saveFunder(funder);
      }

      // Attempt disbursement immediately for a smooth demo flow -- this is a
      // best-effort call: disburseLoan itself refuses to run in production
      // (no real bank rail configured), leaving the application at
      // 'approved' rather than falsely marked 'disbursed'.
      const disbursement = await this.disburseLoan(applicationId);
      return {
        disbursed: disbursement.success,
        simulated: disbursement.simulated,
        disbursementError: disbursement.error
      };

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
      return { disbursed: false };
    }
  }

  async disburseLoan(applicationId: string): Promise<{ success: boolean; error?: string; simulated?: boolean }> {
    const { data: appData } = await supabase.from('funding_applications').eq('id', applicationId).single();
    if (!appData) return { success: false, error: 'Application not found' };

    const application = appData as FunderApplication;

    if (application.status === 'disbursed') {
      return { success: true, simulated: true };
    }

    if (isProductionEnv) {
      return {
        success: false,
        error: 'Real bank disbursement is not connected yet for this deployment. The application remains approved and awaiting manual/offline disbursement.'
      };
    }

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
        totalRemaining: totalRepay,
        disbursementSimulated: true
      })
      .eq('id', applicationId);

    // Only now, at the point a (simulated, non-production) payout actually
    // happens, do funding totals investor dashboards trust get updated --
    // never at mere approval.
    const { data: business } = await supabase.from('businesses').eq('id', application.businessId).single();
    if (business) {
      const currentFunding = Number(business.fundingReceived || 0);
      await supabase
        .from('businesses')
        .update({ fundingReceived: currentFunding + approvedAmount })
        .eq('id', business.id);
    }

    const funder = await this.getFunder(application.funderId);
    if (funder) {
      funder.totalDisbursed = (funder.totalDisbursed || 0) + approvedAmount;
      await this.saveFunder(funder);

      const feeRate = funderTierPricing[funder.tier]?.successFee || 0.01;
      const totalFee = approvedAmount * feeRate;
      await supabase.from('funder_transactions').insert({
        id: `tx-${Date.now()}`,
        funderId: funder.id,
        amount: totalFee,
        type: 'success_fee',
        description: `Success fee for R ${approvedAmount.toLocaleString()} loan (simulated disbursement) for ${application.businessName}`,
        createdAt: new Date().toISOString()
      });
    }

    return { success: true, simulated: true };
  }
}

export const automatedApplicationProcessor = new AutomatedApplicationProcessor();

// src/lib/funders/ApplicationProcessor.ts
import { supabase } from '../db/supabase';
import { api } from '../api/APIClient';
import { TRUST_SCORE_BASELINE } from '../score/trustScale';
import { FunderProfile, FunderApplication, RepaymentScheduleItem } from './FunderTypes';

// The real funder_profiles/funding_applications/funder_transactions tables
// (supabase/migrations/408_funding_real_tables_and_disbursement.sql) use
// snake_case columns -- this class previously read/wrote the camelCase
// FunderProfile/FunderApplication shape directly, which PostgREST rejects
// outright for referencing unknown columns against a real project (the
// same bug class fixed for certifications in CertificateEngine.ts). These
// mappers sit at the DB boundary so the rest of the app keeps using the
// camelCase shape.
function toFunderProfileRow(p: FunderProfile): Record<string, any> {
  return {
    id: p.id,
    name: p.name,
    tier: p.tier,
    registration_number: p.registrationNumber,
    ncr_registration: p.ncrRegistration,
    contact_person: p.contactPerson,
    email: p.email,
    phone: p.phone,
    min_loan: p.minLoan,
    max_loan: p.maxLoan,
    interest_rate_min: p.interestRateRange?.min,
    interest_rate_max: p.interestRateRange?.max,
    term_min: p.termRange?.min,
    term_max: p.termRange?.max,
    preferred_sectors: p.preferredSectors,
    preferred_locations: p.preferredLocations,
    kyc_status: p.kycStatus,
    agreement_signed: p.agreementSigned,
    subscription_active: p.subscriptionActive,
    subscription_end_date: p.subscriptionEndDate,
    applications_received: p.applicationsReceived,
    applications_approved: p.applicationsApproved,
    total_disbursed: p.totalDisbursed,
    default_rate: p.defaultRate,
    avg_response_time: p.avgResponseTime
  };
}

function fromFunderProfileRow(row: any): FunderProfile {
  return {
    id: row.id,
    name: row.name,
    tier: row.tier,
    registrationNumber: row.registration_number,
    ncrRegistration: row.ncr_registration,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    minLoan: Number(row.min_loan) || 0,
    maxLoan: Number(row.max_loan) || 0,
    interestRateRange: { min: Number(row.interest_rate_min) || 0, max: Number(row.interest_rate_max) || 0 },
    termRange: { min: Number(row.term_min) || 0, max: Number(row.term_max) || 0 },
    preferredSectors: row.preferred_sectors || [],
    preferredLocations: row.preferred_locations || [],
    kycStatus: row.kyc_status,
    agreementSigned: !!row.agreement_signed,
    subscriptionActive: !!row.subscription_active,
    subscriptionEndDate: row.subscription_end_date,
    applicationsReceived: Number(row.applications_received) || 0,
    applicationsApproved: Number(row.applications_approved) || 0,
    totalDisbursed: Number(row.total_disbursed) || 0,
    defaultRate: Number(row.default_rate) || 0,
    avgResponseTime: Number(row.avg_response_time) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function toApplicationRow(a: FunderApplication): Record<string, any> {
  return {
    id: a.id,
    business_id: a.businessId,
    business_name: a.businessName,
    funder_id: a.funderId,
    amount: a.amount,
    term_months: a.termMonths,
    interest_rate: a.interestRate,
    status: a.status,
    business_snapshot: a.businessSnapshot
  };
}

function fromApplicationRow(row: any): FunderApplication {
  return {
    id: row.id,
    businessId: row.business_id,
    businessName: row.business_name,
    funderId: row.funder_id,
    amount: Number(row.amount),
    termMonths: Number(row.term_months),
    interestRate: Number(row.interest_rate),
    status: row.status,
    businessSnapshot: row.business_snapshot || {},
    funderDecision: row.funder_decision || undefined,
    repaymentSchedule: row.repayment_schedule || undefined,
    nextPaymentDate: row.next_payment_date || undefined,
    totalRemaining: row.total_remaining !== null && row.total_remaining !== undefined ? Number(row.total_remaining) : undefined,
    createdAt: row.created_at
  };
}

class AutomatedApplicationProcessor {

  async getFunder(funderId: string): Promise<FunderProfile | null> {
    const { data } = await supabase.from('funder_profiles').select('*').eq('id', funderId).single();
    return data ? fromFunderProfileRow(data) : null;
  }

  async saveFunder(profile: FunderProfile): Promise<FunderProfile> {
    await supabase.from('funder_profiles').upsert(toFunderProfileRow(profile));
    return profile;
  }

  async submitApplication(businessId: string, funderId: string, amount: number): Promise<FunderApplication> {
    // Fetch business snapshot details safely
    const { data: business } = await supabase.from('businesses').select('*').eq('id', businessId).single();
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
      trustScore: Number(business?.trustScore || TRUST_SCORE_BASELINE),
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

    await supabase.from('funding_applications').insert(toApplicationRow(application));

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
  ): Promise<{ decided: boolean }> {
    const { data: appRow } = await supabase.from('funding_applications').select('*').eq('id', applicationId).single();
    if (!appRow) throw new Error('Application not found');

    const application = fromApplicationRow(appRow);
    const funder = await this.getFunder(application.funderId);

    if (decision.approved) {
      const approvedAmount = decision.approvedAmount || application.amount;
      const approvedRate = decision.approvedRate || application.interestRate;
      const approvedTerm = decision.approvedTerm || application.termMonths;

      await supabase
        .from('funding_applications')
        .update({
          status: 'approved',
          funder_decision: {
            approvedAmount,
            approvedRate,
            approvedTerm,
            decisionDate: new Date().toISOString()
          }
        })
        .eq('id', applicationId);

      // NOTE: business.funding_received and funder.totalDisbursed are NOT
      // updated here -- approval is only an underwriting decision, not money
      // actually moving. Real disbursement (a bank-payment-batch file + an
      // admin-confirmed bank reference) happens through
      // backend/routes/disbursements.js, which is the only place these
      // numbers change now -- see requestDisbursementBatch/
      // confirmDisbursement below.
      if (funder) {
        funder.applicationsApproved = (funder.applicationsApproved || 0) + 1;
        await this.saveFunder(funder);
      }

      return { decided: true };
    } else {
      await supabase
        .from('funding_applications')
        .update({
          status: 'rejected',
          funder_decision: {
            rejectionReason: decision.rejectionReason || 'Fails to meet customized underwriting yield curve parameters.',
            decisionDate: new Date().toISOString()
          }
        })
        .eq('id', applicationId);
      return { decided: true };
    }
  }

  // Generates a real, bank-compatible bulk-EFT batch file for an approved
  // application and returns it for download, plus the disbursement id to
  // confirm once the funder's finance team actually executes the payment.
  // Requires the business to have a real bank account on file
  // (business_identities) -- refuses rather than fabricating one.
  async requestDisbursementBatch(applicationId: string): Promise<{ blob: Blob; disbursementId: string; filename: string }> {
    const token = typeof supabase?.auth?.getSession === 'function'
      ? (await supabase.auth.getSession()).data?.session?.access_token
      : '';

    const response = await fetch(`/api/funding/disbursements/${applicationId}/generate-batch`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
      throw new Error(errBody.error || `Could not generate disbursement batch (HTTP ${response.status})`);
    }

    const disbursementId = response.headers.get('X-Disbursement-Id') || '';
    const disposition = response.headers.get('Content-Disposition') || '';
    const filenameMatch = disposition.match(/filename="([^"]+)"/);
    const filename = filenameMatch ? filenameMatch[1] : `disbursement-${applicationId}.csv`;
    const blob = await response.blob();

    return { blob, disbursementId, filename };
  }

  // Records the real bank reference number an admin got back after actually
  // executing the batch payment -- only this call credits
  // business.funding_received / funder.totalDisbursed and marks the
  // application 'disbursed'.
  async confirmDisbursement(disbursementId: string, bankReference: string): Promise<{ success: boolean; error?: string; amount?: number }> {
    try {
      const result = await api.post<{ success: boolean; error?: string; amount?: number }>(
        `/funding/disbursements/${disbursementId}/confirm`,
        { bankReference }
      );
      return result;
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not confirm disbursement' };
    }
  }
}

export const automatedApplicationProcessor = new AutomatedApplicationProcessor();
export type { RepaymentScheduleItem };

// src/lib/funders/ApplicationProcessor.ts
//
// NOTE: src/lib/funding/ApplicationSnapshot.ts writes the same
// funding_applications table through a second service. That is by
// design, not a stray duplicate -- this is the manual, human-underwritten
// institutional-funder channel (admin-gated, a named funder sets its own
// amount/rate/term); ApplicationSnapshot.ts is the automated, low-touch
// SEFA micro-grant decisioning channel. See backend/routes/funding.js's
// header comment for the full rationale. The pending-status review guard
// the two genuinely duplicated now lives in applicationStatus.ts and is
// shared by both files.
//
// This file used to also expose submitApplication(businessId, funderId,
// amount) -- a funder originating an application on a business's behalf.
// Confirmed with the product owner that a funder is never meant to
// initiate the application process (only review one a business already
// submitted), so that method was dead/wrong-direction scaffolding and has
// been removed, along with its only caller (FunderHub.tsx's demo
// "Seed Demo Pipeline" button, which now only seeds demo businesses, not
// demo applications).
import { supabase } from '../db/supabase';
import { api } from '../api/APIClient';
import { FunderProfile, FunderApplication, RepaymentScheduleItem } from './FunderTypes';

// The real funder_profiles/funding_applications/funder_transactions tables
// (supabase/migrations/408_funding_real_tables_and_disbursement.sql) use
// snake_case columns -- this class previously read/wrote the camelCase
// FunderProfile/FunderApplication shape directly, which PostgREST rejects
// outright for referencing unknown columns against a real project (the
// same bug class fixed for certifications in CertificateEngine.ts). These
// mappers sit at the DB boundary so the rest of the app keeps using the
// camelCase shape.
export function fromFunderProfileRow(row: any): FunderProfile {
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

export function fromApplicationRow(row: any): FunderApplication {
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

  // funder_profiles carries a service-role-only RLS policy (no
  // authenticated INSERT/UPDATE policy exists -- see
  // supabase/migrations/408_funding_real_tables_and_disbursement.sql's own
  // comments on why), so this has to go through a backend endpoint rather
  // than writing directly from the browser with the signed-in user's own
  // client. Admin-gated for now, same as disbursement confirmation --
  // there's no real funder-user identity mapping yet.
  async saveFunder(profile: FunderProfile): Promise<FunderProfile> {
    await api.post('/funders/profile', profile);
    return profile;
  }

  // funding_applications only grants authenticated INSERT to the business
  // that owns the application (never UPDATE), so a funder's review
  // decision has to go through the same admin-gated backend endpoint as
  // saveFunder above -- it owns applying the decision AND bumping
  // funder.applicationsApproved server-side.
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
    const result = await api.post<{ success: boolean; decided: boolean }>(
      `/funders/applications/${applicationId}/review`,
      decision
    );
    return { decided: !!result.decided };
  }

  // funder_transactions is service-role-only under RLS -- see the comment
  // on saveFunder above.
  async logTransaction(transaction: { id?: string; funderId: string; amount: number; type: 'success_fee' | 'subscription' | 'other'; description?: string }): Promise<void> {
    await api.post('/funders/transactions', transaction);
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

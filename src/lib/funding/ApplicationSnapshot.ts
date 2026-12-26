// src/lib/funding/ApplicationSnapshot.ts
//
// NOTE: src/lib/funders/ApplicationProcessor.ts writes the same
// funding_applications table through a second service. That is by
// design, not a stray duplicate: this file is the automated, low-touch
// SEFA micro-grant decisioning channel (self-service business applicant,
// no funder assigned, server-side auto-decisioning from a locked
// snapshot); ApplicationProcessor.ts is the manual, human-underwritten
// institutional-funder channel (admin-gated, a named funder sets its own
// amount/rate/term). Both converge deliberately on
// backend/routes/disbursements.js once an application reaches 'approved'.
// See backend/routes/funding.js's header comment for the full rationale.
// Logic the two genuinely duplicated -- the pending-status review guard
// and the real-business-state snapshot derivation -- now lives in
// applicationStatus.ts and businessSnapshot.ts and is shared by both
// files; don't reintroduce a second copy of either in this file.
import { createServerSupabaseClient } from '../supabase/serverClient';
import { TRUST_SCORE_BASELINE, isFundingReady } from '../score/trustScale';
import { buildAlternativeCreditFile, type AlternativeCreditFile } from './AlternativeCreditFile';
import { isApplicationDecisionFinal } from './applicationStatus';
import { computeBusinessFundingSnapshot } from './businessSnapshot';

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
    // Real multi-channel cash-flow data (AlternativeCreditFile.ts),
    // captured at application time for the funder/Ward Captain to see
    // alongside the trust score -- most applicants here are thin-file or
    // unbanked, so trustScore alone is a thinner signal than it looks.
    // Does not change the automated approve/refer/decline decision below;
    // it's additional context for a human reviewer, not a new gate.
    alternativeCreditFile?: AlternativeCreditFile;
  };
  createdAt: string;
}

export interface ReviewResult {
  decision: 'approved' | 'referred' | 'declined';
  reason: string;
  underwrittenRate: string;
  // Numeric form of underwrittenRate, for writing to the real
  // funding_applications.interest_rate column (NUMERIC, NOT NULL) --
  // the human-readable string alone can't be stored there.
  rateNumeric: number;
}

export class FundingApplicationService {
  
  async submitApplication(businessId: string, amount: number): Promise<FundingApplication> {
    const [currentState, alternativeCreditFile] = await Promise.all([
      this.getBusinessState(businessId),
      buildAlternativeCreditFile(businessId).catch((e) => {
        console.warn('[FundingApplicationService] alternative credit file build failed:', (e as Error).message);
        return undefined;
      })
    ]);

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
        taxCompliant: currentState.taxCompliant,
        alternativeCreditFile
      },
      createdAt: new Date().toISOString()
    };

    // The real funding_applications table (408_funding_real_tables_and_
    // disbursement.sql) uses snake_case columns and requires business_id,
    // term_months and interest_rate NOT NULL -- inserting the camelCase
    // `application` object directly (as this used to do) sent businessId/
    // snapshot/createdAt, none of which match a real column, and left the
    // NOT NULL term_months/interest_rate unset. That insert has always
    // failed outright against a real database. term_months is fixed at 12
    // -- this service evaluates eligibility, not negotiates a loan term;
    // interest_rate starts at 0 and is set to the real evaluated rate by
    // reviewApplication() below once a decision exists.
    await supabase.from('funding_applications').insert({
      id: application.id,
      business_id: businessId,
      business_name: currentState.businessName,
      amount,
      term_months: 12,
      interest_rate: 0,
      status: 'pending',
      business_snapshot: application.snapshot
    });

    return application;
  }

  // requestingBusinessId: the caller's own resolved business id. Without this
  // check, any authenticated user could pass an arbitrary applicationId and
  // trigger (or re-trigger) another business's funding decision -- the
  // decision itself can't be forged (it's computed from a locked snapshot,
  // not attacker input), but nothing stopped one business from peeking at
  // or forcing an early review of another's pending application.
  async reviewApplication(applicationId: string, requestingBusinessId?: string): Promise<ReviewResult> {
    const application = await this.getApplication(applicationId);
    if (!application) {
      return { decision: 'declined', reason: 'Application records not found.', underwrittenRate: 'N/A', rateNumeric: 0 };
    }
    if (requestingBusinessId && application.businessId !== requestingBusinessId) {
      return { decision: 'declined', reason: 'Application records not found.', underwrittenRate: 'N/A', rateNumeric: 0 };
    }

    // Evaluation relies exclusively on locked snapshot data, not live mutated stats
    const decision = this.evaluateApplication(application.snapshot);

    // See applicationStatus.ts: the evaluation above is deterministic from
    // the frozen snapshot, so `decision` is the same result either way;
    // only the write below is guarded.
    if (isApplicationDecisionFinal(application.status)) {
      return decision;
    }

    // funding_applications.status has a CHECK constraint allowing only
    // 'pending' | 'approved' | 'rejected' | 'disbursed' -- this service's
    // own 3-way decision ('approved' | 'referred' | 'declined') doesn't
    // map onto it 1:1. 'referred' stays 'pending' (it genuinely still
    // needs a human review, same as a fresh application); 'declined' maps
    // to the schema's 'rejected'. The full decision (including the
    // 'referred' distinction) is preserved in funder_decision regardless,
    // so nothing about the real decision is lost, only the raw DB status
    // column is narrowed to what the schema allows.
    const dbStatus = decision.decision === 'approved' ? 'approved' : decision.decision === 'declined' ? 'rejected' : 'pending';

    await supabase
      .from('funding_applications')
      .update({
        status: dbStatus,
        interest_rate: decision.rateNumeric,
        funder_decision: { decision: decision.decision, reason: decision.reason, underwrittenRate: decision.underwrittenRate },
        updated_at: new Date().toISOString()
      })
      .eq('id', applicationId);

    return decision;
  }

  private async getApplication(applicationId: string): Promise<FundingApplication | null> {
    const { data } = await supabase
      .from('funding_applications')
      .select('*')
      .eq('id', applicationId)
      .single();

    if (!data) return null;

    // Map the real snake_case row back onto this service's camelCase
    // interface -- a bare `data as FundingApplication` cast here used to
    // silently produce an object with no `.snapshot` (the real column is
    // `business_snapshot`), which made evaluateApplication() below throw
    // on `snapshot.trustScore` the moment a real row was ever read back.
    return {
      id: data.id,
      businessId: data.business_id,
      amount: Number(data.amount),
      status: data.status,
      snapshot: data.business_snapshot || {
        trustScore: 0,
        complianceScore: 0,
        monthlyRevenue: 0,
        businessAge: 0,
        registrationStatus: 'unregistered',
        taxCompliant: false
      },
      createdAt: data.created_at
    };
  }

  private evaluateApplication(snapshot: FundingApplication['snapshot']): ReviewResult {
    if (snapshot.trustScore < TRUST_SCORE_BASELINE) {
      return {
        decision: 'declined',
        reason: 'SMME trust scorecard falls below baseline qualification risk margin.',
        underwrittenRate: 'N/A',
        rateNumeric: 0
      };
    }
    if (!isFundingReady(snapshot.trustScore)) {
      return {
        decision: 'referred',
        reason: 'Standard risk bracket. Assigned to local Ward Captain for creditworthiness review.',
        underwrittenRate: '12.0% simple annual interest rate',
        rateNumeric: 12.0
      };
    }
    return {
      decision: 'approved',
      reason: 'Pristine compliance ledger. Fast-tracked for automated disbursement under SMME411 guidelines.',
      underwrittenRate: '7.5% subsidized annual rate',
      rateNumeric: 7.5
    };
  }

  // Reads the real businesses/bank_accounts/financial_transactions/
  // trust_score_history columns and hands them to businessSnapshot.ts's
  // computeBusinessFundingSnapshot() -- see that file for why (this used
  // to read business.registered/trustScore/bankAccountOpened/etc., none of
  // which are real columns, and the same derivation is now shared with
  // AutomatedApplicationProcessor.submitApplication() instead of being
  // reimplemented there).
  private async getBusinessState(businessId: string) {
    const { data } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();

    if (!data) return computeBusinessFundingSnapshot({ business: null, bankAccounts: [], transactions: [], trustScoreRow: null });

    const { data: bankAccounts } = await supabase
      .from('bank_accounts')
      .select('verification_status')
      .eq('business_id', businessId);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data: transactions } = await supabase
      .from('financial_transactions')
      .select('amount, transaction_type')
      .eq('business_id', businessId)
      .gte('transaction_date', thirtyDaysAgo);

    // businesses.trust_score is a stale snapshot -- written once at
    // onboarding and ad hoc by kazang.js, never by TrustScoreEngine.ts
    // (which only ever writes business_trust_scores/trust_score_history).
    // The one job that was meant to keep it in sync
    // (refresh_all_trust_scores(), 014_trust_score_algorithm.sql) calls a
    // different, superseded calculation function with zero real callers
    // anywhere in this app, so it never runs. Reading the real,
    // continuously-updated score instead, same source
    // monthly-performance-reports.js and bank-operating-layer.ts use.
    const { data: trustRow } = await supabase
      .from('trust_score_history')
      .select('overall_score')
      .eq('business_id', businessId)
      .order('calculated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    return computeBusinessFundingSnapshot({
      business: data,
      bankAccounts: bankAccounts || [],
      transactions: transactions || [],
      trustScoreRow: trustRow
    });
  }
}

export const fundingApplicationService = new FundingApplicationService();

// src/lib/funding/ApplicationSnapshot.ts
//
// NOTE: src/lib/funders/ApplicationProcessor.ts is a second, separate
// "funding application" model (snake_case DB rows mapped via
// fromFunderProfileRow, against funder_profiles/funding_applications).
// That one is the DB-schema-correct path -- it already fixed the
// camelCase/snake_case PostgREST mismatch this file's shape still has.
// Treat ApplicationProcessor.ts as canonical for new work until these
// two are reconciled into one model.
import { createServerSupabaseClient } from '../supabase/serverClient';
import { TRUST_SCORE_BASELINE, isFundingReady } from '../score/trustScale';
import { buildAlternativeCreditFile, type AlternativeCreditFile } from './AlternativeCreditFile';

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

    // Once this application has left 'pending' (an earlier review already
    // approved/rejected it, or it has since been disbursed), the outcome is
    // final -- re-running this must never overwrite the DB row again. The
    // evaluation above is deterministic from the frozen snapshot, so
    // `decision` is the same result either way; only the write is guarded.
    // Without this, calling /review a second time on an already-disbursed
    // application reset its status back to 'approved' (the decision is
    // still 'approved'), and backend/routes/disbursements.js's generate-
    // batch only checks for a PENDING second batch, not a prior CONFIRMED
    // one -- so that reset let an admin generate and confirm a second real
    // EFT payout for the same loan.
    if (application.status !== 'pending') {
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
      trustScore: TRUST_SCORE_BASELINE,
      complianceScore: 15,
      monthlyRevenue: 0,
      businessAge: 0,
      registrationStatus: 'unregistered',
      taxCompliant: false,
      businessName: 'SMME411 Trader'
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

    const isReg = !!data.cipc_active;
    let comp = 15;
    if (isReg) comp += 35;
    if (hasVerifiedBank) comp += 25;
    if (data.id_verified) comp += 25;

    const createdYear = data.created_at ? new Date(data.created_at).getFullYear() : new Date().getFullYear();

    return {
      trustScore: trustRow?.overall_score ?? TRUST_SCORE_BASELINE,
      complianceScore: comp,
      monthlyRevenue,
      businessAge: Math.max(0, new Date().getFullYear() - createdYear),
      registrationStatus: isReg ? 'registered' : 'unregistered',
      taxCompliant: !!data.sars_active,
      businessName: data.business_name || 'SMME411 Trader'
    };
  }
}

export const fundingApplicationService = new FundingApplicationService();

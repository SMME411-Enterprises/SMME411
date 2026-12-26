// src/lib/funding/businessSnapshot.ts
//
// "Real business data -> funding application snapshot" derivation, used by
// FundingApplicationService.submitApplication() (the automated SEFA
// micro-grant flow, ApplicationSnapshot.ts) to turn a business's real
// trust/compliance data into the frozen snapshot an application is decided
// from.
//
// A near-identical derivation used to be duplicated in
// AutomatedApplicationProcessor.submitApplication()
// (src/lib/funders/ApplicationProcessor.ts, the funder-side manual-review
// service) -- but that method read business.registered/trustScore/
// bankAccountOpened/permitStatus/monthlyRevenue/established, none of which
// are real columns (see 001_initial_schema.sql: the real columns are
// cipc_active, sars_active, trust_score, created_at, ...), so it always
// evaluated against the same synthetic fallback regardless of the
// business's actual state. That method has since been removed entirely:
// confirmed with the product owner that a funder is never meant to
// originate an application on a business's behalf, only review one a
// business already submitted. This derivation is pulled out into its own
// pure, I/O-free function anyway, so a second funder-side consumer doesn't
// quietly reintroduce the same bug if one is ever built.
import { TRUST_SCORE_BASELINE } from '../score/trustScale';

export interface BusinessSnapshotRow {
  cipc_active?: boolean | null;
  sars_active?: boolean | null;
  id_verified?: boolean | null;
  created_at?: string | null;
  business_name?: string | null;
}

export interface BusinessSnapshotInputs {
  business: BusinessSnapshotRow | null;
  bankAccounts: Array<{ verification_status?: string | null }>;
  transactions: Array<{ amount: number | string | null; transaction_type?: string | null }>;
  trustScoreRow: { overall_score?: number | null } | null;
}

export interface BusinessFundingSnapshot {
  trustScore: number;
  complianceScore: number;
  monthlyRevenue: number;
  businessAge: number;
  registrationStatus: 'registered' | 'unregistered';
  taxCompliant: boolean;
  businessName: string;
}

const EMPTY_SNAPSHOT: BusinessFundingSnapshot = {
  trustScore: TRUST_SCORE_BASELINE,
  complianceScore: 15,
  monthlyRevenue: 0,
  businessAge: 0,
  registrationStatus: 'unregistered',
  taxCompliant: false,
  businessName: 'SMME411 Trader'
};

export function computeBusinessFundingSnapshot(inputs: BusinessSnapshotInputs): BusinessFundingSnapshot {
  const { business, bankAccounts, transactions, trustScoreRow } = inputs;

  if (!business) {
    return { ...EMPTY_SNAPSHOT };
  }

  const hasVerifiedBank = (bankAccounts || []).some((a) => a?.verification_status === 'verified');

  const monthlyRevenue = (transactions || [])
    .filter((t) => t?.transaction_type === 'credit' || t?.transaction_type === 'deposit')
    .reduce((sum, t) => sum + Math.abs(Number(t?.amount) || 0), 0);

  const isReg = !!business.cipc_active;
  let complianceScore = 15;
  if (isReg) complianceScore += 35;
  if (hasVerifiedBank) complianceScore += 25;
  if (business.id_verified) complianceScore += 25;

  const createdYear = business.created_at ? new Date(business.created_at).getFullYear() : new Date().getFullYear();

  return {
    trustScore: trustScoreRow?.overall_score ?? TRUST_SCORE_BASELINE,
    complianceScore,
    monthlyRevenue,
    businessAge: Math.max(0, new Date().getFullYear() - createdYear),
    registrationStatus: isReg ? 'registered' : 'unregistered',
    taxCompliant: !!business.sars_active,
    businessName: business.business_name || 'SMME411 Trader'
  };
}

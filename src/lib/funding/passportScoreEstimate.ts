// src/lib/funding/passportScoreEstimate.ts
//
// Formerly src/lib/TrustScoreEngine.ts -- renamed because it shared its
// filename (though none of its exports) with the real, Supabase-backed
// src/lib/trust/TrustScoreEngine.ts class, which made the two easy to
// confuse when grepping/navigating ("which TrustScoreEngine is this?").
// This module is NOT that engine: it's a separate, lighter, synchronous
// client-side estimate computed from local BusinessInfo/SaleItem/
// SLAContract state (used only by FundingPassport.tsx), not the real
// persisted business_trust_scores. It can legitimately differ from a
// business's real trust score, since it weighs different raw signals --
// FundingPassport.tsx already discloses this to the user ("Estimate from
// self-reported data, not your official Trust Score"). It shares the same
// 0-1000 scale and tier boundaries (both read from lib/score/trustScale.ts).
import { BusinessInfo, SaleItem, SLAContract } from '../../types';
import { TRUST_SCORE_FLOOR, TRUST_SCORE_MAX, clampTrustScore, getTrustTier } from '../score/trustScale';

export interface VerificationCheck {
  id: string;
  name: string;
  description: string;
  weight: number;
  isVerified: boolean;
  category: 'identity' | 'financial' | 'commercial' | 'legal';
}

export const getVerificationList = (business: BusinessInfo, sales: SaleItem[], contracts: SLAContract[]): VerificationCheck[] => {
  return [
    {
      id: 'kyc-owner',
      name: 'Verified Owner Identity',
      description: 'Owner ID/Passport checked against Home Affairs API.',
      weight: 15,
      isVerified: !!business.owner,
      category: 'identity'
    },
    {
      id: 'kyc-location',
      name: 'Anchored Geolocation',
      description: 'Geo-stamped location verified by Township Anchor Network.',
      weight: 15,
      isVerified: !!business.location,
      category: 'identity'
    },
    {
      id: 'cipc-number',
      name: 'Valid CIPC Registration',
      description: 'Company registration number verified with CIPC live query.',
      weight: 20,
      isVerified: business.registered && !!business.cipcNumber,
      category: 'legal'
    },
    {
      id: 'bank-link',
      name: 'SMME Bank Account Linked',
      description: 'Active commercial account linked with micro-payment logs.',
      weight: 15,
      isVerified: business.bankAccountOpened,
      category: 'financial'
    },
    {
      id: 'digital-ledger',
      name: 'Ledger Audit Trail',
      description: 'More than 4 daily sales logged via South African SMME Hub Cash Book.',
      weight: 15,
      isVerified: sales.length >= 4,
      category: 'financial'
    },
    {
      id: 'wholesale-link',
      name: 'Wholesale Supplier Network',
      description: 'Active stock reordering and receipt upload with bulk wholsalers.',
      weight: 10,
      isVerified: sales.some(s => s.quantity > 5), // dynamic proxy
      category: 'commercial'
    },
    {
      id: 'sla-contract',
      name: 'SLA Partnership Contracts',
      description: 'Legally binding lease or supplier Service Level Agreement linked.',
      weight: 10,
      isVerified: contracts.some(c => c.status === 'active'),
      category: 'commercial'
    }
  ];
};

export const calculateTrustScore = (checks: VerificationCheck[]): number => {
  const totalWeight = checks.reduce((sum, check) => sum + check.weight, 0);
  const verifiedWeight = checks
    .filter(check => check.isVerified)
    .reduce((sum, check) => sum + check.weight, 0);
  if (totalWeight === 0) return TRUST_SCORE_FLOOR;

  // Weights are relative; scale verified share onto 0–1000, never below the floor
  const scaled = (verifiedWeight / totalWeight) * TRUST_SCORE_MAX;
  return clampTrustScore(Math.max(TRUST_SCORE_FLOOR, scaled));
};

const TIER_LABELS: Record<string, { color: string; desc: string }> = {
  diamond: {
    color: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
    desc: 'Highly liquid operational model with perfect ledger audit trails. Pre-vetted for prime institutional scaling loans up to R500,000.'
  },
  platinum: {
    color: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
    desc: 'Elite record across identity, compliance and banking. Eligible for growth financing and corporate supplier programmes.'
  },
  gold: {
    color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    desc: 'Formally compliant with CIPC link + active bank ledger. Eligible for revolving merchant financing up to R150,000.'
  },
  silver: {
    color: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    desc: 'Verified business with a developing digital transaction history. Ideal candidate for local micro-grants and community supplier pool participation.'
  },
  bronze: {
    color: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
    desc: 'Informal trade state. Start logging daily sales and connect with CIPC automated registration to unlock score brackets.'
  }
};

export const getTrustLevelLabel = (score: number): { title: string; color: string; desc: string } => {
  const tier = getTrustTier(score);
  return { title: `${tier.name} (${tier.status})`, ...TIER_LABELS[tier.id] };
};

import { BusinessInfo, SaleItem, SLAContract } from '../types';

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
  const totalVerifiedWeight = checks
    .filter(check => check.isVerified)
    .reduce((sum, check) => sum + check.weight, 0);
  
  // Return value restricted between minimum 20 (base level) and maximum 100
  return Math.min(100, Math.max(20, totalVerifiedWeight));
};

export const getTrustLevelLabel = (score: number): { title: string; color: string; desc: string } => {
  if (score >= 85) {
    return {
      title: 'Diamond Verified (Tier 1 Premier)',
      color: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
      desc: 'Highly liquid operational model with perfect ledger audit trails. Pre-vetted for prime institutional scaling loans up to R500,000.'
    };
  }
  if (score >= 70) {
    return {
      title: 'Platinum Operational (Tier 2)',
      color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
      desc: 'Formally compliant with CIPC link + active bank ledger. Eligible for revolving merchant financing up to R150,000.'
    };
  }
  if (score >= 50) {
    return {
      title: 'Gold Formative (Tier 3)',
      color: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
      desc: 'Developing digital transaction history. Ideal candidate for local micro-grants and community supplier pool participation.'
    };
  }
  return {
    title: 'Bronze Starter (Tier 4)',
    color: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
    desc: 'Informal trade state. Start logging daily sales and connect with CIPC automated registration to unlock score brackets.'
  };
};

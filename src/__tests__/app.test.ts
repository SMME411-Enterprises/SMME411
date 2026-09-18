import {
  getVerificationList,
  calculateTrustScore,
  getTrustLevelLabel,
} from '../lib/TrustScoreEngine';
import { BusinessInfo, SaleItem, SLAContract } from '../types';

const baseBusiness: BusinessInfo = {
  name: 'Gugulethu Spaza',
  owner: 'Thandiwe Nkosi',
  location: 'Gugulethu, Cape Town',
  registered: false,
  cipcNumber: '',
  beeLevel: '',
  vatRegistered: false,
  established: '2024',
  employees: 1,
  trustScore: 0,
  stage: 'informal' as BusinessInfo['stage'],
  bankAccountOpened: false,
  monthlyRevenue: 0,
  hasSLA: false,
  permitStatus: 'none',
};

const noSales: SaleItem[] = [];
const noContracts: SLAContract[] = [];

describe('TrustScoreEngine.getVerificationList', () => {
  it('leaves legal, financial and commercial checks unverified for a brand-new, unregistered business', () => {
    const checks = getVerificationList(baseBusiness, noSales, noContracts);
    const nonIdentityChecks = checks.filter((check) => check.category !== 'identity');
    expect(nonIdentityChecks.every((check) => !check.isVerified)).toBe(true);
  });

  it('verifies identity checks once owner and location are captured', () => {
    const checks = getVerificationList(baseBusiness, noSales, noContracts);
    const owner = checks.find((c) => c.id === 'kyc-owner');
    const location = checks.find((c) => c.id === 'kyc-location');
    expect(owner?.isVerified).toBe(true);
    expect(location?.isVerified).toBe(true);
  });

  it('requires both registration flag and CIPC number for CIPC verification', () => {
    const registeredNoCipc = { ...baseBusiness, registered: true, cipcNumber: '' };
    const checks = getVerificationList(registeredNoCipc, noSales, noContracts);
    expect(checks.find((c) => c.id === 'cipc-number')?.isVerified).toBe(false);

    const fullyRegistered = { ...baseBusiness, registered: true, cipcNumber: '2024/123456/07' };
    const checksVerified = getVerificationList(fullyRegistered, noSales, noContracts);
    expect(checksVerified.find((c) => c.id === 'cipc-number')?.isVerified).toBe(true);
  });

  it('verifies the digital ledger check once 4+ sales are logged', () => {
    const threeSales: SaleItem[] = Array.from({ length: 3 }, (_, i) => ({
      id: `s${i}`,
      item: 'Bread',
      quantity: 1,
      price: 20,
      cost: 12,
      time: '09:00',
      type: 'retail',
      date: '2026-01-01',
    }));
    const fourSales: SaleItem[] = [
      ...threeSales,
      { id: 's3', item: 'Milk', quantity: 1, price: 25, cost: 18, time: '10:00', type: 'retail', date: '2026-01-01' },
    ];

    expect(getVerificationList(baseBusiness, threeSales, noContracts).find((c) => c.id === 'digital-ledger')?.isVerified).toBe(false);
    expect(getVerificationList(baseBusiness, fourSales, noContracts).find((c) => c.id === 'digital-ledger')?.isVerified).toBe(true);
  });

  it('verifies the SLA contract check only when a contract is active', () => {
    const pending: SLAContract[] = [
      { id: 'c1', partnerName: 'Wholesaler A', type: 'Bulk Supply', slaParameters: 'n/a', status: 'pending_review', lastAuditTime: '2026-01-01' },
    ];
    const active: SLAContract[] = [
      { id: 'c2', partnerName: 'Wholesaler B', type: 'Bulk Supply', slaParameters: 'n/a', status: 'active', lastAuditTime: '2026-01-01' },
    ];

    expect(getVerificationList(baseBusiness, noSales, pending).find((c) => c.id === 'sla-contract')?.isVerified).toBe(false);
    expect(getVerificationList(baseBusiness, noSales, active).find((c) => c.id === 'sla-contract')?.isVerified).toBe(true);
  });
});

describe('TrustScoreEngine.calculateTrustScore', () => {
  it('applies the 20-point floor even when zero weight is verified', () => {
    const noChecksVerified = getVerificationList(baseBusiness, noSales, noContracts).map((check) => ({
      ...check,
      isVerified: false,
    }));
    expect(calculateTrustScore(noChecksVerified)).toBe(20);
  });

  it('sums only the identity weight (30) for a brand-new business with no other verifications', () => {
    const checks = getVerificationList(baseBusiness, noSales, noContracts);
    expect(calculateTrustScore(checks)).toBe(30);
  });

  it('sums the weights of verified checks, capped at 100', () => {
    const fullyVerifiedBusiness: BusinessInfo = {
      ...baseBusiness,
      registered: true,
      cipcNumber: '2024/123456/07',
      bankAccountOpened: true,
    };
    const heavySales: SaleItem[] = Array.from({ length: 5 }, (_, i) => ({
      id: `s${i}`,
      item: 'Stock',
      quantity: 10,
      price: 100,
      cost: 70,
      time: '09:00',
      type: 'wholesale',
      date: '2026-01-01',
    }));
    const activeContracts: SLAContract[] = [
      { id: 'c1', partnerName: 'Landlord', type: 'Store Rental', slaParameters: 'n/a', status: 'active', lastAuditTime: '2026-01-01' },
    ];

    const checks = getVerificationList(fullyVerifiedBusiness, heavySales, activeContracts);
    expect(calculateTrustScore(checks)).toBe(100);
  });
});

describe('TrustScoreEngine.getTrustLevelLabel', () => {
  it('classifies scores into the correct tier boundaries', () => {
    expect(getTrustLevelLabel(20).title).toContain('Bronze');
    expect(getTrustLevelLabel(50).title).toContain('Gold');
    expect(getTrustLevelLabel(70).title).toContain('Platinum');
    expect(getTrustLevelLabel(85).title).toContain('Diamond');
  });
});

// tests/unit/trust/compliance-status-consistency.test.tsx
//
// ComplianceWidget.tsx used to re-derive CIPC/SARS verification with a
// weaker heuristic than ComplianceStatusBadge.tsx: any typed CIPC/SARS
// number over 3 characters, or a self-declared "registered"/
// "vatRegistered" flag, counted as VERIFIED/ACTIVE there, even when the
// real cipc_verified/sars_active flags were false or absent -- so the
// same business could show "compliant" in one widget and "unverified" in
// another on the same dashboard. Both now share one real check
// (lib/compliance/complianceStatus.ts). These tests pin that a business
// with an unverified CIPC/SARS status (despite having typed numbers in,
// or self-declared as registered) reads as unverified everywhere.
import { render, screen } from '@testing-library/react';
import { ComplianceWidget } from '../../../src/components/dashboard/widgets/ComplianceWidget';
import { isCipcVerified, isSarsActive } from '../../../src/lib/compliance/complianceStatus';
import { BusinessInfo } from '../../../src/types';

const UNVERIFIED_BUT_SELF_DECLARED: Partial<BusinessInfo> = {
  registered: true, // self-declared during onboarding
  vatRegistered: true, // self-declared during onboarding
  cipcNumber: '2021/123456/07', // typed in, > 3 chars
  sarsNumber: '9012345678', // typed in, > 3 chars
  cipc_verified: false, // but NOT independently confirmed
  sars_active: false, // but NOT independently confirmed
};

describe('CIPC/SARS verification is consistent between ComplianceWidget and ComplianceStatusBadge', () => {
  it('the shared helper does not treat a self-declared/typed-in business as verified', () => {
    expect(isCipcVerified(UNVERIFIED_BUT_SELF_DECLARED)).toBe(false);
    expect(isSarsActive(UNVERIFIED_BUT_SELF_DECLARED)).toBe(false);
  });

  it('ComplianceWidget shows UNREGISTERED/INACTIVE for a self-declared but unverified business, not VERIFIED/ACTIVE', () => {
    render(<ComplianceWidget businessInfo={UNVERIFIED_BUT_SELF_DECLARED as BusinessInfo} />);
    expect(screen.getByText('UNREGISTERED')).toBeInTheDocument();
    expect(screen.getByText('INACTIVE')).toBeInTheDocument();
  });

  it('an explicitly verified business reads as verified', () => {
    const verified: Partial<BusinessInfo> = { ...UNVERIFIED_BUT_SELF_DECLARED, cipc_verified: true, sars_active: true };
    expect(isCipcVerified(verified)).toBe(true);
    expect(isSarsActive(verified)).toBe(true);
  });

  it('defaults an unrated business to "Not Rated", not the best possible B-BBEE level', () => {
    render(<ComplianceWidget businessInfo={{ ...UNVERIFIED_BUT_SELF_DECLARED, beeLevel: undefined } as BusinessInfo} />);
    expect(screen.getByText('Not Rated')).toBeInTheDocument();
    expect(screen.queryByText('Level 1 B-BBEE')).not.toBeInTheDocument();
  });
});

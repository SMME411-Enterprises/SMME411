import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PortfolioMap } from '../../../src/components/funding/funder-hub/PortfolioMap';

const businesses = [
  { id: 'biz-1', location: 'Vilakazi St, Soweto, Gauteng' },
  { id: 'biz-2', province: 'Western Cape' },
  { id: 'biz-3', location: 'Somewhere not in any known table' }
];

function makeLoan(overrides: Partial<any>) {
  return {
    id: overrides.id || 'loan-1',
    businessId: overrides.businessId || 'biz-1',
    businessName: overrides.businessName || 'Mama Thandi Spaza',
    funderId: 'funder-1',
    amount: 5000,
    termMonths: 6,
    interestRate: 12,
    status: 'disbursed',
    businessSnapshot: { trustScore: 700, monthlyRevenue: 10000, businessAge: 2, complianceScore: 80, registrationStatus: 'registered' },
    totalRemaining: 4000,
    createdAt: new Date().toISOString(),
    nextPaymentDate: overrides.nextPaymentDate,
    ...overrides
  };
}

describe('PortfolioMap', () => {
  it('shows an empty state with no loans', () => {
    render(<PortfolioMap loans={[]} businesses={businesses} />);
    expect(screen.getByText(/no active outlays to map yet/i)).toBeInTheDocument();
  });

  it('separates mappable loans from ones whose business location cannot be geocoded', () => {
    const loans = [
      makeLoan({ id: 'loan-1', businessId: 'biz-1', businessName: 'Mama Thandi Spaza' }),
      makeLoan({ id: 'loan-2', businessId: 'biz-3', businessName: 'Mystery Traders' })
    ];
    render(<PortfolioMap loans={loans} businesses={businesses} />);
    expect(screen.getByText(/couldn't be placed on the map/i)).toBeInTheDocument();
    expect(screen.getByText(/Mystery Traders/)).toBeInTheDocument();
  });

  it('computes real regional concentration from geocoded positions, not invented figures', () => {
    const loans = [
      makeLoan({ id: 'loan-1', businessId: 'biz-1', businessName: 'Soweto Spaza', totalRemaining: 3000 }),
      makeLoan({ id: 'loan-2', businessId: 'biz-2', businessName: 'Cape Store', totalRemaining: 7000 })
    ];
    render(<PortfolioMap loans={loans} businesses={businesses} />);
    expect(screen.getByText('Soweto')).toBeInTheDocument();
    expect(screen.getByText('Western Cape')).toBeInTheDocument();
  });

  it('shows outstanding balance for a selected, geocoded loan when its pin is clicked', () => {
    const loans = [makeLoan({ id: 'loan-1', businessId: 'biz-1', businessName: 'Mama Thandi Spaza', totalRemaining: 4000 })];
    const { container } = render(<PortfolioMap loans={loans} businesses={businesses} />);
    const pin = container.querySelector('svg g');
    expect(pin).not.toBeNull();
    fireEvent.click(pin as Element);
    expect(screen.getByText(/R 4,000/)).toBeInTheDocument();
  });
});

// tests/unit/investment/investment-cards-rendering.test.tsx
//
// InvestmentCards.tsx and FourTrackComparison.tsx used to each hardcode
// their own copy of IRR/MOIC/term/deployment-size figures, independently
// of src/lib/investment/tracks/index.ts (the data model InvestmentCalculator
// actually computes from). That triplication is exactly how the
// Speedpoint card's "5,050" vs "5,000" unit-count typo happened: nothing
// forced the three copies to agree. These tests render the cards and
// comparison table and assert the on-screen figures come from
// investmentTracks, so a future edit to the data model can't silently
// drift out of sync with what investors actually see.
import { render, screen } from '@testing-library/react';
import { SpazaFranchiseCard, SpeedpointDevicesCard } from '../../../src/components/investment/InvestmentCards';
import { FourTrackComparisonTable } from '../../../src/components/investment/FourTrackComparison';
import { investmentTracks } from '../../../src/lib/investment/tracks';

function trackById(id: string) {
  const track = investmentTracks.find((t) => t.id === id);
  if (!track) throw new Error(`No investment track with id ${id}`);
  return track;
}

// toLocaleString('en-ZA') groups thousands with U+00A0 (non-breaking
// space), but @testing-library's default text normalizer collapses all
// whitespace (including U+00A0) in the DOM to plain spaces before
// matching. Apply the same collapse here so the expected string compares
// equal to what getByText actually sees.
function rand(amount: number): string {
  return `R ${amount.toLocaleString('en-ZA').replace(/\s/g, ' ')}`;
}

describe('Investment pitch cards render figures sourced from investmentTracks', () => {
  test('SpazaFranchiseCard shows the track model\'s IRR/MOIC/term/deployment, not an independent copy', () => {
    const spaza = trackById('spaza_franchise');
    render(<SpazaFranchiseCard selected={false} onSelect={() => {}} />);

    expect(screen.getByText(`${spaza.targetIRR}%`)).toBeInTheDocument();
    expect(screen.getByText(`${spaza.targetMOIC}x`)).toBeInTheDocument();
    expect(screen.getByText(`${spaza.timeHorizon} Yrs`)).toBeInTheDocument();
    expect(screen.getByText(rand(spaza.maxInvestment))).toBeInTheDocument();
  });

  test('SpeedpointDevicesCard no longer shows the stale "5,050" unit-count typo', () => {
    render(<SpeedpointDevicesCard selected={false} onSelect={() => {}} />);
    expect(screen.queryByText(/5,050/)).not.toBeInTheDocument();
    expect(screen.getByText(/Deploy 5,000 physical machines/)).toBeInTheDocument();
  });

  test('FourTrackComparisonTable shows each track\'s real figures from investmentTracks', () => {
    const spaza = trackById('spaza_franchise');
    const ecosystem = trackById('full_ecosystem');
    render(<FourTrackComparisonTable />);

    // Pick figures that are unique across the four columns so a single
    // getByText match proves the table is reading the real per-track
    // value, not coincidentally matching a different track's number.
    expect(screen.getByText(`${spaza.targetIRR}%`)).toBeInTheDocument();
    expect(screen.getByText(rand(ecosystem.maxInvestment))).toBeInTheDocument();
    expect(screen.getByText(`${ecosystem.timeHorizon} Years`)).toBeInTheDocument();
  });

  test('FourTrackComparisonTable shows each track\'s real lock-up and exit mechanism from investmentTracks', () => {
    const gateway = trackById('payment_gateway');
    const ecosystem = trackById('full_ecosystem');
    render(<FourTrackComparisonTable />);

    // Gateway's 3-year lock-up is the shortest and unique across the four
    // columns, so a single match proves this is the real per-track value.
    expect(screen.getByText(`${gateway.exitTerms.lockupYears} Yrs`)).toBeInTheDocument();
    expect(screen.getByText(ecosystem.exitTerms.mechanism)).toBeInTheDocument();
  });
});

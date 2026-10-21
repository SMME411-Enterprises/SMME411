// tests/unit/investment/investment-calculator-exit-terms.test.tsx
//
// InvestmentCalculator's generated term sheet model previously said
// nothing about how or when an investor could actually exit -- it listed
// a document ID, a liquidity preference, and an estimated share count,
// but no exit mechanism or lock-up at all. This test guards the new
// "EXIT TERMS" line the generated sheet now shows, sourced from the
// track's own exitTerms rather than a separately hardcoded string.
import { render, screen, act } from '@testing-library/react';
import { InvestmentCalculator } from '../../../src/components/investment/InvestmentCalculator';
import { investmentTracks } from '../../../src/lib/investment/tracks';

describe('InvestmentCalculator generated term sheet', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('shows the selected track\'s real exit mechanism and lock-up, not a hardcoded placeholder', async () => {
    const speedpoint = investmentTracks.find((t) => t.id === 'speedpoint_devices')!;
    render(<InvestmentCalculator selectedTrackId="speedpoint_devices" />);

    screen.getByText('Generate Underwriting Term Sheet').click();

    await act(async () => {
      jest.advanceTimersByTime(1800);
    });

    expect(screen.getByText(
      `${speedpoint.exitTerms.mechanism} (from Year ${speedpoint.exitTerms.lockupYears}, full-term Year ${speedpoint.timeHorizon})`
    )).toBeInTheDocument();
  });
});

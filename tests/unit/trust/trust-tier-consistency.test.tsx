// tests/unit/trust/trust-tier-consistency.test.tsx
//
// Three independent places used to decide which trust tier (Bronze/Silver/
// Gold/Platinum/Diamond) a score belongs to: trustScale.ts's TRUST_TIERS
// (600/750/850/950), TrustScoreEngine.ts's private getLevel (its own
// hardcoded copy of the same boundaries), and TrustBadge.tsx (which had
// drifted to 450/600/750/900 -- a score of 900 rendered "Diamond" there
// but "Platinum" everywhere else). TrustBadge and TrustScoreEngine.getLevel
// now both delegate to trustScale.ts's getTrustTier instead of keeping
// their own copies; these tests render/exercise each of the three and
// assert they agree on tier for every boundary score, so a future
// hardcoded threshold creeping back in fails here immediately.
import { render, screen } from '@testing-library/react';
import TrustBadge from '../../../src/components/trust/TrustBadge';
import { TrustScoreEngine } from '../../../src/lib/trust/TrustScoreEngine';
import { getTrustTier } from '../../../src/lib/score/trustScale';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn().mockReturnValue({}),
}));

const BOUNDARY_SCORES = [0, 599, 600, 749, 750, 849, 850, 949, 950, 1000];

describe('Trust tier agreement across TrustBadge, TrustScoreEngine, and trustScale', () => {
  it.each(BOUNDARY_SCORES)('TrustScoreEngine.getLevel(%d) matches trustScale.getTrustTier', (score) => {
    const engine = new TrustScoreEngine();
    const expectedTier = getTrustTier(score).id.toUpperCase();
    expect((engine as any).getLevel(score)).toBe(expectedTier);
  });

  it.each(BOUNDARY_SCORES)('TrustBadge renders the canonical tier label for score %d', (score) => {
    const expectedTierName = getTrustTier(score).name; // e.g. 'Bronze'
    render(<TrustBadge level="" trustScore={score} showScore={false} />);
    expect(screen.getByText(new RegExp(`${expectedTierName} Trust`, 'i'))).toBeInTheDocument();
  });
});

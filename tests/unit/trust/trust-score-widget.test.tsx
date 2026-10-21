// tests/unit/trust/trust-score-widget.test.tsx
//
// TrustScoreWidget.tsx used to show a fabricated mid-tier "650 / Good"
// score (score = businessInfo?.trustScore || 650) for ANY business with
// no real score, plus two always-green "Identity Verified +150 pts" /
// "CIPC Verified +200 pts" checks that were hardcoded true regardless of
// the business's real verification state. These tests guard the honest
// replacement: a zero/unscored business reads as Unverified, and each
// checklist item reflects the business's real cipc_verified/sars_active/
// bankAccountOpened flags.
import { render, screen } from '@testing-library/react';
import { TrustScoreWidget } from '../../../src/components/dashboard/widgets/TrustScoreWidget';
import { BusinessInfo } from '../../../src/types';

describe('TrustScoreWidget', () => {
  it('shows an honest Unverified/0 state for a business with no real score, not a fabricated 650', () => {
    render(<TrustScoreWidget businessInfo={{ trustScore: 0 } as BusinessInfo} />);
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('Unverified')).toBeInTheDocument();
    expect(screen.queryByText('650')).not.toBeInTheDocument();
  });

  it('shows an honest Unverified/0 state when businessInfo is entirely missing', () => {
    render(<TrustScoreWidget />);
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('Unverified')).toBeInTheDocument();
  });

  it('marks each checklist item Pending, not Verified, when the real flags are false', () => {
    render(<TrustScoreWidget businessInfo={{ trustScore: 300, cipc_verified: false, sars_active: false, bankAccountOpened: false } as BusinessInfo} />);
    expect(screen.getByText('Verifications active: 0/3')).toBeInTheDocument();
    expect(screen.queryByText('Verified')).not.toBeInTheDocument();
  });

  it('marks a checklist item Verified only when its real flag is true', () => {
    render(<TrustScoreWidget businessInfo={{ trustScore: 650, cipc_verified: true, sars_active: false, bankAccountOpened: false } as BusinessInfo} />);
    expect(screen.getByText('Verifications active: 1/3')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
  });
});

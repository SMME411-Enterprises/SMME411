// Unit tests for the SMME411 Trust Score scale (0-1000)
import {
  FUNDING_READY_SCORE,
  TRUST_SCORE_MAX,
  TRUST_TIERS,
  clampTrustScore,
  formatTrustScore,
  getTrustTier,
  isFundingReady,
  migrateLegacyTrustScore,
  pointsToNextTier,
} from '../lib/score/trustScale';
import { calculateTrustScore, getTrustLevelLabel, VerificationCheck } from '../lib/TrustScoreEngine';

// Declare type safety for unit testing globals
declare const describe: (name: string, fn: () => void) => void;
declare const it: (name: string, fn: () => void) => void;
declare const expect: (actual: any) => { toBe: (expected: any) => void; toEqual: (expected: any) => void };

const check = (weight: number, isVerified: boolean): VerificationCheck => ({
  id: `c-${weight}-${isVerified}`,
  name: 'check',
  description: '',
  weight,
  isVerified,
  category: 'identity',
});

describe('Trust Score tiers', () => {
  it('maps each boundary to the documented tier', () => {
    expect(getTrustTier(0).name).toBe('Bronze');
    expect(getTrustTier(599).name).toBe('Bronze');
    expect(getTrustTier(600).name).toBe('Silver');
    expect(getTrustTier(749).name).toBe('Silver');
    expect(getTrustTier(750).name).toBe('Gold');
    expect(getTrustTier(849).name).toBe('Gold');
    expect(getTrustTier(850).name).toBe('Platinum');
    expect(getTrustTier(949).name).toBe('Platinum');
    expect(getTrustTier(950).name).toBe('Diamond');
    expect(getTrustTier(1000).name).toBe('Diamond');
  });

  it('covers 0-1000 with no gaps or overlaps', () => {
    expect(TRUST_TIERS[0].min).toBe(0);
    expect(TRUST_TIERS[TRUST_TIERS.length - 1].max).toBe(TRUST_SCORE_MAX);
    for (let i = 1; i < TRUST_TIERS.length; i++) {
      expect(TRUST_TIERS[i].min).toBe(TRUST_TIERS[i - 1].max + 1);
    }
  });

  it('reports points to the next tier', () => {
    expect(pointsToNextTier(450)).toBe(150);
    expect(pointsToNextTier(980)).toBe(0);
  });
});

describe('Trust Score limits', () => {
  it('clamps out-of-range and invalid values', () => {
    expect(clampTrustScore(-20)).toBe(0);
    expect(clampTrustScore(1200)).toBe(1000);
    expect(clampTrustScore(NaN)).toBe(0);
  });

  it('treats 700 as funding-ready', () => {
    expect(FUNDING_READY_SCORE).toBe(700);
    expect(isFundingReady(699)).toBe(false);
    expect(isFundingReady(700)).toBe(true);
  });

  it('formats scores out of 1000', () => {
    expect(formatTrustScore(735)).toBe('735/1000');
  });
});

describe('Legacy score migration', () => {
  it('scales 0-100 scores up and leaves 0-1000 scores alone', () => {
    expect(migrateLegacyTrustScore(45)).toBe(450);
    expect(migrateLegacyTrustScore(100)).toBe(1000);
    expect(migrateLegacyTrustScore(720)).toBe(720);
    expect(migrateLegacyTrustScore(undefined)).toBe(undefined);
  });
});

describe('Verification engine', () => {
  it('scores all checks verified as 1000', () => {
    expect(calculateTrustScore([check(60, true), check(40, true)])).toBe(1000);
  });

  it('scales partial verification onto 0-1000', () => {
    expect(calculateTrustScore([check(70, true), check(30, false)])).toBe(700);
  });

  it('never drops below the floor', () => {
    expect(calculateTrustScore([check(100, false)])).toBe(200);
  });

  it('labels scores with the shared tier names', () => {
    expect(getTrustLevelLabel(760).title).toBe('Gold (Trusted)');
  });
});

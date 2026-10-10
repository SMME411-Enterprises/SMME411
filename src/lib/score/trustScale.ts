// src/lib/score/trustScale.ts
// Single source of truth for the Trust Score scale (0–1000), its tiers and thresholds.
// Every component, engine and server route should read limits from here instead of hardcoding them.

export const TRUST_SCORE_MIN = 0;
export const TRUST_SCORE_MAX = 1000;

/** Score a newly registered business starts on before any verification. */
export const TRUST_SCORE_BASELINE = 450;

/** Lowest score a business can be pushed down to by the verification engine. */
export const TRUST_SCORE_FLOOR = 200;

/** Score from which a business counts as funding-ready (with bank verification). */
export const FUNDING_READY_SCORE = 700;

/** Legacy scores were stored on 0–100; anything at or below this is treated as legacy when migrating stored data. */
export const LEGACY_SCALE_MAX = 100;

export type TrustTierId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export interface TrustTier {
  id: TrustTierId;
  name: string;
  status: string;
  min: number;
  max: number;
}

// Ordered lowest to highest. Ranges are inclusive and contiguous across 0–1000.
export const TRUST_TIERS: readonly TrustTier[] = [
  { id: 'bronze', name: 'Bronze', status: 'Registered', min: 0, max: 599 },
  { id: 'silver', name: 'Silver', status: 'Verified', min: 600, max: 749 },
  { id: 'gold', name: 'Gold', status: 'Trusted', min: 750, max: 849 },
  { id: 'platinum', name: 'Platinum', status: 'Elite', min: 850, max: 949 },
  { id: 'diamond', name: 'Diamond', status: 'Champion', min: 950, max: 1000 },
];

export const clampTrustScore = (score: number): number => {
  if (!Number.isFinite(score)) return TRUST_SCORE_MIN;
  return Math.round(Math.min(TRUST_SCORE_MAX, Math.max(TRUST_SCORE_MIN, score)));
};

export const getTrustTier = (score: number): TrustTier => {
  const s = clampTrustScore(score);
  for (let i = TRUST_TIERS.length - 1; i >= 0; i--) {
    if (s >= TRUST_TIERS[i].min) return TRUST_TIERS[i];
  }
  return TRUST_TIERS[0];
};

export const getNextTrustTier = (score: number): TrustTier | null => {
  const current = getTrustTier(score);
  const idx = TRUST_TIERS.findIndex(t => t.id === current.id);
  return TRUST_TIERS[idx + 1] ?? null;
};

/** Points still needed to reach the next tier, or 0 at Diamond. */
export const pointsToNextTier = (score: number): number => {
  const next = getNextTrustTier(score);
  return next ? next.min - clampTrustScore(score) : 0;
};

export const isFundingReady = (score: number): boolean => clampTrustScore(score) >= FUNDING_READY_SCORE;

/** Score as a 0–100 percentage, for progress bars and widths. */
export const trustScorePercent = (score: number): number => (clampTrustScore(score) / TRUST_SCORE_MAX) * 100;

export const formatTrustScore = (score: number): string => `${clampTrustScore(score)}/${TRUST_SCORE_MAX}`;

/**
 * Convert a stored score that may still be on the legacy 0–100 scale.
 * Only for one-off migration of stored data: live scores never fall to 100 or below
 * because the engine floors them at TRUST_SCORE_FLOOR.
 */
export const migrateLegacyTrustScore = (score: unknown): number | undefined => {
  if (score === null || score === undefined || score === '') return undefined;
  const n = Number(score);
  if (!Number.isFinite(n)) return undefined;
  return clampTrustScore(n <= LEGACY_SCALE_MAX ? n * 10 : n);
};

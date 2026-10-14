// src/lib/directory/ranking-engine.ts

export interface RankingFactors {
  verificationLevel: number;  // 0-100
  dnaCompletion: number;      // 0-100
  fundingReadiness: number;   // 0-100
  reviewScore: number;        // 0-5
  communityParticipation: number; // 0-100
}

export function calculateRanking(factors: RankingFactors): number {
  const weights = {
    verificationLevel: 0.30,
    dnaCompletion: 0.25,
    fundingReadiness: 0.20,
    reviewScore: 0.15,
    communityParticipation: 0.10
  };
  
  // Normalize review score from 0-5 to 0-100
  const normalizedReviews = (factors.reviewScore / 5) * 100;
  
  const score = 
    (factors.verificationLevel * weights.verificationLevel) +
    (factors.dnaCompletion * weights.dnaCompletion) +
    (factors.fundingReadiness * weights.fundingReadiness) +
    (normalizedReviews * weights.reviewScore) +
    (factors.communityParticipation * weights.communityParticipation);
  
  return Math.round(score);
}

export function getRankingTier(score: number): string {
  if (score >= 90) return 'Platinum';
  if (score >= 75) return 'Gold';
  if (score >= 60) return 'Silver';
  if (score >= 40) return 'Bronze';
  return 'Standard';
}

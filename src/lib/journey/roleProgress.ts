// src/lib/journey/roleProgress.ts
//
// Progressive-disclosure signals for the 3 roles (of 6) that have a real,
// already-populated, server-written progress signal to gate on: investor,
// agency, field agent. Each role's real signal is a different shape, unlike
// the trader's single 0-1000 trust score, so this is three independent
// functions rather than one shared id->tier map (see
// src/lib/journey/featureVisibility.ts for that one).
//
// Municipal and admin deliberately have no equivalent here: there is no
// real per-account signal to gate on for either role today (see the plan
// this was built from) -- inventing one would repeat the exact kind of
// fabrication this codebase has been removing elsewhere.

export type InvestorTier = 'new' | 'underwriting' | 'disbursing';

export function getInvestorTier(profile: { applications_approved?: number | null; total_disbursed?: number | null }): InvestorTier {
  const approved = profile.applications_approved ?? 0;
  const disbursed = profile.total_disbursed ?? 0;
  if (disbursed > 0) return 'disbursing';
  if (approved >= 1) return 'underwriting';
  return 'new';
}

export type AgencyTier = 'pending' | 'active' | 'verified';

export function getAgencyTier(partner: { status?: string | null }, verifiedReferralCount: number): AgencyTier {
  if (partner.status !== 'active') return 'pending';
  if (verifiedReferralCount >= 1) return 'verified';
  return 'active';
}

export type FieldAgentTier = 'bronze' | 'silver' | 'gold';

export function getFieldAgentTier(onboardedCount: number): FieldAgentTier {
  if (onboardedCount >= 30) return 'gold';
  if (onboardedCount >= 10) return 'silver';
  return 'bronze';
}

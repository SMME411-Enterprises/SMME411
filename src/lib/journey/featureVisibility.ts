// src/lib/journey/featureVisibility.ts
//
// NOTE: src/lib/journeys/journey-map.ts is a distinct module -- that one
// is a static step/screen map per onboarding stage ("I'm Registering",
// "I'm Starting"...), not the Trust-Score-driven progressive-disclosure
// engine this directory (src/lib/journey/) holds.
//
// The single, coordinated source of truth for which nav categories and
// sub-tabs a trader can currently see, replacing three previously
// uncoordinated systems:
//   1. SimplifiedNavigation.tsx's FEATURE_REVEAL/getVisibleFeatures, which
//      only gated the 7 top-level nav categories -- every sub-tab inside
//      an unlocked category (business alone has 13) was fully reachable
//      with zero further gating.
//   2. BusinessStage (idea->scaling), which never actually gated
//      visibility anywhere -- purely a cosmetic label/missions-list input.
//   3. JourneyNavigation.tsx's own ad hoc readiness thresholds, built at
//      its call site with numbers that disagreed with (1) (e.g. its
//      fundingReady required trustScore >=750 while the real Funding
//      category itself unlocked at >=600).
// Everything here is keyed off the one real, already-canonical signal --
// trust score, via trustScale.ts's getTrustTier -- so the nav, the content
// it guards, and any progress widget all agree by construction.
import { getTrustTier, TRUST_TIERS, type TrustTierId } from '../score/trustScale';

export type UnlockTier = TrustTierId;

const TIER_RANK: Record<UnlockTier, number> = Object.fromEntries(
  TRUST_TIERS.map((t, i) => [t.id, i])
) as Record<UnlockTier, number>;

// Primary nav categories -- same tiers SimplifiedNavigation.tsx's
// FEATURE_REVEAL already used (bronze: home/business/trust/learn/
// community, silver: +funding, gold: +marketplace).
const CATEGORY_TIER: Record<string, UnlockTier> = {
  home: 'bronze',
  business: 'bronze',
  trust: 'bronze',
  learn: 'bronze',
  community: 'bronze',
  funding: 'silver',
  marketplace: 'gold',
};

// Sub-tab ids, as listed in HomePortal.tsx's subTabsMap. A sub-tab's
// *effective* tier is max(its own entry here, its category's tier) --
// see effectiveTier() below -- so a sub-tab can be gated later than its
// category but never earlier. Core, day-one operational tools (the ones
// that actually build trust score, or that a brand-new trader needs to
// get started) stay at their category's own floor; advanced/institutional
// tooling moves up to silver or gold.
const SUBTAB_TIER: Record<string, UnlockTier> = {
  // business
  ledger: 'bronze',
  inventory: 'bronze',
  kazang: 'bronze',
  workspace_console: 'bronze',
  compliance: 'bronze',
  procure: 'silver',
  banking: 'silver',
  'banking/connect': 'silver',
  bank_connect: 'silver',
  growth_journey: 'gold',
  growth: 'gold',
  transformation: 'gold',
  tiers: 'silver',

  // trust
  trust_centre: 'bronze',
  certificates: 'bronze',
  my_passport: 'bronze',
  bizstore: 'silver',
  municipality: 'silver',

  // funding (floor is already silver)
  funder_matches: 'silver',
  funding: 'silver',
  intelligence: 'gold',
  investor_hub: 'gold',
  investor: 'gold',

  // marketplace (floor is already gold)
  directory_search: 'gold',
  benefits: 'gold',

  // learn
  academy: 'bronze',
  health: 'bronze',
  ai_advisor: 'silver',
  onboarding: 'bronze',
  levels: 'bronze',

  // community
  community: 'bronze',
  partners: 'silver',
  network: 'bronze',
  whatsapp: 'bronze',
  comms: 'bronze',
  about: 'bronze',
  workflows: 'silver',
  email: 'bronze',

  // home
  home: 'bronze',
};

function tierRank(tier: UnlockTier): number {
  return TIER_RANK[tier] ?? 0;
}

/** The category a sub-tab id belongs to, from HomePortal's subTabsMap shape, inlined here so this module has no circular dependency on HomePortal.tsx. */
const SUBTAB_CATEGORY: Record<string, string> = {
  ledger: 'business', inventory: 'business', kazang: 'business', workspace_console: 'business',
  compliance: 'business', procure: 'business', banking: 'business', 'banking/connect': 'business',
  bank_connect: 'business', growth_journey: 'business', growth: 'business', transformation: 'business', tiers: 'business',
  trust_centre: 'trust', certificates: 'trust', my_passport: 'trust', bizstore: 'trust', municipality: 'trust',
  funder_matches: 'funding', funding: 'funding', intelligence: 'funding', investor_hub: 'funding', investor: 'funding',
  directory_search: 'marketplace', benefits: 'marketplace',
  academy: 'learn', health: 'learn', ai_advisor: 'learn', onboarding: 'learn', levels: 'learn',
  community: 'community', partners: 'community', network: 'community', whatsapp: 'community',
  comms: 'community', about: 'community', workflows: 'community', email: 'community',
  home: 'home',
};

/** Effective tier for any category or sub-tab id -- a sub-tab is never gated earlier than its own category. */
export function effectiveTier(id: string): UnlockTier {
  if (id in CATEGORY_TIER) return CATEGORY_TIER[id];
  const ownTier = SUBTAB_TIER[id];
  const categoryId = SUBTAB_CATEGORY[id];
  const categoryTier = categoryId ? CATEGORY_TIER[categoryId] : undefined;
  if (ownTier && categoryTier) {
    return tierRank(ownTier) >= tierRank(categoryTier) ? ownTier : categoryTier;
  }
  return ownTier ?? categoryTier ?? 'bronze';
}

export function isFeatureVisible(id: string, trustScore: number): boolean {
  const userTier = getTrustTier(trustScore).id;
  return tierRank(userTier) >= tierRank(effectiveTier(id));
}

export function getVisibleIds(ids: string[], trustScore: number): string[] {
  return ids.filter((id) => isFeatureVisible(id, trustScore));
}

/** The tier a user still needs to reach to unlock a given id, for lock-state copy ("Requires Silver to unlock"). */
export function tierRequiredFor(id: string): UnlockTier {
  return effectiveTier(id);
}

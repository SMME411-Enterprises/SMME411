// src/lib/journeys/journey-map.ts
//
// NOTE: src/lib/journey/ (singular) is a distinct module -- the
// Trust-Score-driven progressive-disclosure engine (featureVisibility.ts),
// not this static per-stage step/screen map.
//
// JOURNEYS used to also define 'registering', 'hiring', and 'stock'
// stages -- all three were dead: getCurrentJourney() below (the only
// selector, and JourneyNavigation.tsx the only consumer) can only ever
// return 'verifying' | 'funding' | 'growing' | 'exporting', so those three
// entries, and their steps/screens, were defined but structurally
// unreachable. 'registering' specifically can never be selected by
// design, not by omission -- this widget only renders inside the
// post-login dashboard (HomeTab.tsx), where a user object already exists,
// so the pre-auth signup flow it described is never in view. 'hiring' and
// 'stock' had no selection signal at all (no user field getCurrentJourney
// could branch on, the way verified/fundingReady/marketplaceActive/
// exportReady drive the other four) -- scaffolding for features that were
// never wired up to this widget. Removed rather than wired in: adding a
// real signal for either is a product decision, not a naming cleanup.
import { User } from '../../types';

export const JOURNEYS = {
  'starting': {
    name: "I'm Starting My Business",
    steps: ['Business Profile', 'Business DNA', 'First Trust Score'],
    screens: ['/business/profile', '/business/dna', '/trust/score'],
    next: 'growing',
  },
  'growing': {
    name: "I'm Growing My Business",
    steps: ['Complete Verification', 'Get Certificate', 'Enter Marketplace'],
    screens: ['/verification/status', '/certificates', '/marketplace'],
    next: 'funding',
  },
  'funding': {
    name: "I'm Applying for Funding",
    steps: ['Check Readiness', 'Find Programs', 'Submit Application'],
    screens: ['/funding/readiness', '/funding/programs', '/funding/apply'],
    next: 'exporting',
  },
  'exporting': {
    name: "I'm Exporting",
    steps: ['Export Readiness', 'Find Buyers', 'Complete Documentation'],
    screens: ['/export/readiness', '/export/buyers', '/export/documentation'],
    next: null,
  },
  'verifying': {
    name: "I'm Getting Verified",
    steps: ['Identity', 'Business', 'Bank', 'SARS', 'Address', 'Phone', 'Email'],
    screens: ['/verification/identity', '/verification/business', '/verification/bank'],
    next: 'growing',
  },
};

// Journey progress tracking
export function getCurrentJourney(user: Partial<User> & Record<string, any>): keyof typeof JOURNEYS {
  if (!user) return 'verifying';
  if (!user.verified) return 'verifying';
  if (!user.fundingReady) return 'funding';
  if (!user.marketplaceActive) return 'growing';
  if (!user.exportReady) return 'exporting';
  return 'growing';
}

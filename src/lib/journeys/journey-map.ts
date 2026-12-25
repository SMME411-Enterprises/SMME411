// src/lib/journeys/journey-map.ts
//
// NOTE: src/lib/journey/ (singular) is a distinct module -- the
// Trust-Score-driven progressive-disclosure engine (featureVisibility.ts),
// not this static per-stage step/screen map.
import { User } from '../../types';

export const JOURNEYS = {
  'registering': {
    name: "I'm Registering",
    steps: ['Create Account', 'Verify Email', 'Set Up Business'],
    screens: ['/auth/register', '/auth/verify', '/onboarding/business'],
    next: 'starting',
  },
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
  'hiring': {
    name: "I'm Hiring",
    steps: ['Create Job Post', 'Review Applications', 'Onboard Employee'],
    screens: ['/hiring/post', '/hiring/applications', '/hiring/onboarding'],
    next: 'growing',
  },
  'stock': {
    name: "I'm Buying Stock",
    steps: ['Find Suppliers', 'Compare Prices', 'Place Order'],
    screens: ['/marketplace/suppliers', '/marketplace/compare', '/marketplace/order'],
    next: 'growing',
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

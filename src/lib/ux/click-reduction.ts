// src/lib/ux/click-reduction.ts

export const CLICK_REDUCTION = {
  // Audit every user journey
  journeys: {
    'verify_identity': { current: 5, target: 3 },
    'submit_funding': { current: 7, target: 4 },
    'generate_certificate': { current: 4, target: 2 },
    'update_profile': { current: 6, target: 3 },
    'view_trust_score': { current: 3, target: 1 },
    'create_passport': { current: 5, target: 3 },
    'find_supplier': { current: 6, target: 3 },
    'apply_funding': { current: 8, target: 4 },
  },
  
  // Common actions should be one click
  quickActions: [
    { id: 'trust_score', action: 'View Trust Score', clicks: 1, tab: 'trust' },
    { id: 'tasks', action: 'Check Tasks', clicks: 1, tab: 'onboarding' },
    { id: 'ai_briefing', action: 'Get AI Briefing', clicks: 1, tab: 'advisor' },
    { id: 'verify', action: 'Start Verification', clicks: 2, tab: 'verification' },
    { id: 'funding', action: 'Submit Funding', clicks: 3, tab: 'funding' },
  ],
};

// src/lib/ux/click-reduction.ts
//
// This used to also export a `journeys` map asserting specific before/after
// click counts per user journey (e.g. "apply_funding: current 8, target 4")
// with no instrumentation anywhere actually measuring either number, and
// zero real readers of the object at all -- removed rather than left as
// invented metrics nothing displayed or verified.

export const CLICK_REDUCTION = {
  // Common actions should be one click
  quickActions: [
    { id: 'trust_score', action: 'View Trust Score', clicks: 1, tab: 'trust' },
    { id: 'tasks', action: 'Check Tasks', clicks: 1, tab: 'onboarding' },
    { id: 'ai_briefing', action: 'Get AI Briefing', clicks: 1, tab: 'advisor' },
    { id: 'verify', action: 'Start Verification', clicks: 2, tab: 'verification' },
    { id: 'funding', action: 'Submit Funding', clicks: 3, tab: 'funding' },
  ],
};

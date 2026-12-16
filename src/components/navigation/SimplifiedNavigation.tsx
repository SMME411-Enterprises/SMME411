import React from 'react';

export const NAVIGATION = {
  // Primary navigation - always visible (Max 7 items)
  primary: [
    { id: 'home', label: 'Home', icon: '🏠' },
    { id: 'business', label: 'My Business', icon: '📊' },
    { id: 'trust', label: 'Trust', icon: '🛡️' },
    { id: 'funding', label: 'Funding', icon: '💰' },
    { id: 'marketplace', label: 'Marketplace', icon: '🛒' },
    { id: 'learn', label: 'Learn', icon: '📚' },
    { id: 'community', label: 'Community', icon: '🤝' },
  ],
};

// Progressive disclosure by trust tier used to live here (FEATURE_REVEAL/
// getVisibleFeatures), but only ever gated these 7 top-level categories --
// every sub-tab inside an unlocked category was fully reachable with no
// further gating, and a separate JourneyNavigation.tsx widget duplicated
// the concept with its own, disagreeing thresholds. Both are now unified
// in src/lib/journey/featureVisibility.ts, which also covers every
// sub-tab id -- see isFeatureVisible()/getVisibleIds() there.


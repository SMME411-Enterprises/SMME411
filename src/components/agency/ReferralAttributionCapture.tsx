// src/components/agency/ReferralAttributionCapture.tsx
//
// Mounted globally in App.tsx -- not a visible page. ReferralLanding.tsx
// stores a real, active partner id in localStorage once a visitor
// follows that partner's /ref/:partnerId link; this effect-only
// component waits for that visitor to actually be signed in (whether
// that happens immediately, from the landing page's own sign-up form, or
// later, from a completely different page) and then calls the real
// POST /partners/:partnerId/attribute endpoint exactly once per stored
// link. The backend's own guards (partner must still be active, the
// caller's business must be <24h old, first-attribution-wins) decide
// whether it actually counts -- this component just makes the one real
// call and clears the stored id afterwards regardless of outcome, so a
// stale or failed attempt is never silently retried on every later
// sign-in.
import { useEffect, useRef } from 'react';
import { useAuth } from '../../lib/AuthContext';
import { agencyDistributionNetwork } from '../../lib/partners/AgencyDistribution';
import { REFERRAL_PARTNER_STORAGE_KEY } from './referral-storage';

export function ReferralAttributionCapture() {
  const { user } = useAuth();
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!user || attemptedRef.current || typeof window === 'undefined') return;

    let partnerId: string | null = null;
    try {
      partnerId = window.localStorage.getItem(REFERRAL_PARTNER_STORAGE_KEY);
    } catch (err) {
      partnerId = null;
    }
    if (!partnerId) return;

    attemptedRef.current = true;
    agencyDistributionNetwork.attributeReferral(partnerId)
      .catch((err) => {
        console.warn('[ReferralAttributionCapture] Attribution call failed:', err);
      })
      .finally(() => {
        try {
          window.localStorage.removeItem(REFERRAL_PARTNER_STORAGE_KEY);
        } catch (err) {
          // best-effort only
        }
      });
  }, [user]);

  return null;
}

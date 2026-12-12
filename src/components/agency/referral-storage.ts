// src/components/agency/referral-storage.ts
//
// Shared localStorage key between ReferralLanding.tsx (writes it once a
// visitor follows a real partner's /ref/:partnerId link) and
// ReferralAttributionCapture.tsx (reads + clears it once that visitor is
// actually signed in). Kept in its own module so both can import it
// without creating a circular import between the two components.
export const REFERRAL_PARTNER_STORAGE_KEY = 'smme411_referral_partner_id';

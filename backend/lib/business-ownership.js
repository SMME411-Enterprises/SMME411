// backend/lib/business-ownership.js
import { supabase } from '../shared.js';
import { logWarn } from '../../src/lib/logger.js';

// Shared by every route where a real signed-in user acts on THEIR OWN
// business -- routes must never trust a client-supplied businessId for
// ownership-sensitive reads/writes (see backend/routes/onboarding.js and
// backend/routes/crm.js). Ownership is enforced by user_id, not by
// trusting an id passed in a request.
export async function getOrCreateOwnBusiness(userId, seed = {}) {
  const { data: existing, error: findErr } = await supabase
    .from('businesses')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (findErr) {
    logWarn('[BusinessOwnership] Failed to look up existing business:', findErr.message);
  }
  if (existing) return existing;

  // Every call site above passes no seed at all, so without this the
  // business name and industry the trader actually entered at sign-up
  // (AuthModal.tsx -> AuthContext.register(), stored in Supabase Auth
  // user_metadata) was silently discarded in favour of these generic
  // placeholders. Falls back to them only if metadata lookup fails or the
  // account has none (e.g. Google OAuth sign-in, or pre-existing users).
  let metaSeed = {};
  try {
    if (typeof supabase?.auth?.admin?.getUserById === 'function') {
      const { data: userData, error: userErr } = await supabase.auth.admin.getUserById(userId);
      if (!userErr && userData?.user?.user_metadata) {
        const meta = userData.user.user_metadata;
        metaSeed = { businessName: meta.business_name, industry: meta.industry };
      }
    }
  } catch (err) {
    logWarn('[BusinessOwnership] Could not look up sign-up metadata for new business seed:', err.message);
  }

  const { data: created, error: createErr } = await supabase
    .from('businesses')
    .insert({
      user_id: userId,
      business_name: seed.businessName || metaSeed.businessName || 'My New Business',
      business_type: 'spaza',
      location: seed.location || 'South Africa',
      industry: seed.industry || metaSeed.industry || 'Retail & FMCG',
      onboarding_stage: 'profile'
    })
    .select()
    .single();

  if (createErr) {
    throw new Error(`Failed to create business record: ${createErr.message}`);
  }

  await matchPendingReferral(userId, created.id);
  return created;
}

// A new business just got created -- if a peer referred this person
// (backend/routes/peer-referrals.js), this is the one real signal that
// the referral actually converted. No speculation: only an exact match on
// the referred person's own profiles.phone marks a referral as converted,
// and only the first unconverted match for this phone number is used.
async function matchPendingReferral(userId, newBusinessId) {
  try {
    const { data: profile } = await supabase.from('profiles').select('phone').eq('id', userId).maybeSingle();
    const phone = profile?.phone;
    if (!phone) return;

    const normalized = String(phone).replace(/\D/g, '');
    if (!normalized) return;

    const { data: pending } = await supabase
      .from('business_referrals')
      .select('id')
      .eq('referred_phone_normalized', normalized)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (!pending) return;

    await supabase
      .from('business_referrals')
      .update({ status: 'converted', referred_business_id: newBusinessId, converted_at: new Date().toISOString() })
      .eq('id', pending.id);
  } catch (err) {
    logWarn('[BusinessOwnership] Referral conversion check failed:', err.message);
  }
}

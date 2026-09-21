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

  const { data: created, error: createErr } = await supabase
    .from('businesses')
    .insert({
      user_id: userId,
      business_name: seed.businessName || 'My New Business',
      business_type: 'spaza',
      location: seed.location || 'South Africa',
      industry: seed.industry || 'Retail & FMCG',
      onboarding_stage: 'profile'
    })
    .select()
    .single();

  if (createErr) {
    throw new Error(`Failed to create business record: ${createErr.message}`);
  }
  return created;
}

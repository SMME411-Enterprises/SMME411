// src/lib/certificates/CertificationPricing.ts
//
// This module is unwired (checkAndOfferUpgrade has no caller anywhere in the
// app -- see KNOWN_ORPHANS in scripts/check-orphaned-files.js). It used to
// also export its own `certificationPricing` price table, duplicating and
// directly contradicting the real, live prices in
// src/lib/certificates/CertificationLevels.ts (R299/R599/R999 here vs the
// real R149/R399/R999 Payfast checkout). That table was dead even within
// this file -- checkAndOfferUpgrade never read it -- so it's been removed
// rather than reconciled; CertificationLevels.ts is the single source of
// truth for pricing.
//
// The eligibility thresholds below (ledgerCount, bankLinked, cipcRegistered,
// complianceComplete) are this file's own invented auto-qualification
// criteria and do NOT match CertificationLevels.ts's real, displayed
// requirements for each tier -- reconciling them is a product decision
// (what should actually gate an automatic upgrade offer, if anything) that
// needs a human call, not a technical fix. The trustScore thresholds below
// have been corrected to the live 0-1000 scale (TrustScoreEngine.ts) --
// they previously assumed a stale 0-100 scale.

import { supabase } from '../db/supabase';

async function getBusiness(businessId: string) {
  try {
    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', businessId)
      .single();
    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Error fetching business for certification check:', err);
    return null;
  }
}

async function sendUpgradeOffer(businessId: string, nextLevel: string) {
  try {
    console.log(`Offering certification upgrade to ${nextLevel} for business ${businessId}`);
    // Record offer status or notify business
    await supabase
      .from('notifications')
      .insert({
        business_id: businessId,
        title: `🎖️ Pre-Qualified for ${nextLevel.toUpperCase()} Certification!`,
        content: `Your business has cleared all requirements for the ${nextLevel.toUpperCase()} certification tier. Unlock premium features and funding leads today!`,
        action_type: 'certification_upgrade',
        action_payload: { nextLevel },
        status: 'unread',
        created_at: new Date().toISOString()
      });
  } catch (err) {
    console.error('Failed to send upgrade offer notification:', err);
  }
}

export async function checkAndOfferUpgrade(businessId: string) {
  const business = await getBusiness(businessId);
  if (!business) return;
  
  const currentLevel = business.certification_level || 'member';
  const ledgerCount = Number(business.ledger_count || business.ledgerCount || 0);
  const bankLinked = !!(business.bank_linked || business.bank_accounts_linked || false);
  const trustScore = Number(business.trust_score || 0);
  const cipcRegistered = !!(business.cipc_registered || business.registration_number || false);
  const complianceComplete = !!(business.compliance_complete || business.is_compliant || false);
  
  let nextLevel = null;
  if (currentLevel === 'member' && ledgerCount >= 30 && bankLinked) {
    nextLevel = 'verified';
  } else if (currentLevel === 'verified' && trustScore > 600 && cipcRegistered) {
    nextLevel = 'trusted';
  } else if (currentLevel === 'trusted' && trustScore > 800 && complianceComplete) {
    nextLevel = 'elite';
  }
  
  if (nextLevel) {
    await sendUpgradeOffer(businessId, nextLevel);
  }
}

// src/lib/certificates/CertificationPricing.ts

import { supabase } from '../db/supabase';

export const certificationPricing = {
  member: { price: 0, renewal: 0, requirements: ['Registration complete'] },
  verified: { price: 299, renewal: 99, requirements: ['30+ days bookkeeping', 'Bank account linked'] },
  trusted: { price: 599, renewal: 199, requirements: ['Trust Score 60+', 'CIPC registered'] },
  elite: { price: 999, renewal: 399, requirements: ['Trust Score 80+', 'Full compliance'] }
};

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
  } else if (currentLevel === 'verified' && trustScore >= 60 && cipcRegistered) {
    nextLevel = 'trusted';
  } else if (currentLevel === 'trusted' && trustScore >= 80 && complianceComplete) {
    nextLevel = 'elite';
  }
  
  if (nextLevel) {
    await sendUpgradeOffer(businessId, nextLevel);
  }
}

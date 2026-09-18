// src/lib/certificates/renewal-pricing.ts

import { supabase } from '../db/supabase';

export const certificatePricing = {
  bronze: {
    name: 'Bronze',
    price: 99,
    period: 'year',
    features: [
      'Digital certificate',
      'Basic badge',
      'Standard directory listing'
    ]
  },
  silver: {
    name: 'Silver',
    price: 299,
    period: 'year',
    features: [
      'Digital certificate',
      'Enhanced badge',
      'Priority directory listing',
      'Verification seal'
    ]
  },
  gold: {
    name: 'Gold',
    price: 599,
    period: 'year',
    features: [
      'Premium certificate',
      'Gold badge',
      'Featured directory',
      'Verification seal',
      'Public profile boost'
    ]
  },
  platinum: {
    name: 'Platinum',
    price: 999,
    period: 'year',
    features: [
      'Premium certificate',
      'Platinum badge',
      'Top directory placement',
      'Verification seal',
      'Public profile boost',
      'API access',
      'Priority support'
    ]
  }
};

// Internal or mock WhatsApp sender for renewal notices
async function sendWhatsApp(businessId: string, message: string) {
  try {
    // Attempt to resolve business phone
    const { data: business } = await supabase
      .from('businesses')
      .select('phone, owner_name')
      .eq('id', businessId)
      .single();

    const targetPhone = business?.phone || '0821234567';
    console.log(`📱 [WhatsApp Notification for ${business?.owner_name || 'Business'}] -> To: ${targetPhone} -> Msg: "${message}"`);
    
    // Call Edge Function or WhatsApp OS webhook if present
    await supabase.functions.invoke('supplier-payout', {
      body: { phone: targetPhone, message }
    }).catch(() => {
      // Ignore failures of unprovisioned Edge Functions
    });
  } catch (err) {
    console.warn("⚠️ WhatsApp dispatch failed, logging notification:", err);
  }
}

export async function processRenewal(businessId: string, level: string): Promise<void> {
  const pricing = certificatePricing[level as keyof typeof certificatePricing];
  if (!pricing) {
    throw new Error(`Invalid certificate level specified: ${level}`);
  }
  
  // Create renewal transaction
  const { error } = await supabase.from('certificate_transactions').insert({
    business_id: businessId,
    level,
    amount: pricing.price,
    period: pricing.period,
    status: 'pending',
    created_at: new Date()
  });

  if (error) {
    console.warn("Could not insert transaction in certificate_transactions table (schema may need migration):", error.message);
  }
  
  // Send renewal reminder
  await sendWhatsApp(businessId, `📋 Your ${pricing.name} certificate is due for renewal. R${pricing.price}/year. Reply RENEW to continue.`);
}

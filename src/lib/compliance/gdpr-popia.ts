// src/lib/compliance/gdpr-popia.ts
import { supabase } from '../db/supabase';

export async function exportUserData(userId: string): Promise<any> {
  try {
    // Collect all user data
    const [profile, transactions, orders, messages, scores] = await Promise.all([
      supabase.from('businesses').select('*').eq('id', userId).single(),
      supabase.from('transactions').select('*').eq('business_id', userId),
      supabase.from('orders').select('*').eq('business_id', userId),
      supabase.from('messages').select('*').eq('business_id', userId),
      supabase.from('scores').select('*').eq('business_id', userId),
    ]);
    
    // Package as JSON
    const exportData = {
      user: profile.data,
      transactions: transactions.data,
      orders: orders.data,
      messages: messages.data,
      scores: scores.data,
      exportDate: new Date().toISOString(),
    };
    
    return exportData;
  } catch (e) {
    console.error('[GDPR/POPIA] Error gathering user export data:', e);
    throw e;
  }
}

export async function deleteUserData(userId: string, confirmation: string): Promise<{ success: boolean }> {
  // Require confirmation (GDPR/POPIA)
  if (confirmation !== 'DELETE MY DATA') {
    throw new Error('Type "DELETE MY DATA" to confirm');
  }
  
  try {
    // Anonymize instead of hard delete (retain analytics)
    await supabase
      .from('businesses')
      .update({
        name: 'DELETED_USER',
        phone: null,
        email: null,
        address: null,
        deleted_at: new Date(),
        anonymized: true,
      })
      .eq('id', userId);
    
    // Delete PII from related tables
    await supabase.from('messages').delete().eq('business_id', userId);
    await supabase.from('sessions').delete().eq('user_id', userId);
    
    // Log deletion for compliance
    await supabase.from('deletion_logs').insert({
      user_id: userId,
      deleted_at: new Date(),
    });
    
    return { success: true };
  } catch (e) {
    console.error('[GDPR/POPIA] Error executing user deletion:', e);
    throw e;
  }
}

// src/lib/transaction-manager.ts
import { supabase } from './db/supabase';

export async function processOrderPayment(orderId: string, amount: number) {
  // Start transaction
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .single();
  
  if (orderError || !order) throw new Error('Order not found');
  
  // Use RPC with transaction
  const { data, error } = await supabase.rpc('process_payment_transaction', {
    p_order_id: orderId,
    p_amount: amount,
    p_business_id: order.business_id
  });
  
  if (error) {
    // Rollback is automatic in RPC
    throw new Error('Payment failed');
  }
  
  return data;
}

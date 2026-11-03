// supabase/functions/bizstore/index.ts

import { createClient } from 'jsr:@supabase/supabase-js@2'

const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY') || '';

export const bizStoreItems = [
  {
    id: 'MKT_AD_GEN',
    name: 'AI Ad Power-Up',
    cost: 150,
    description: '5 high-converting WhatsApp Status ads',
    type: 'digital'
  },
  {
    id: 'OPS_LEGAL_1',
    name: 'Employment Contract',
    cost: 400,
    description: 'Legal SA employment contract template',
    type: 'digital'
  },
  {
    id: 'FIN_FEE_WAIVE',
    name: 'Fee-Free Boost',
    cost: 850,
    description: '0% facilitation fee on next stock purchase (up to R1,000)',
    type: 'benefit'
  },
  {
    id: 'VOUCH_SPAR_50',
    name: 'R50 SPAR Voucher',
    cost: 1200,
    description: 'Discount on SPAR Wholesale order',
    type: 'voucher'
  }
];

Deno.serve(async (req) => {
  try {
    const { userId, itemId } = await req.json();
    if (!userId || !itemId) {
      return new Response(JSON.stringify({ error: 'Missing userId or itemId' }), { status: 400 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Get item detail representation
    const item = bizStoreItems.find(i => i.id === itemId);
    if (!item) {
      return new Response(JSON.stringify({ error: `Item not found with identifier: ${itemId}` }), { status: 404 });
    }

    // Idempotency guard: a retry (e.g. a double-tap on a slow connection)
    // used to deduct the same item's cost twice and fulfill it twice. No
    // tracked migration exists for `redemptions` (it predates this repo's
    // migration history) so there's no client-supplied idempotency key to
    // key off -- this catches a near-duplicate request for the same
    // user+item within a short window instead.
    const dedupeWindowStart = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { data: recentRedemption } = await supabase
      .from('redemptions')
      .select()
      .eq('user_id', userId)
      .eq('item_id', itemId)
      .gte('created_at', dedupeWindowStart)
      .maybeSingle();

    if (recentRedemption) {
      return new Response(JSON.stringify({
        success: true,
        alreadyProcessed: true,
        item: bizStoreItems.find(i => i.id === itemId)
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Get user balance
    const { data: user, error: userErr } = await supabase
      .from('users')
      .select('biz_coin_balance, coins_balance')
      .eq('id', userId)
      .single();

    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'User profile not found in Supabase' }), { status: 404 });
    }

    // Adapt to different possible database coin names (biz_coin_balance or coins_balance)
    const currentBalance = Number(user.biz_coin_balance !== undefined ? user.biz_coin_balance : (user.coins_balance || 0));
    
    if (currentBalance < item.cost) {
      return new Response(JSON.stringify({ error: `Insufficient BizCoins. Required: ${item.cost}, available: ${currentBalance}` }), { status: 400 });
    }
  
    // Deduct coins and update database client
    const newBalance = currentBalance - item.cost;
    const updatePayload: Record<string, number> = {};
    if (user.biz_coin_balance !== undefined) {
      updatePayload.biz_coin_balance = newBalance;
    } else {
      updatePayload.coins_balance = newBalance;
    }

    const { error: updErr } = await supabase
      .from('users')
      .update(updatePayload)
      .eq('id', userId);

    if (updErr) {
      throw updErr;
    }
  
    // Create redemption record (failsafe fallback to notifications if redemptions table is un-migrated)
    const { error: redErr } = await supabase
      .from('redemptions')
      .insert({
        user_id: userId,
        item_id: itemId,
        cost: item.cost,
        status: 'fulfilled',
        created_at: new Date().toISOString()
      });

    if (redErr) {
      console.warn('Redemption table insert failed, falling back to writing to audit event stream list:', redErr);
      await supabase.from('notifications').insert({
        business_id: userId,
        title: `🎁 Redeemed: ${item.name}`,
        content: `Successfully exchanged ${item.cost} BizCoins for benefits payload: ${item.description}`,
        status: 'unread',
        action_type: 'redemption_success',
        created_at: new Date().toISOString()
      });
    }
  
    // Handle specific benefit types directly
    if (item.type === 'benefit') {
      await supabase
        .from('users')
        .update({ next_facilitation_fee: 0 })
        .eq('id', userId);
    }
  
    return new Response(JSON.stringify({ success: true, item, remainingBalance: newBalance }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('BizStore redemption exception:', err);
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});

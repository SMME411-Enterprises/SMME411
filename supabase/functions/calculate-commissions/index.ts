// supabase/functions/calculate-commissions/index.ts
import { createClient } from 'jsr:@supabase/supabase-js@2'

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY') || '';
    
    if (!supabaseUrl || !supabaseKey) {
      return new Response(JSON.stringify({ error: 'Supabase credentials missing' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Get all captains with active referrals
    const { data: captains, error: captainsError } = await supabase
      .from('zone_captains')
      .select('id, commission_rate')
      .eq('status', 'active');
    
    if (captainsError) throw captainsError;
    
    if (!captains || captains.length === 0) {
      return new Response(JSON.stringify({ success: true, message: 'No active captains found' }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    for (const captain of captains) {
      // Get businesses referred this month
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const { data: referrals, error: refError } = await supabase
        .from('referrals')
        .select('business_id, created_at')
        .eq('captain_id', captain.id)
        .gte('created_at', startOfMonth);
      
      if (refError) {
        console.error(`Error fetching referrals for captain ${captain.id}:`, refError);
        continue;
      }

      if (!referrals) continue;
      
      // Calculate commission (R 50 per active business)
      const commission = referrals.length * 50;
      
      // Create commission record
      const { error: commError } = await supabase
        .from('captain_commissions')
        .insert({
          captain_id: captain.id,
          amount: commission,
          period_start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
          period_end: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString(),
          status: 'pending'
        });
      
      if (commError) {
        console.error(`Error saving commission for captain ${captain.id}:`, commError);
      }
      
      // Schedule payout via Ozow
      const ozowKey = Deno.env.get('OZOW_API_KEY');
      if (commission > 0 && ozowKey) {
        try {
          await fetch('https://api.ozow.com/v3/payouts', {
            method: 'POST',
            headers: { 
              'Authorization': `Bearer ${ozowKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              amount: commission,
              bankAccount: 'N/A', // fallback or lookup bank account
              reference: `ZC-${captain.id}-${new Date().getMonth()}`
            })
          });
        } catch (fetchErr) {
          console.error(`Ozow payout failed for captain ${captain.id}:`, fetchErr);
        }
      }
    }
    
    return new Response(JSON.stringify({ success: true, message: 'Commissions calculated successfully' }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});

// supabase/functions/payment-webhook/index.ts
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
    const bodyText = await req.text();
    const payload = JSON.parse(bodyText);
    const { event, data } = payload;
    
    if (event === 'charge.success') {
      const metadata = data?.metadata || {};
      const businessId = metadata.businessId || metadata.business_id;
      const certificationLevel = metadata.certificationLevel || metadata.certification_level || 'verified';
      const amount = metadata.amount || 299;
      
      if (businessId) {
        // Activate badge
        await supabase
          .from('badges')
          .insert({ 
            business_id: businessId, 
            badge_type: certificationLevel, 
            status: 'active',
            created_at: new Date().toISOString()
          });

        // Update business certification level in businesses table
        await supabase
          .from('businesses')
          .update({
            certification_level: certificationLevel,
            updated_at: new Date().toISOString()
          })
          .eq('id', businessId);
        
        // Send WhatsApp confirmation if whatsapp key is set
        const whatsappPhoneId = Deno.env.get('WHATSAPP_PHONE_ID');
        const whatsappToken = Deno.env.get('WHATSAPP_TOKEN');
        
        // Fetch business phone number
        const { data: bData } = await supabase
          .from('businesses')
          .select('phone')
          .eq('id', businessId)
          .single();
          
        if (bData && bData.phone && whatsappPhoneId && whatsappToken) {
          try {
            await fetch(`https://graph.facebook.com/v18.0/${whatsappPhoneId}/messages`, {
              method: 'POST',
              headers: { 
                'Authorization': `Bearer ${whatsappToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                to: bData.phone,
                type: 'template',
                template: { 
                  name: 'certification_issued', 
                  components: [
                    { 
                      type: 'body', 
                      parameters: [
                        { type: 'text', text: certificationLevel.toUpperCase() }
                      ] 
                    }
                  ] 
                }
              })
            });
          } catch (waErr) {
            console.error('WhatsApp template dispatch failed:', waErr);
          }
        }
      }
    }
    
    return new Response('OK', { status: 200 });
  } catch (err: any) {
    console.error('Webhook error:', err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
});

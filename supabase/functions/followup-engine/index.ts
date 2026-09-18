import { createClient } from 'jsr:@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

async function generateFollowUp(lead: any, businessName: string) {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (apiKey) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: `Generate a short (1-2 sentences) WhatsApp follow-up message from "${businessName}" to a customer who previously showed interest in our services/products but has been inactive. Keep it extremely warm, professional, and locally relevant to South Africa.` }]
          }],
          systemInstruction: {
            parts: [{ text: "You are the Automated Outreach Agent for SMME411. Write a direct WhatsApp message. Do not use generic placeholders. Do not use quotes around the output." }]
          }
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return text.trim();
        }
      }
    } catch (err) {
      console.warn("Failed to generate follow-up using Gemini, using fallback:", err);
    }
  }
  
  return `Molo! This is ${businessName} following up about your inquiry on SMME411. Let us know how we can support you today!`;
}

async function sendWhatsApp(phoneNumber: string | null, message: string) {
  console.log(`[WhatsApp Follow-Up] Sending to ${phoneNumber}:`, message);
  return Promise.resolve(true);
}

Deno.serve(async (req) => {
  try {
    const { businessId } = await req.json()
    
    // ✅ FIX: Query businesses table
    const { data: business, error: busError } = await supabase
      .from('businesses')
      .select('id, name, trust_score, updated_at')
      .eq('id', businessId)
      .single()
    
    if (busError) throw busError;
    
    // Get stale leads
    const { data: staleLeads, error: leadsError } = await supabase
      .from('interactions')
      .select('*')
      .eq('business_id', businessId)
      .eq('status', 'interested')
      .lt('last_interaction', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    
    if (leadsError) throw leadsError;

    for (const lead of staleLeads || []) {
      // Generate follow-up
      const followUp = await generateFollowUp(lead, business.name)
      await sendWhatsApp(lead.phone_number, followUp)
      
      // Update interaction
      await supabase
        .from('interactions')
        .update({
          last_interaction: new Date().toISOString(),
          follow_up_count: supabase.rpc('increment', { row_id: lead.id })
        })
        .eq('id', lead.id)
    }

    // Part 3 Fix: Log inactivity for analytics (no penalty)
    // Find days inactive
    const lastActive = new Date(business.updated_at || new Date());
    const hoursInactive = (Date.now() - lastActive.getTime()) / (1000 * 60 * 60);
    const daysSinceLastActivity = Math.floor(hoursInactive / 24);

    if (daysSinceLastActivity >= 2) {
      await supabase
        .from('inactivity_logs')
        .insert({
          business_id: businessId,
          days_inactive: daysSinceLastActivity,
          notified_at: new Date()
        });
    }
    
    return new Response(JSON.stringify({ 
      success: true, 
      processed: staleLeads?.length || 0 
    }), {
      headers: { "Content-Type": "application/json" }
    })
  } catch (err: any) {
    console.error("Error running followup engine:", err);
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
})

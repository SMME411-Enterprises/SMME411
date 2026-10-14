// supabase/functions/daily-win-summary/index.ts (NEW)

import { createClient } from 'jsr:@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

async function generateDailyWinMessage(businessName: string, dailyRevenue: number, dailyXP: number) {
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
            parts: [{ text: `Write a short (2-3 lines) personalized celebration message for the business "${businessName}" that earned R${dailyRevenue} in revenue today and got +${dailyXP} XP. Use emojis, keep it highly encouraging and aligned with South African business growth.` }]
          }],
          systemInstruction: {
            parts: [{ text: "You are the AI CEO Daily Win Agent for SMME411. Celebrate the entrepreneur's wins. Keep it under 60 words and return only the message text without quotes." }]
          }
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return `📊 Today's Business Win, ${businessName}!\n\n${text.trim()}\n\n💰 Revenue: R${dailyRevenue}\n🏆 XP Earned: +${dailyXP}`;
        }
      }
    } catch (err) {
      console.warn("Failed to generate daily win using Gemini, using fallback:", err);
    }
  }
  
  return `📊 Today's Business Win, ${businessName}!\n\nGreat job keeping the momentum going! Every sale brings you closer to your funding goals.\n\n💰 Revenue: R${dailyRevenue}\n🏆 XP Earned: +${dailyXP}`;
}

Deno.serve(async (req) => {
  const { data: businesses } = await supabase
    .from('businesses')
    .select('id, name, phone, whatsapp_id, trust_score')
    .eq('status', 'active')
  
  if (businesses && businesses.length > 0) {
    for (const business of businesses) {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      const { data: sales } = await supabase
        .from('sales')
        .select('amount')
        .eq('business_id', business.id)
        .gte('created_at', today.toISOString())
      
      const dailyRevenue = sales?.reduce((sum, s) => sum + s.amount, 0) || 0
      const dailyXP = Math.floor(dailyRevenue / 100) * 2 + 10
      
      const whatsappPhoneId = Deno.env.get('WHATSAPP_PHONE_ID');
      const whatsappToken = Deno.env.get('WHATSAPP_TOKEN');
      
      if (whatsappPhoneId && whatsappToken && business.whatsapp_id) {
        try {
          const bodyText = await generateDailyWinMessage(business.name, dailyRevenue, dailyXP);
          await fetch(`https://graph.facebook.com/v18.0/${whatsappPhoneId}/messages`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${whatsappToken}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: business.whatsapp_id,
              type: 'interactive',
              interactive: {
                type: 'button',
                body: {
                  text: bodyText.substring(0, 1024) // Ensure within WhatsApp's 1024 char limit
                },
                action: {
                  buttons: [
                    { type: 'reply', reply: { id: 'followup', title: '📲 Send Follow-Ups' } },
                    { type: 'reply', reply: { id: 'dashboard', title: '📊 Full Dashboard' } }
                  ]
                }
              }
            })
          });
        } catch (err) {
          console.error(`WhatsApp notification failed for ${business.id}:`, err);
        }
      }
    }
  }
  
  return new Response(JSON.stringify({ success: true }));
})

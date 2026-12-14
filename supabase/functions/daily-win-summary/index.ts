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

const PAGE_SIZE = 1000;

// PostgREST silently caps an unbounded .select() at 1000 rows with no
// error, so a plain query here would quietly skip every business past the
// first page once the table grows past that -- same fix as
// backend/lib/monthly-performance-reports.js's fetchAllBusinesses().
async function fetchActiveBusinesses() {
  const businesses: any[] = [];
  for (let page = 0; ; page++) {
    const from = page * PAGE_SIZE;
    const { data, error } = await supabase
      .from('businesses')
      .select('id, name, phone, whatsapp_id, trust_score')
      .eq('status', 'active')
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    businesses.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return businesses;
}

// Same POPIA/Meta STOP opt-out gate as src/lib/whatsapp/whatchimp-client.ts's
// isOptedOut() -- this function sends a proactive, non-transactional
// WhatsApp broadcast (a daily revenue-celebration message) directly via the
// Meta Graph API, bypassing that module entirely, so it must check the
// same whatsapp_opt_outs table itself rather than relying on a chokepoint
// it never goes through.
async function isOptedOut(phoneNumber: string): Promise<boolean> {
  const normalized = phoneNumber.replace(/[^0-9+]/g, '');
  const { data, error } = await supabase
    .from('whatsapp_opt_outs')
    .select('phone_number')
    .eq('phone_number', normalized)
    .maybeSingle();
  if (error) return false;
  return !!data;
}

async function processBusiness(business: any) {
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
    if (await isOptedOut(business.whatsapp_id)) {
      console.log(`[Daily Win Summary] Skipped ${business.id}: recipient opted out of WhatsApp (STOP).`);
      return;
    }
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
        }),
        signal: AbortSignal.timeout(15000)
      });
    } catch (err) {
      console.error(`WhatsApp notification failed for ${business.id}:`, err);
    }
  }
}

// Processes businesses in bounded-concurrency batches rather than one at a
// time -- this used to await a Supabase query + a Gemini call + a WhatsApp
// Graph API call sequentially for every single business, which at even a
// few hundred active businesses could run for many minutes and risk this
// Edge Function's wall-clock execution limit killing the run mid-loop,
// silently skipping every business after the cutoff with no resumption
// logic. A fixed concurrency cap still bounds load on Gemini/WhatsApp's
// own rate limits, unlike firing every request at once.
const CONCURRENCY = 20;

async function processInBatches(businesses: any[]) {
  for (let i = 0; i < businesses.length; i += CONCURRENCY) {
    const batch = businesses.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map((business) =>
      processBusiness(business).catch((err) =>
        console.error(`Daily win summary failed for business ${business.id}:`, err)
      )
    ));
  }
}

Deno.serve(async (req) => {
  const businesses = await fetchActiveBusinesses();

  if (businesses.length > 0) {
    await processInBatches(businesses);
  }

  return new Response(JSON.stringify({ success: true, businessesProcessed: businesses.length }));
})

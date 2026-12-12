// supabase/functions/voice-parser/index.ts
// WhatsApp Voice Note to Structured Data

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { GoogleGenerativeAI } from '@google/generative-ai'

// Retrieve environment keys safely
const geminiKey = Deno.env.get('GEMINI_API_KEY') || '';
const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY') || '';

const genAI = new GoogleGenerativeAI(geminiKey);

// System prompt for Gemini Voice Parser
const SYSTEM_PROMPT = `
You are an expert bookkeeper for South African spaza shops and township entrepreneurs.
Extract structured sales data from voice notes.

Listen to the audio and return ONLY JSON with:
{
  "items": [{"name": "string", "quantity": number, "price": number}],
  "total": number,
  "confidence": number (0-100),
  "uncertainties": ["any unclear items"]
}

Handle local slang:
- "item" = quarter loaf of bread
- "regmaak" = specific drink
- "cool drink" = soda
- "mielie" = mealie meal
- "smokes" = cigarettes

If confidence < 70%, flag for human review.
`;

Deno.serve(async (req) => {
  try {
    if (!geminiKey) {
      return new Response(JSON.stringify({ error: 'GEMINI_API_KEY missing' }), { status: 500 });
    }

    const { businessId, audioUrl } = await req.json();
    if (!businessId || !audioUrl) {
      return new Response(JSON.stringify({ error: 'Missing businessId or audioUrl' }), { status: 400 });
    }
    
    // Download audio from WhatsApp / source
    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) {
      throw new Error(`Failed to download audio from: ${audioUrl}`);
    }
    const audioBuffer = await audioResponse.arrayBuffer();
    
    // Process with Gemini (2.0 flash model or modern alias)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
    const result = await model.generateContent([
      SYSTEM_PROMPT,
      {
        inlineData: {
          data: btoa(String.fromCharCode(...new Uint8Array(audioBuffer))),
          mimeType: 'audio/ogg'
        }
      }
    ]);
    
    const responseText = result.response.text();
    // Strip possible JSON codeblock delimiters
    const cleanJsonText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJsonText);
    
    // Store in Supabase
    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      
      const { error: insertError } = await supabase.from('transactions').insert({
        business_id: businessId,
        type: 'sale',
        source: 'voice',
        items: parsed.items,
        total: parsed.total,
        confidence: parsed.confidence,
        recorded_at: new Date().toISOString()
      });

      if (insertError) {
        console.warn('DB insert error (falling back):', insertError);
        // Fallback: try inserting into event_store or sales if transaction table has schema conflicts
        await supabase.from('sales').insert({
          business_id: businessId,
          amount: parsed.total,
          details: parsed.items,
          created_at: new Date().toISOString()
        });
      }
    }
    
    // The system prompt tells Gemini to flag low-confidence parses for
    // human review, but nothing read parsed.confidence afterward -- the
    // flag was computed by the model and then silently dropped. Surfaced
    // here so a caller can actually route low-confidence parses to a human
    // instead of recording them unconditionally as a found-and-settled sale.
    const needsReview = typeof parsed.confidence === 'number' && parsed.confidence < 70;

    return new Response(JSON.stringify({ success: true, data: parsed, needsReview }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('Voice parser error:', err);
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
});

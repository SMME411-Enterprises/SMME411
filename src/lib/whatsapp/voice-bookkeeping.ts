// src/lib/whatsapp/voice-bookkeeping.ts
//
// Turns a WhatsApp voice note into a real ledger entry. There is no
// existing precedent anywhere in this codebase for sending audio to
// Gemini (gemini-config.ts's model-tier helpers only ever send
// text/images) -- this is the first one, built to feed its result
// through the SAME real pipeline typed ledger commands already use
// (message-processor.ts's parseLedgerCommand/recordLedgerEntry via
// processWhatsAppMessage), rather than a parallel path writing to a
// different table.
import { generateFastGeminiResponse } from '../ai/gemini-config';

const WHATSAPP_GRAPH_API_VERSION = 'v18.0';
const META_MEDIA_ID_PATTERN = /^[A-Za-z0-9._-]{6,200}$/;
const META_MEDIA_ALLOWED_HOST_PATTERNS = [
  /(^|\.)facebook\.com$/i,
  /(^|\.)fbcdn\.net$/i,
  /(^|\.)whatsapp\.net$/i
];

function isValidWhatsAppMediaId(mediaId: string): boolean {
  return META_MEDIA_ID_PATTERN.test(mediaId);
}

function isAllowedMetaMediaDownloadUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return META_MEDIA_ALLOWED_HOST_PATTERNS.some((pattern) => pattern.test(parsed.hostname));
  } catch {
    return false;
  }
}

export interface ParsedVoiceSale {
  items: Array<{ name: string; quantity: number; price: number }>;
  total: number;
  confidence: number;
  uncertainties: string[];
}

// Meta's media API is two hops: resolve the media id to a short-lived
// signed URL, then download from that URL -- both calls need the same
// bearer token (the download URL is not itself publicly fetchable).
export async function downloadWhatsAppMedia(mediaId: string): Promise<{ data: Buffer; mimeType: string } | null> {
  const token = process.env.WHATSAPP_TOKEN;
  if (!token) {
    console.warn('[VoiceBookkeeping] WHATSAPP_TOKEN not configured -- cannot download media.');
    return null;
  }
  if (!isValidWhatsAppMediaId(mediaId)) {
    console.warn('[VoiceBookkeeping] Invalid media id format; refusing download.');
    return null;
  }

  try {
    const metaLookupUrl = new URL(`https://graph.facebook.com/${WHATSAPP_GRAPH_API_VERSION}/${encodeURIComponent(mediaId)}`);
    const metaResponse = await fetch(metaLookupUrl.toString(), {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000)
    });
    if (!metaResponse.ok) {
      console.warn(`[VoiceBookkeeping] Media metadata lookup failed (${metaResponse.status}) for ${mediaId}`);
      return null;
    }
    const meta = await metaResponse.json();
    if (!meta.url || !isAllowedMetaMediaDownloadUrl(meta.url)) {
      console.warn('[VoiceBookkeeping] Media download URL rejected by validation.');
      return null;
    }

    const mediaResponse = await fetch(meta.url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(30000)
    });
    if (!mediaResponse.ok) {
      console.warn(`[VoiceBookkeeping] Media download failed (${mediaResponse.status}) for ${mediaId}`);
      return null;
    }

    const arrayBuffer = await mediaResponse.arrayBuffer();
    return { data: Buffer.from(arrayBuffer), mimeType: meta.mime_type || 'audio/ogg' };
  } catch (err) {
    console.warn('[VoiceBookkeeping] Media download threw:', (err as Error).message);
    return null;
  }
}

const SYSTEM_PROMPT = `You are a bookkeeping assistant for South African spaza shops and township entrepreneurs. Listen to the audio and extract the sale being described.

Handle local terms honestly -- if a word is genuinely ambiguous, lower your confidence and note it in "uncertainties" rather than guessing silently:
- "cool drink" = soda/soft drink
- "mielie" = mealie meal
- a loaf described in quarters ("a quarter", "half a loaf") = partial bread loaf

Return ONLY valid JSON, no markdown fences, no commentary, in exactly this shape:
{
  "items": [{"name": "string", "quantity": number, "price": number}],
  "total": number,
  "confidence": number (0-100, how sure you are of the amounts and items),
  "uncertainties": ["any word or amount you could not make out clearly"]
}

If you cannot make out any real sale in the audio at all, return confidence 0 and an empty items array -- never invent plausible-sounding items or amounts you did not actually hear.`;

// Parses to null (never a fabricated sale) on any failure -- a malformed
// Gemini response, a non-JSON reply, or an unreachable API must never be
// silently treated as "no sale happened" or, worse, turned into invented
// numbers. The caller falls back to asking the merchant to type the sale.
export async function parseVoiceNoteToSale(audioData: Buffer, mimeType: string): Promise<ParsedVoiceSale | null> {
  try {
    const contents = [
      {
        role: 'user',
        parts: [{ inlineData: { mimeType, data: audioData.toString('base64') } }]
      }
    ];
    const result = await generateFastGeminiResponse(contents, SYSTEM_PROMPT, 0.2);

    const cleaned = result.text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');
    const parsed = JSON.parse(cleaned);

    if (!Array.isArray(parsed.items) || typeof parsed.total !== 'number' || typeof parsed.confidence !== 'number') {
      console.warn('[VoiceBookkeeping] Gemini response was valid JSON but not the expected shape:', cleaned.slice(0, 200));
      return null;
    }

    return {
      items: parsed.items,
      total: parsed.total,
      confidence: Math.max(0, Math.min(100, parsed.confidence)),
      uncertainties: Array.isArray(parsed.uncertainties) ? parsed.uncertainties : []
    };
  } catch (err) {
    console.warn('[VoiceBookkeeping] Failed to parse voice note:', (err as Error).message);
    return null;
  }
}

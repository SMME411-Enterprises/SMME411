// src/lib/ai/gemini-config.ts
import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;

export function getAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      if (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID) {
        aiClient = new GoogleGenAI({
          apiKey: 'mock-ci-gemini-key',
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build'
            }
          }
        });
        return aiClient;
      }
      throw new Error('GEMINI_API_KEY environment variable is required');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

/**
 * Low-Latency Fast Response Helper using gemini-3.1-flash-lite
 * Optimized for lightning-fast replies, micro-suggestions, and quick responses.
 */
export async function generateFastGeminiResponse(
  message: string | any[],
  systemPrompt: string,
  temperature: number = 0.6
): Promise<{ text: string; model: string; latencyMs: number }> {
  const startTime = Date.now();
  // Throwing here (rather than returning a friendly placeholder string) is
  // deliberate: every caller of this function already wraps it in its own
  // try/catch that produces an honest failure response, and a placeholder
  // string returned as if it were real model output is indistinguishable
  // from one -- callers that persist or auto-approve based on this result
  // (e.g. VerificationPipeline.extractDataFromDocuments) would otherwise
  // treat "AI is unavailable" the same as "AI confirmed this".
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: message,
      config: {
        systemInstruction: systemPrompt,
        temperature: temperature
      }
    });

    return {
      text: response.text || '',
      model: 'gemini-3.1-flash-lite',
      latencyMs: Date.now() - startTime
    };
  } catch (error: any) {
    console.error('❌ Fast Gemini API Error (gemini-3.1-flash-lite):', error);
    // Fallback to gemini-3.5-flash if needed; if this also fails, let it
    // throw so the caller sees a real error instead of a fake response.
    const fallback = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: message,
      config: { systemInstruction: systemPrompt, temperature }
    });
    return {
      text: fallback.text || '',
      model: 'gemini-3.5-flash',
      latencyMs: Date.now() - startTime
    };
  }
}

/**
 * Complex Reasoning & Deep Analysis Helper using gemini-3.1-pro-preview
 * Optimized for complex business plan validation, deep financial stress testing, and detailed audit diagnosis.
 */
export async function generateComplexGeminiResponse(
  message: string | any[],
  systemPrompt: string,
  temperature: number = 0.4
): Promise<{ text: string; model: string; latencyMs: number }> {
  const startTime = Date.now();
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: message,
      config: {
        systemInstruction: systemPrompt,
        temperature: temperature
      }
    });

    return {
      text: response.text || '',
      model: 'gemini-3.1-pro-preview',
      latencyMs: Date.now() - startTime
    };
  } catch (error: any) {
    console.error('❌ Complex Gemini API Error (gemini-3.1-pro-preview):', error);
    // Graceful fallback to gemini-3.5-flash if pro preview is throttled; if
    // this also fails, let it throw rather than returning a fake response.
    const fallback = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: message,
      config: { systemInstruction: systemPrompt, temperature }
    });
    return {
      text: fallback.text || '',
      model: 'gemini-3.5-flash (fallback)',
      latencyMs: Date.now() - startTime
    };
  }
}

/**
 * General Task Helper using gemini-3.6-flash
 */
export async function generateGeminiResponse(
  message: string | any[],
  systemPrompt: string,
  temperature: number = 0.7
): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: message,
      config: {
        systemInstruction: systemPrompt,
        temperature: temperature
      }
    });

    return response.text || '';
  } catch (error: any) {
    console.error('❌ Gemini API Error (gemini-3.6-flash):', error);
    // Fallback to gemini-3.1-flash-lite if gemini-3.6-flash is unavailable;
    // if this also fails, let it throw rather than returning a fake reply.
    const fallback = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: message,
      config: { systemInstruction: systemPrompt, temperature }
    });
    return fallback.text || '';
  }
}

export async function generateGroundedGeminiResponse(
  message: string | any[],
  systemPrompt: string,
  temperature: number = 0.5
): Promise<{ text: string; sources: Array<{ title: string; uri: string }> }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  try {
    const ai = getAI();
    // Use gemini-3.6-flash with Google Search tool grounding
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: message,
      config: {
        systemInstruction: systemPrompt,
        temperature: temperature,
        tools: [{ googleSearch: {} }]
      }
    });

    const text = response.text || '';
    const sources: Array<{ title: string; uri: string }> = [];

    // Extract search grounding metadata
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks && Array.isArray(chunks)) {
      for (const chunk of chunks) {
        if (chunk.web && chunk.web.uri) {
          sources.push({
            title: chunk.web.title || 'Source',
            uri: chunk.web.uri
          });
        }
      }
    }

    // De-duplicate sources
    const uniqueSources = sources.filter(
      (source, index, self) =>
        index === self.findIndex((s) => s.uri === source.uri)
    );

    return { text, sources: uniqueSources };
  } catch (error: any) {
    console.error('❌ Grounded Gemini API Error:', error);
    throw error;
  }
}



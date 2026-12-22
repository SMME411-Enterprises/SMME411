// src/lib/ai/gemini-config.ts
import { GoogleGenAI } from '@google/genai';
import { integrationHealth } from '../resilience/integrationHealth';

let aiClient: GoogleGenAI | null = null;

// Every other outbound call in this codebase (SendGrid, Meta WhatsApp,
// Smile ID/iiDENTIFii, the Make.com dispatcher) sets a fetch timeout --
// these Gemini calls were the one exception, so a stalled/unresponsive
// Gemini API left the triggering HTTP request (the AI Coach chat
// endpoints, report generation, etc.) hanging indefinitely with the
// frontend just spinning and no honest error ever surfacing.
const GEMINI_TIMEOUT_MS = 30000;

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
        temperature: temperature,
        httpOptions: { timeout: GEMINI_TIMEOUT_MS }
      }
    });

    integrationHealth.recordSuccess('gemini_ai', Date.now() - startTime);
    return {
      text: response.text || '',
      model: 'gemini-3.1-flash-lite',
      latencyMs: Date.now() - startTime
    };
  } catch (error: any) {
    console.error('❌ Fast Gemini API Error (gemini-3.1-flash-lite):', error);
    integrationHealth.recordFailure('gemini_ai', error);
    // Fallback to gemini-3.5-flash if needed; if this also fails, let it
    // throw so the caller sees a real error instead of a fake response --
    // but record that final failure first so the circuit reflects reality.
    try {
      const fallback = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: message,
        config: { systemInstruction: systemPrompt, temperature, httpOptions: { timeout: GEMINI_TIMEOUT_MS } }
      });
      integrationHealth.recordSuccess('gemini_ai', Date.now() - startTime);
      return {
        text: fallback.text || '',
        model: 'gemini-3.5-flash',
        latencyMs: Date.now() - startTime
      };
    } catch (fallbackError: any) {
      integrationHealth.recordFailure('gemini_ai', fallbackError);
      throw fallbackError;
    }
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
        temperature: temperature,
        httpOptions: { timeout: GEMINI_TIMEOUT_MS }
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
      config: { systemInstruction: systemPrompt, temperature, httpOptions: { timeout: GEMINI_TIMEOUT_MS } }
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
        temperature: temperature,
        httpOptions: { timeout: GEMINI_TIMEOUT_MS }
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
      config: { systemInstruction: systemPrompt, temperature, httpOptions: { timeout: GEMINI_TIMEOUT_MS } }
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
        tools: [{ googleSearch: {} }],
        httpOptions: { timeout: GEMINI_TIMEOUT_MS }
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

export interface FileSearchRetrievedChunk {
  /** The retrieved document's display name (what we uploaded it as). */
  title: string;
  /** The real text of the retrieved chunk -- a genuine excerpt, not an LLM paraphrase. */
  text: string;
  /** The real Document resource name, e.g. fileSearchStores/x/documents/y. */
  documentName?: string;
  /** Custom metadata we attached at upload time (fileType, businessId, fileId). */
  customMetadata: Record<string, string>;
  /** Average confidence (0-1) of the groundingSupports that cited this chunk, when the model attributed any claim to it. */
  confidence?: number;
}

/**
 * Grounded Q&A/search helper using the real Gemini File Search Tool
 * (ai.fileSearchStores + the `fileSearch` tool), mirroring
 * generateGroundedGeminiResponse's googleSearch-tool pattern above but
 * retrieving from our own uploaded FileSearchStore documents instead of
 * the public web. Returns the model's grounded answer plus the real
 * retrieved chunks (not LLM-invented search results) so callers can show
 * genuine citations.
 */
export async function generateFileSearchGroundedResponse(
  message: string | any[],
  systemPrompt: string,
  fileSearchStoreNames: string[],
  options: { metadataFilter?: string; topK?: number; temperature?: number } = {}
): Promise<{ text: string; chunks: FileSearchRetrievedChunk[] }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  if (fileSearchStoreNames.length === 0) {
    throw new Error('generateFileSearchGroundedResponse requires at least one fileSearchStoreName');
  }

  const { metadataFilter, topK = 10, temperature = 0.4 } = options;

  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents: message,
    config: {
      systemInstruction: systemPrompt,
      temperature,
      tools: [
        {
          fileSearch: {
            fileSearchStoreNames,
            ...(metadataFilter ? { metadataFilter } : {}),
            topK
          }
        }
      ],
      httpOptions: { timeout: GEMINI_TIMEOUT_MS }
    }
  });

  const text = response.text || '';
  const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
  const groundingChunks = groundingMetadata?.groundingChunks || [];
  const groundingSupports = groundingMetadata?.groundingSupports || [];

  // Average the real per-claim confidence scores the model reported for
  // each chunk index, rather than inventing a relevance number -- a chunk
  // the model never cited in groundingSupports gets no confidence value.
  const confidenceByChunkIndex = new Map<number, number[]>();
  for (const support of groundingSupports) {
    const indices = support.groundingChunkIndices || [];
    const scores = support.confidenceScores || [];
    indices.forEach((chunkIndex, i) => {
      const score = scores[i];
      if (typeof score !== 'number') return;
      const existing = confidenceByChunkIndex.get(chunkIndex) || [];
      existing.push(score);
      confidenceByChunkIndex.set(chunkIndex, existing);
    });
  }

  const chunks: FileSearchRetrievedChunk[] = groundingChunks
    .map((chunk, index): FileSearchRetrievedChunk | null => {
      const retrieved = chunk.retrievedContext;
      if (!retrieved) return null;
      const customMetadata: Record<string, string> = {};
      for (const entry of retrieved.customMetadata || []) {
        if (entry.key && entry.stringValue !== undefined) {
          customMetadata[entry.key] = entry.stringValue;
        }
      }
      const scores = confidenceByChunkIndex.get(index);
      const confidence = scores && scores.length > 0
        ? scores.reduce((sum, s) => sum + s, 0) / scores.length
        : undefined;
      return {
        title: retrieved.title || 'Indexed document',
        text: retrieved.text || '',
        documentName: retrieved.documentName,
        customMetadata,
        confidence
      };
    })
    .filter((c): c is FileSearchRetrievedChunk => c !== null);

  return { text, chunks };
}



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
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return {
      text: "⚡ Fast Assistant: Please configure GEMINI_API_KEY in Settings > Secrets to enable low-latency AI responses.",
      model: 'gemini-3.1-flash-lite',
      latencyMs: Date.now() - startTime
    };
  }

  try {
    const ai = getAI();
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
    // Fallback to gemini-3.5-flash if needed
    try {
      const ai = getAI();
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
    } catch (fallbackError: any) {
      return {
        text: "⚡ Quick Assistant is temporarily busy. Please try your prompt again in a moment.",
        model: 'gemini-3.1-flash-lite',
        latencyMs: Date.now() - startTime
      };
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
    return {
      text: "🧠 Deep Reasoning Advisor: Please configure GEMINI_API_KEY in Settings > Secrets to enable complex AI analysis.",
      model: 'gemini-3.1-pro-preview',
      latencyMs: Date.now() - startTime
    };
  }

  try {
    const ai = getAI();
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
    // Graceful fallback to gemini-3.5-flash if pro preview is throttled
    try {
      const ai = getAI();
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
    } catch (fallbackErr: any) {
      return {
        text: "🧠 Complex AI Analysis hit a temporary throttle. Please re-run your query in a few seconds.",
        model: 'gemini-3.1-pro-preview',
        latencyMs: Date.now() - startTime
      };
    }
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
    return "I'm your AI Coach Thokozani. Please set up your GEMINI_API_KEY in the Settings > Secrets panel to enable full AI capabilities.";
  }
  
  try {
    const ai = getAI();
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
    // Fallback to gemini-3.1-flash-lite if gemini-3.6-flash is unavailable
    try {
      const ai = getAI();
      const fallback = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: message,
        config: { systemInstruction: systemPrompt, temperature }
      });
      return fallback.text || '';
    } catch (fbErr: any) {
      return "I'm having trouble connecting to my AI brain right now. Please try again in a moment. - Coach Thokozani";
    }
  }
}

export async function generateGroundedGeminiResponse(
  message: string | any[],
  systemPrompt: string,
  temperature: number = 0.5
): Promise<{ text: string; sources: Array<{ title: string; uri: string }> }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return {
      text: "I'm your AI Research & Fact-Checking Advisor. Please configure GEMINI_API_KEY in the Settings > Secrets panel to enable Google Search Grounding.",
      sources: []
    };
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
    return {
      text: "I encountered an issue connecting to Google Search. Let's try that query again in a second.",
      sources: []
    };
  }
}



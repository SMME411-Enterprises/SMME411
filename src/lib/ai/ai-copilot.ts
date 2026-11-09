// src/lib/ai/ai-copilot.ts
import { GoogleGenAI, Modality } from '@google/genai';
import { getAI } from './gemini-config';

export interface ChatSessionMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

// Shared by backend/routes/ai.js's /chat/fast, /chat (fast mode), and
// /copilot (fast mode) -- these three routes each hardcoded their own
// near-identical copy of this exact persona line with no shared source,
// so a wording tweak to one silently drifted from the other two. This is
// the one canonical copy; the routes import it instead of inlining their
// own.
export const COACH_THOKOZANI_FAST_PERSONA = 'You are Coach Thokozani providing lightning-fast, ultra-concise micro-advice for township merchants. Respond in under 60 words using bullet points.';

export class AICopilot {
  private _ai: GoogleGenAI | null = null;

  private get ai(): GoogleGenAI {
    if (!this._ai) {
      this._ai = getAI();
    }
    return this._ai;
  }

  // Generate a conversational response based on previous messages and current business context
  async generateChatResponse(
    message: string,
    history: ChatSessionMessage[] = [],
    context: Record<string, any> = {}
  ): Promise<string> {
    const systemPrompt = `You are "Coach Thokozani", the premier AI Copilot and Township Growth Advisor on SMME411.
Your goal is to guide the user (a South African township merchant or trader) on how to grow their business, improve their Trust Score, register on CIPC, comply with SARS tax mandates, and secure development funding/grants.

Current SMME context:
- Name: "${context.businessName || 'Township Trader'}"
- Sector: "${context.sector || 'General Spaza'}"
- Location: "${context.municipality || 'South Africa'}"
- Current Trust Score: ${context.trustScore || 'Unverified'}
- SARS Registered: ${context.sarsActive ? 'Yes' : 'No'}
- CIPC Reg Number: "${context.cipcRegNumber || 'None'}"

Style guidelines:
- Be incredibly encouraging, practical, and clear.
- Use South African terms natively (e.g., "Molo", "eFiling", "Bizportal", "SARS PIN", "spaza", "buying pools").
- Respond in under 150 words.
- Format with highly scannable Markdown bullet points where appropriate.`;

    try {
      const contents = [
        ...history.map(h => ({
          role: h.role,
          parts: h.parts
        })),
        { role: 'user', parts: [{ text: message }] }
      ];

      const response = await this.ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7
        }
      });

      return response.text || "I'm sorry, I couldn't process that response. Let's try again!";
    } catch (err: any) {
      // Raw upstream SDK error text used to go straight into the user-
      // facing chat bubble -- logged for debugging, but never echoed back.
      console.error('AICopilot Error:', err.message);
      return `Molo! I encountered an issue connecting to my brain, but I'm still here to help. Please try sending your message again.`;
    }
  }

  // Voice synthesis: Text-to-speech using gemini-3.1-flash-tts-preview
  async synthesizeSpeech(text: string): Promise<string | null> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3.1-flash-tts-preview',
        contents: [{ parts: [{ text: `Say cheerfully: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }, // Warm, friendly speaker
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      return base64Audio || null;
    } catch (err: any) {
      console.error('AICopilot Speech Synthesis Error:', err.message);
      return null;
    }
  }
}

export const aiCopilot = new AICopilot();

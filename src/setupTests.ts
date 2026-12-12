// setupTests.ts
import '@testing-library/jest-dom';
import { TextEncoder, TextDecoder } from 'util';

// jsPDF's internal PNG decoder (fast-png -> iobuffer) requires
// TextEncoder/TextDecoder, which jsdom doesn't provide.
if (typeof (global as any).TextEncoder === 'undefined') {
  (global as any).TextEncoder = TextEncoder;
}
if (typeof (global as any).TextDecoder === 'undefined') {
  (global as any).TextDecoder = TextDecoder;
}

// Ensure test environment variables are set
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'mock-ci-gemini-api-key';
process.env.WHATSAPP_WEBHOOK_SECRET = process.env.WHATSAPP_WEBHOOK_SECRET || 'test_whatsapp_secret';
process.env.MAKE_WEBHOOK_SECRET = process.env.MAKE_WEBHOOK_SECRET || 'test_make_secret';

// Mock @google/genai for Jest CI testing
jest.mock('@google/genai', () => {
  return {
    GoogleGenAI: jest.fn().mockImplementation(() => ({
      models: {
        generateContent: jest.fn().mockResolvedValue({
          text: 'Mock AI response from test runner',
          candidates: [
            {
              content: { parts: [{ text: 'Mock AI response from test runner' }] },
              groundingMetadata: { groundingChunks: [] }
            }
          ]
        })
      }
    })),
    Modality: {
      TEXT: 'TEXT',
      AUDIO: 'AUDIO'
    }
  };
});

// Mock localStorage for test context
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    },
    removeItem: (key: string) => {
      delete store[key];
    },
  };
})();

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'localStorage', { value: localStorageMock });
}

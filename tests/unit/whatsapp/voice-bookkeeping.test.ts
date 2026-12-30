// tests/unit/whatsapp/voice-bookkeeping.test.ts
//
// Covers the first audio-input Gemini call in this codebase (every other
// call sends text/images only). Verifies it never fabricates a sale: a
// malformed response, an unexpected shape, or a thrown error must all
// resolve to null, never an invented items/total.
let mockGeminiResponse: { text: string } | null = null;
let mockGeminiShouldThrow = false;

jest.mock('../../../src/lib/ai/gemini-config', () => ({
  generateFastGeminiResponse: jest.fn().mockImplementation(async () => {
    if (mockGeminiShouldThrow) throw new Error('Gemini API unreachable');
    return { text: mockGeminiResponse!.text, model: 'gemini-3.1-flash-lite', latencyMs: 10 };
  })
}));

import { parseVoiceNoteToSale, downloadWhatsAppMedia } from '../../../src/lib/whatsapp/voice-bookkeeping';

describe('parseVoiceNoteToSale', () => {
  beforeEach(() => {
    mockGeminiShouldThrow = false;
  });

  test('parses a real, well-formed response into a structured sale', async () => {
    mockGeminiResponse = {
      text: JSON.stringify({
        items: [{ name: 'bread', quantity: 1, price: 20 }, { name: 'cool drink', quantity: 2, price: 10 }],
        total: 40,
        confidence: 85,
        uncertainties: []
      })
    };

    const result = await parseVoiceNoteToSale(Buffer.from('fake-audio'), 'audio/ogg');
    expect(result).not.toBeNull();
    expect(result!.total).toBe(40);
    expect(result!.confidence).toBe(85);
    expect(result!.items).toHaveLength(2);
  });

  test('strips markdown code fences if Gemini wraps the JSON in them', async () => {
    mockGeminiResponse = {
      text: '```json\n{"items":[],"total":0,"confidence":0,"uncertainties":["could not hear clearly"]}\n```'
    };

    const result = await parseVoiceNoteToSale(Buffer.from('fake-audio'), 'audio/ogg');
    expect(result).not.toBeNull();
    expect(result!.confidence).toBe(0);
    expect(result!.uncertainties).toContain('could not hear clearly');
  });

  test('returns null, never a fabricated sale, on non-JSON output', async () => {
    mockGeminiResponse = { text: 'I heard someone talking about bread.' };
    const result = await parseVoiceNoteToSale(Buffer.from('fake-audio'), 'audio/ogg');
    expect(result).toBeNull();
  });

  test('returns null when the JSON is valid but missing required fields', async () => {
    mockGeminiResponse = { text: JSON.stringify({ items: [], confidence: 50 }) }; // no `total`
    const result = await parseVoiceNoteToSale(Buffer.from('fake-audio'), 'audio/ogg');
    expect(result).toBeNull();
  });

  test('returns null rather than throwing when the Gemini call itself fails', async () => {
    mockGeminiShouldThrow = true;
    const result = await parseVoiceNoteToSale(Buffer.from('fake-audio'), 'audio/ogg');
    expect(result).toBeNull();
  });

  test('clamps an out-of-range confidence value into 0-100', async () => {
    mockGeminiResponse = { text: JSON.stringify({ items: [], total: 0, confidence: 150, uncertainties: [] }) };
    const result = await parseVoiceNoteToSale(Buffer.from('fake-audio'), 'audio/ogg');
    expect(result!.confidence).toBe(100);
  });
});

describe('downloadWhatsAppMedia', () => {
  const originalToken = process.env.WHATSAPP_TOKEN;
  const originalFetch = global.fetch;

  afterEach(() => {
    process.env.WHATSAPP_TOKEN = originalToken;
    global.fetch = originalFetch;
  });

  test('returns null when WHATSAPP_TOKEN is not configured', async () => {
    delete process.env.WHATSAPP_TOKEN;
    const result = await downloadWhatsAppMedia('media-123');
    expect(result).toBeNull();
  });

  test('returns null when the media metadata lookup fails', async () => {
    process.env.WHATSAPP_TOKEN = 'test-token';
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 404 }) as any;
    const result = await downloadWhatsAppMedia('media-123');
    expect(result).toBeNull();
  });

  test('downloads real bytes once metadata resolves to a URL', async () => {
    process.env.WHATSAPP_TOKEN = 'test-token';
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ url: 'https://media.whatsapp.net/media-blob', mime_type: 'audio/ogg' }) })
      .mockResolvedValueOnce({ ok: true, arrayBuffer: async () => new TextEncoder().encode('audio-bytes').buffer }) as any;

    const result = await downloadWhatsAppMedia('media-123');
    expect(result).not.toBeNull();
    expect(result!.mimeType).toBe('audio/ogg');
    expect(result!.data.toString()).toBe('audio-bytes');
  });
});

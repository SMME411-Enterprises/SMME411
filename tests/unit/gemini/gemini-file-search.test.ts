// tests/unit/gemini/gemini-file-search.test.ts
//
// Covers the Gemini File Search Tool refinement: generateFileSearchGroundedResponse's
// real grounding-chunk mapping (gemini-config.ts), and GeminiFileSearchService's
// honest offline fallback when the real File Search Tool is unavailable
// (file-search-service.ts).

jest.mock('../../../src/lib/ai/gemini-config', () => ({
  getAI: jest.fn(),
  generateFileSearchGroundedResponse: jest.fn()
}));

// Minimal chainable Supabase stub: every query-builder method returns `this`
// so calls can be chained in any order, and the chain resolves to
// `{ data: null, error: null }` by default (overridable per call via
// queueResult). Good enough for exercising file-search-service.ts's control
// flow without a real database.
function createFluentSupabaseStub() {
  let queuedResult: { data: any; error: any } = { data: null, error: null };
  const chain: any = {
    from: jest.fn(() => chain),
    select: jest.fn(() => chain),
    insert: jest.fn(() => Promise.resolve(queuedResult)),
    update: jest.fn(() => chain),
    delete: jest.fn(() => chain),
    eq: jest.fn(() => chain),
    in: jest.fn(() => chain),
    order: jest.fn(() => Promise.resolve(queuedResult)),
    maybeSingle: jest.fn(() => Promise.resolve(queuedResult)),
    single: jest.fn(() => Promise.resolve(queuedResult)),
    then: (resolve: any) => Promise.resolve(queuedResult).then(resolve),
  };
  return {
    chain,
    setResult(result: { data: any; error: any }) {
      queuedResult = result;
    }
  };
}

const supabaseStub = createFluentSupabaseStub();
jest.mock('../../../src/lib/supabase/serverClient', () => ({
  createServerSupabaseClient: jest.fn(() => supabaseStub.chain)
}));

import { generateFileSearchGroundedResponse } from '../../../src/lib/ai/gemini-config';
import { getAI } from '../../../src/lib/ai/gemini-config';
import { GeminiFileSearchService } from '../../../src/lib/gemini/file-search-service';

const mockedGetAI = getAI as jest.Mock;
const mockedGenerateFileSearchGroundedResponse = generateFileSearchGroundedResponse as jest.Mock;

describe('GeminiFileSearchService honest offline fallback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    supabaseStub.setResult({ data: null, error: null });
    // Force ensureFileSearchStore() to fail closed (no real store resolvable)
    // so every test below exercises the honest fallback path, not a real
    // network call.
    mockedGetAI.mockReturnValue({
      fileSearchStores: {
        list: jest.fn().mockRejectedValue(new Error('no network in test')),
        create: jest.fn().mockRejectedValue(new Error('no network in test')),
        documents: { delete: jest.fn() }
      },
      operations: { get: jest.fn() }
    });
  });

  test('searchFiles falls back to the disclosed offline heuristic when File Search is unavailable', async () => {
    const service = new GeminiFileSearchService();
    const results = await service.searchFiles('spaza shop', { limit: 5 });
    expect(mockedGenerateFileSearchGroundedResponse).not.toHaveBeenCalled();
    // No indexed rows in the stub -> empty, honest result set, not a fabricated one.
    expect(results).toEqual([]);
  });

  test('askQuestion discloses when the answer is the static template, not a live Gemini response', async () => {
    const service = new GeminiFileSearchService();
    const response = await service.askQuestion('What is my trust score?');
    expect(response.aiGenerated).toBe(false);
    expect(response.answer).toContain('⚠️ [Template -- live AI generation unavailable]');
  });
});

describe('generateFileSearchGroundedResponse (real File Search Tool grounding)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('throws when GEMINI_API_KEY is not configured', async () => {
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    // Use the real (unmocked) implementation for this one assertion by
    // re-requiring the actual module, bypassing the top-level jest.mock.
    jest.resetModules();
    const real = jest.requireActual('../../../src/lib/ai/gemini-config');
    await expect(
      real.generateFileSearchGroundedResponse('q', 'sys', ['fileSearchStores/x'])
    ).rejects.toThrow('GEMINI_API_KEY is not configured');
    process.env.GEMINI_API_KEY = originalKey;
  });

  test('maps real grounding chunks into FileSearchRetrievedChunk, averaging per-chunk confidence from groundingSupports', async () => {
    jest.resetModules();
    const real = jest.requireActual('../../../src/lib/ai/gemini-config');
    process.env.GEMINI_API_KEY = 'mock-key-for-this-test';

    const fakeGenerateContent = jest.fn().mockResolvedValue({
      text: 'Your trust score reflects verified compliance.',
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              {
                retrievedContext: {
                  title: 'trust_score_doc.txt',
                  text: 'Trust score is computed from verification tier and payment history.',
                  documentName: 'fileSearchStores/x/documents/doc-1',
                  customMetadata: [
                    { key: 'fileType', stringValue: 'trust_score_doc' },
                    { key: 'businessId', stringValue: 'none' },
                    { key: 'fileId', stringValue: 'file_123' }
                  ]
                }
              },
              // A grounding chunk with no retrievedContext (e.g. a web chunk
              // from a different tool) must be skipped, not crash the mapper.
              { web: { uri: 'https://example.com', title: 'irrelevant' } }
            ],
            groundingSupports: [
              { groundingChunkIndices: [0], confidenceScores: [0.92] },
              { groundingChunkIndices: [0], confidenceScores: [0.80] }
            ]
          }
        }
      ]
    });

    // Patch the real module's getAI indirectly isn't possible without a
    // network client, so we stub the global GoogleGenAI constructor the
    // real getAI() would otherwise build from.
    jest.doMock('@google/genai', () => ({
      GoogleGenAI: jest.fn().mockImplementation(() => ({
        models: { generateContent: fakeGenerateContent }
      }))
    }));
    jest.resetModules();
    const realWithMockedClient = jest.requireActual('../../../src/lib/ai/gemini-config');

    const { text, chunks } = await realWithMockedClient.generateFileSearchGroundedResponse(
      'Why is my trust score high?',
      'system prompt',
      ['fileSearchStores/smme411-documents-abc123'],
      { metadataFilter: 'fileType = "trust_score_doc"', topK: 5 }
    );

    expect(text).toBe('Your trust score reflects verified compliance.');
    expect(chunks).toHaveLength(1);
    expect(chunks[0].title).toBe('trust_score_doc.txt');
    expect(chunks[0].text).toContain('verification tier');
    expect(chunks[0].customMetadata.fileType).toBe('trust_score_doc');
    expect(chunks[0].customMetadata.fileId).toBe('file_123');
    // Average of the two real confidence scores the model reported for chunk 0.
    expect(chunks[0].confidence).toBeCloseTo(0.86, 2);

    expect(fakeGenerateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          tools: [
            expect.objectContaining({
              fileSearch: expect.objectContaining({
                fileSearchStoreNames: ['fileSearchStores/smme411-documents-abc123'],
                metadataFilter: 'fileType = "trust_score_doc"',
                topK: 5
              })
            })
          ]
        })
      })
    );

    jest.dontMock('@google/genai');
  });
});

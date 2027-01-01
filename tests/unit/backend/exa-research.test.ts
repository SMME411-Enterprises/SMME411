import { isConfigured, searchBusinessMentions } from '../../../backend/lib/exa-research.js';

describe('exa-research', () => {
  const originalKey = process.env.EXA_API_KEY;
  const originalFetch = global.fetch;

  afterEach(() => {
    process.env.EXA_API_KEY = originalKey;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  describe('isConfigured', () => {
    it('is false when EXA_API_KEY is unset', () => {
      delete process.env.EXA_API_KEY;
      expect(isConfigured()).toBe(false);
    });

    it('is true when EXA_API_KEY is set', () => {
      process.env.EXA_API_KEY = 'test-key';
      expect(isConfigured()).toBe(true);
    });
  });

  describe('searchBusinessMentions', () => {
    it('throws rather than fabricating results when not configured', async () => {
      delete process.env.EXA_API_KEY;
      await expect(searchBusinessMentions({ businessName: 'Mama Thandi Spaza' })).rejects.toThrow(/not configured/);
    });

    it('throws when businessName is missing', async () => {
      process.env.EXA_API_KEY = 'test-key';
      await expect(searchBusinessMentions({})).rejects.toThrow(/businessName is required/);
    });

    it('calls the real Exa endpoint with the API key header and returns normalized results', async () => {
      process.env.EXA_API_KEY = 'test-key';
      const mockFetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          costDollars: { total: 0.005 },
          results: [
            { title: 'Mama Thandi Spaza opens in Soweto', url: 'https://example.com/a', publishedDate: '2026-01-01', highlights: ['A great local shop.'] }
          ]
        })
      });
      global.fetch = mockFetch as any;

      const result = await searchBusinessMentions({ businessName: 'Mama Thandi Spaza', location: 'Soweto' });

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.exa.ai/search',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ 'x-api-key': 'test-key' })
        })
      );
      expect(result.results).toHaveLength(1);
      expect(result.results[0].title).toBe('Mama Thandi Spaza opens in Soweto');
      expect(result.results[0].highlight).toBe('A great local shop.');
      expect(result.costDollars).toBe(0.005);
    });

    it('throws a real error instead of an empty result when Exa returns a non-2xx status', async () => {
      process.env.EXA_API_KEY = 'test-key';
      global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, text: async () => 'Unauthorized' }) as any;

      await expect(searchBusinessMentions({ businessName: 'Mama Thandi Spaza' })).rejects.toThrow(/HTTP 401/);
    });
  });
});

// tests/unit/obsidian/mcp-client.test.ts
//
// OBSIDIAN_API_KEY/OBSIDIAN_URL read via process.env at module load are
// always empty in a real browser bundle (process isn't defined there),
// so nothing previously let an admin who genuinely runs Obsidian locally
// ever provide their own key -- every real connection attempt was
// silently doomed. Verifies the new localStorage-backed config path
// actually reaches the client, and that an explicit constructor argument
// still wins over stored config.
import { ObsidianMCPClient, getStoredObsidianConfig, setStoredObsidianConfig } from '../../../src/lib/obsidian/mcp-client';

describe('Obsidian config persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('getStoredObsidianConfig returns null when nothing has been saved', () => {
    expect(getStoredObsidianConfig()).toBeNull();
  });

  test('setStoredObsidianConfig persists config that getStoredObsidianConfig reads back', () => {
    setStoredObsidianConfig({ apiKey: 'real-key-123', baseUrl: 'https://127.0.0.1:27124' });
    const result = getStoredObsidianConfig();
    expect(result).toEqual({ apiKey: 'real-key-123', baseUrl: 'https://127.0.0.1:27124' });
  });

  test('getStoredObsidianConfig never throws on corrupted storage, just returns null', () => {
    localStorage.setItem('smme411_obsidian_config', 'not valid json{{{');
    expect(getStoredObsidianConfig()).toBeNull();
  });
});

describe('ObsidianMCPClient real-call behavior', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('uses the stored config when no explicit constructor args are given', async () => {
    setStoredObsidianConfig({ apiKey: 'stored-key', baseUrl: 'https://127.0.0.1:27124' });
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ files: ['Notes/'] }) }) as any;

    const client = new ObsidianMCPClient();
    await client.listVaultContents('/');

    const [, fetchOptions] = (global.fetch as jest.Mock).mock.calls[0];
    expect(fetchOptions.headers.Authorization).toBe('Bearer stored-key');
  });

  test('an explicit constructor argument wins over stored config', async () => {
    setStoredObsidianConfig({ apiKey: 'stored-key', baseUrl: 'https://127.0.0.1:27124' });
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ files: [] }) }) as any;

    const client = new ObsidianMCPClient('explicit-key', 'https://127.0.0.1:9999');
    await client.listVaultContents('/');

    const [url, fetchOptions] = (global.fetch as jest.Mock).mock.calls[0];
    expect(fetchOptions.headers.Authorization).toBe('Bearer explicit-key');
    expect(url).toContain('127.0.0.1:9999');
  });

  test('with nothing configured at all, the request carries an empty bearer token rather than throwing before the call', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as any;
    const client = new ObsidianMCPClient();
    await expect(client.listVaultContents('/')).rejects.toThrow();
    const [, fetchOptions] = (global.fetch as jest.Mock).mock.calls[0];
    expect(fetchOptions.headers.Authorization).toBe('Bearer ');
  });
});

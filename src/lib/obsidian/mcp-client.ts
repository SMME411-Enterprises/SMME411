// src/lib/obsidian/mcp-client.ts
// For Claude Code or other MCP-compatible agents

// This class and its callers (note-manager.ts, ObsidianHub.tsx,
// AgentWithMemory.ts) only ever run in the browser -- the Obsidian Local
// REST API plugin listens on the ADMIN'S OWN machine's loopback address,
// which only resolves to something real when the fetch() call originates
// from that admin's own browser tab, not from a cloud server. `process`
// is never defined in a Vite browser bundle, so OBSIDIAN_API_KEY/
// OBSIDIAN_URL always evaluated to '' / the hardcoded default here -- an
// admin who genuinely has Obsidian running locally with a real API key
// configured had no way to ever actually provide it, since nothing in
// the UI collected one. Persisting it in this browser's own localStorage
// (per-admin, per-machine, exactly matching what this is: a credential
// to that admin's own local tool, not a shared platform secret) is what
// ObsidianHub.tsx's new Settings panel now actually writes to.
const OBSIDIAN_API_KEY = typeof process !== 'undefined' ? process.env.OBSIDIAN_API_KEY : '';
const OBSIDIAN_URL = typeof process !== 'undefined' ? (process.env.OBSIDIAN_URL || 'https://127.0.0.1:27124') : 'https://127.0.0.1:27124';
const STORAGE_KEY = 'smme411_obsidian_config';

export interface ObsidianStoredConfig {
  apiKey: string;
  baseUrl: string;
}

export function getStoredObsidianConfig(): ObsidianStoredConfig | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredObsidianConfig(config: ObsidianStoredConfig): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Best-effort -- a storage write failure (private browsing, quota)
    // must never crash the settings form.
  }
}

export class ObsidianMCPClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey?: string, baseUrl?: string) {
    const stored = getStoredObsidianConfig();
    this.apiKey = apiKey || stored?.apiKey || OBSIDIAN_API_KEY || '';
    this.baseUrl = baseUrl || stored?.baseUrl || OBSIDIAN_URL;
  }

  /**
   * Helper to make authorized requests to Obsidian Local REST API
   */
  private async request(path: string, options: RequestInit = {}) {
    const url = `${this.baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
    const headers = {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'text/plain',
      ...(options.headers || {})
    };

    try {
      // In a real environment, self-signed cert issue can be bypassed, but we fetch safely
      const response = await fetch(url, {
        ...options,
        headers
      });

      if (!response.ok) {
        throw new Error(`Obsidian Local REST API returned status: ${response.status}`);
      }

      return response;
    } catch (error) {
      console.error(`Failed to connect to Obsidian Local REST API at ${url}:`, error);
      throw error;
    }
  }

  async listVaultContents(path: string = '/') {
    const response = await this.request(`vault/${path.startsWith('/') ? path.slice(1) : path}`);
    return response.json();
  }

  async readNote(path: string) {
    const response = await this.request(`vault/${path}`);
    return response.text();
  }

  async writeNote(path: string, content: string) {
    const response = await this.request(`vault/${path}`, {
      method: 'PUT',
      body: content
    });
    return response.ok;
  }

  async patchNote(path: string, target: string, operation: 'append' | 'prepend' | 'replace', content: string) {
    const response = await this.request(`vault/${path}`, {
      method: 'PATCH',
      headers: {
        'Operation': operation,
        'Target-Type': 'heading',
        'Target': target
      },
      body: content
    });
    return response.json();
  }
}

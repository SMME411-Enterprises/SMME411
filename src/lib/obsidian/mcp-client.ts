// src/lib/obsidian/mcp-client.ts
// For Claude Code or other MCP-compatible agents

const OBSIDIAN_API_KEY = typeof process !== 'undefined' ? process.env.OBSIDIAN_API_KEY : '';
const OBSIDIAN_URL = typeof process !== 'undefined' ? (process.env.OBSIDIAN_URL || 'https://127.0.0.1:27124') : 'https://127.0.0.1:27124';

export class ObsidianMCPClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey?: string, baseUrl?: string) {
    this.apiKey = apiKey || OBSIDIAN_API_KEY || '';
    this.baseUrl = baseUrl || OBSIDIAN_URL;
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

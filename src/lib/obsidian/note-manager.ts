// src/lib/obsidian/note-manager.ts
// A self-contained markdown-note-orm style note manager to handle YAML frontmatter and sections easily

import { ObsidianMCPClient } from './mcp-client';

/**
 * Lightweight mock or actual Adapter for connecting to the Obsidian Vault
 */
export class ObsidianVaultAdapter {
  private mcpClient: ObsidianMCPClient;
  private memoryCache: Map<string, string> = new Map();

  constructor(clientOrConfig?: any) {
    this.mcpClient = new ObsidianMCPClient();
  }

  async read(path: string): Promise<string> {
    try {
      if (this.memoryCache.has(path)) {
        return this.memoryCache.get(path)!;
      }
      const text = await this.mcpClient.readNote(path);
      this.memoryCache.set(path, text);
      return text;
    } catch {
      // Return a basic mock template if not connected to Obsidian API
      const stub = this.getFallbackNoteContent(path);
      this.memoryCache.set(path, stub);
      return stub;
    }
  }

  // Returns whether the write actually reached a real Obsidian vault, so
  // callers can tell a real save from the memory-only fallback instead of
  // treating both as success -- this used to swallow the real write's
  // failure silently and return void, so every caller showed the same
  // "saved" message whether or not anything was actually persisted.
  async write(path: string, content: string): Promise<boolean> {
    this.memoryCache.set(path, content);
    try {
      await this.mcpClient.writeNote(path, content);
      return true;
    } catch {
      console.warn(`Obsidian not active. Note written to memory fallback for path: ${path}`);
      return false;
    }
  }

  // No real Obsidian vault is reachable from a deployed web app (this
  // talks to a LOCAL Obsidian REST API plugin on 127.0.0.1, which only
  // exists on someone's personal desktop) -- this fallback fires on every
  // real call in practice. It used to invent a specific real-sounding
  // business ("Gugulethu Traders Pty Ltd") and a fake trustScore of 85,
  // which then fed directly into an AI prompt and the UI as if it were
  // this business's actual record. Returns an explicitly-labeled
  // placeholder instead, with no invented score or business identity.
  private getFallbackNoteContent(path: string): string {
    if (path.includes('Business Timelines')) {
      return `---
status: not_connected
lastUpdated: ${new Date().toISOString()}
---

# Business Timeline (Obsidian Not Connected)

No Obsidian vault is connected -- this is a placeholder, not this business's real timeline.

## Milestones
- [ ] Connect an Obsidian vault to track real milestones here
`;
    }

    if (path.includes('Compliance Status')) {
      return `---
name: null
cipcStatus: unknown
taxStatus: unknown
---

# Compliance Summary (Obsidian Not Connected)
No Obsidian vault is connected -- this placeholder carries no real compliance data.
`;
    }

    if (path.includes('Compliance Report')) {
      return `---
type: report
generated: ${new Date().toISOString()}
---

# Compliance Analysis Report for {{businessName}}

- **CIPC Registration Status:** {{cipcStatus}}
- **SARS Tax Clearance Status:** {{taxStatus}}

## Overview
This compliance certification is generated automatically to represent verified digital footprint levels.
`;
    }

    return `# Note\nNew empty note created at ${new Date().toISOString()}`;
  }
}

/**
 * Model class mimicking the markdown-note-orm capabilities for YAML properties and section updates
 */
export class NoteModel {
  public path: string;
  public properties: Map<string, any> = new Map();
  public content: {
    sections: Map<string, string[]>;
    getSection: (name: string) => string;
    appendToSection: (name: string, line: string) => void;
  };

  private originalRaw: string;

  constructor(path: string, rawContent: string) {
    this.path = path;
    this.originalRaw = rawContent;
    this.content = {
      sections: new Map(),
      getSection: (name: string) => {
        const sect = this.content.sections.get(name.trim().toLowerCase());
        return sect ? sect.join('\n') : '';
      },
      appendToSection: (name: string, line: string) => {
        const key = name.trim().toLowerCase();
        let sect = this.content.sections.get(key);
        if (!sect) {
          sect = [];
          this.content.sections.set(key, sect);
        }
        sect.push(line);
      }
    };
    this.parse(rawContent);
  }

  static async load(adapter: ObsidianVaultAdapter, path: string): Promise<NoteModel> {
    const raw = await adapter.read(path);
    return new NoteModel(path, raw);
  }

  private parse(raw: string) {
    let markdown = raw;
    
    // 1. Parse frontmatter YAML
    if (raw.startsWith('---')) {
      const parts = raw.split('---');
      if (parts.length >= 3) {
        const fm = parts[1];
        markdown = parts.slice(2).join('---').trim();
        
        const lines = fm.split('\n');
        for (const line of lines) {
          const separatorIdx = line.indexOf(':');
          if (separatorIdx > 0) {
            const k = line.substring(0, separatorIdx).trim();
            const v = line.substring(separatorIdx + 1).trim();
            this.properties.set(k, v);
          }
        }
      }
    }

    // 2. Parse basic Markdown sections based on headers (## Header)
    const fileLines = markdown.split('\n');
    let currentSection = 'body';
    let currentLines: string[] = [];

    for (const line of fileLines) {
      if (line.trim().startsWith('## ')) {
        // Save previous section
        this.content.sections.set(currentSection.trim().toLowerCase(), [...currentLines]);
        
        // Start new section
        currentSection = line.replace('##', '').trim();
        currentLines = [];
      } else {
        currentLines.push(line);
      }
    }
    // Save last section
    this.content.sections.set(currentSection.trim().toLowerCase(), currentLines);
  }

  public serialize(): string {
    // 1. Build Frontmatter
    let output = '';
    if (this.properties.size > 0) {
      output += '---\n';
      for (const [k, v] of this.properties.entries()) {
        output += `${k}: ${v}\n`;
      }
      output += '---\n\n';
    }

    // 2. Build Markdown content sections
    const bodyLines = this.content.sections.get('body') || [];
    output += bodyLines.join('\n') + '\n\n';

    for (const [sectName, lines] of this.content.sections.entries()) {
      if (sectName === 'body') continue;
      // Capitalize first letter of section name for heading
      const prettyHeading = sectName.charAt(0).toUpperCase() + sectName.slice(1);
      output += `## ${prettyHeading}\n`;
      output += lines.join('\n') + '\n\n';
    }

    return output.trim();
  }
}

/**
 * Programmatic note manager for Obsidian interactions in the app
 */
export class ObsidianNoteManager {
  private adapter: ObsidianVaultAdapter;

  constructor(app?: any) {
    this.adapter = new ObsidianVaultAdapter(app);
  }

  async loadNote(path: string): Promise<NoteModel> {
    return NoteModel.load(this.adapter, path);
  }

  async loadBusinessTimeline(businessId: string) {
    const path = `Business Timelines/${businessId}.md`;
    const note = await NoteModel.load(this.adapter, path);

    const status = note.properties.get('status') || 'not_connected';
    const score = Number(note.properties.get('trustScore') || 0);
    const timeline = note.content.getSection('Timeline');
    const milestones = note.content.getSection('Milestones');

    return { status, score, timeline, milestones };
  }

  async updateBusinessTimeline(businessId: string, event: { date: string; description: string; newScore: number }) {
    const path = `Business Timelines/${businessId}.md`;
    const note = await NoteModel.load(this.adapter, path);

    // Update frontmatter properties
    note.properties.set('lastUpdated', new Date().toISOString());
    note.properties.set('trustScore', event.newScore.toString());

    // Append to timeline section
    note.content.appendToSection('Timeline', `- ${event.date}: ${event.description} (Score: ${event.newScore})`);

    // Write note serialized back to obsidian adaptor
    await this.adapter.write(note.path, note.serialize());
  }

  async generateComplianceReport(businessId: string) {
    // Load components
    const template = await NoteModel.load(this.adapter, 'Document Templates/Compliance Report.md');
    const business = await NoteModel.load(this.adapter, `Agent Memory/Business/${businessId}/Compliance Status.md`);

    // Unknown/missing status defaults to "Not Verified" -- this used to
    // default both to a false positive ("Compliant" / "SARS Registered")
    // for a business with no real record at all.
    const bName = business.properties.get('name') || 'SMME Owner';
    const cipc = business.properties.get('cipcStatus') || 'Not Verified';
    const tax = business.properties.get('taxStatus') || 'Not Verified';

    // Replace templates placeholders
    const serialized = template.serialize()
      .replace('{{businessName}}', bName)
      .replace('{{cipcStatus}}', cipc)
      .replace('{{taxStatus}}', tax);

    // Save report to legal folder path
    const reportPath = `Reports/Compliance/${businessId}-${Date.now()}.md`;
    await this.adapter.write(reportPath, serialized);

    return reportPath;
  }
}

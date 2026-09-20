// src/lib/ai/AgentWithMemory.ts
import { GoogleGenAI } from "@google/genai";
import { ObsidianNoteManager } from '../obsidian/note-manager';
import { supabase } from '../db/supabase';

// This module is imported by ObsidianHub.tsx (browser). GEMINI_API_KEY is a
// server-only secret and `process` isn't defined in the browser at all, so
// constructing the client eagerly at module scope -- as this used to -- threw
// `ReferenceError: process is not defined` the moment the Obsidian panel's
// lazy chunk loaded. Build it lazily, server-side only.
let ai: GoogleGenAI | null | undefined;
function getGeminiClient(): GoogleGenAI | null {
  if (ai !== undefined) return ai;
  if (typeof window !== 'undefined' || typeof process === 'undefined' || !process.env.GEMINI_API_KEY) {
    ai = null;
    return ai;
  }
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
  return ai;
}

export class FundingAdvisorWithMemory {
  private obsidian: ObsidianNoteManager;
  
  constructor() {
    this.obsidian = new ObsidianNoteManager();
  }
  
  async assessReadiness(businessId: string): Promise<{ recommendation: string; cachedNote: any }> {
    // 1. Load context from local first Obsidian structures
    const businessNote = await this.obsidian.loadNote(`Agent Memory/Business/${businessId}/Compliance Status.md`);
    const timelineDetails = await this.obsidian.loadBusinessTimeline(businessId);
    
    // 2. Fetch live data from supersonic database
    let liveData: any = { registered: false, trustScore: 75, monthlyRevenue: 0 };
    try {
      const { data } = await supabase.from('businesses').select('*').eq('id', businessId).single();
      if (data) {
        liveData = data;
      }
    } catch (e) {
      console.warn("Could not fetch business status, utilizing simulation fallback:", e);
    }
    
    // 3. Construct intelligent prompt combining Obsidian Memory and Live relational store
    const prompt = `
You are the SMME411 Funding Advisor with Long-Term Obsidian Memory.
Assess the funding readiness of the business based on:

OBSIDIAN LOCAL MEMORY DETAILS:
- Profile: ${businessNote.serialize()}
- Current Timeline Milestone Content: ${timelineDetails.timeline}

LIVE TRANSACTIONAL DATA:
- CIPC Registered: ${liveData.registered || 'No'}
- Compliance Rating / Trust Score: ${liveData.trustScore || liveData.trust_score || 85}%
- Monthly Revenue: R${liveData.monthlyRevenue || 0}

Generate a short 1-2 paragraph professional review of changes they must implement of high specificity to succeed in NEF, SEDA and Supplier Bridge programs.
`;

    // 4. Generate recommendation leveraging gemini-3.5-flash as mandated for Basic Text Tasks
    let recommendation = "Filing preparation recommendation review initiated.";
    const client = getGeminiClient();
    if (client) {
      try {
        const response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt
        });
        if (response && response.text) {
          recommendation = response.text;
        }
      } catch (err) {
        console.error("Gemini context generation failed:", err);
        recommendation = `Based on current metrics, your business trust score is ${liveData.trustScore || 85}%. Focus on regular beneficial ownership filings to CIPC, securing annual tax clearances, and recording sound digital financials via SMME411 invoice templates.`;
      }
    } else {
      recommendation = `Based on current metrics, your business trust score is ${liveData.trustScore || 85}%. Focus on regular beneficial ownership filings to CIPC, securing annual tax clearances, and recording sound digital financials via SMME411 invoice templates.`;
    }
    
    // 5. Commit assessment event back to Obsidian timeline for active versioned memory trailing
    await this.obsidian.updateBusinessTimeline(businessId, {
      date: new Date().toISOString().split('T')[0],
      description: 'Completed automated Obsidian-enhanced funding readiness assessment.',
      newScore: liveData.trustScore || 85
    });
    
    return {
      recommendation,
      cachedNote: businessNote
    };
  }
}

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

// Exported so UI that displays "which model is this agent using" (e.g.
// ObsidianHub.tsx) reads the same value the agent actually calls, instead
// of a second hardcoded string that can silently drift from it.
export const FUNDING_ADVISOR_MODEL = 'gemini-3.5-flash';

export class FundingAdvisorWithMemory {
  private obsidian: ObsidianNoteManager;
  
  constructor() {
    this.obsidian = new ObsidianNoteManager();
  }
  
  async assessReadiness(businessId: string): Promise<{ recommendation: string; cachedNote: any }> {
    // 1. Load context from local first Obsidian structures
    const businessNote = await this.obsidian.loadNote(`Agent Memory/Business/${businessId}/Compliance Status.md`);
    const timelineDetails = await this.obsidian.loadBusinessTimeline(businessId);
    
    // 2. Fetch live data from the real businesses table. 0 (not a
    // fabricated 75) is the honest default if no row is found or the
    // lookup fails.
    let liveData: any = { registered: false, trustScore: 0, monthlyRevenue: 0 };
    try {
      const { data } = await supabase.from('businesses').select('*').eq('id', businessId).single();
      if (data) {
        liveData = data;
      }
    } catch (e) {
      console.warn("Could not fetch business status:", e);
    }
    const realTrustScore = Number(liveData.trustScore ?? liveData.trust_score ?? 0);

    // 3. Construct intelligent prompt combining Obsidian Memory and Live relational store
    const prompt = `
You are the SMME411 Funding Advisor with Long-Term Obsidian Memory.
Assess the funding readiness of the business based on:

OBSIDIAN LOCAL MEMORY DETAILS:
- Profile: ${businessNote.serialize()}
- Current Timeline Milestone Content: ${timelineDetails.timeline}

LIVE TRANSACTIONAL DATA:
- CIPC Registered: ${liveData.registered || 'No'}
- Trust Score: ${realTrustScore}/1000
- Monthly Revenue: R${liveData.monthlyRevenue || 0}

Generate a short 1-2 paragraph professional review of changes they must implement of high specificity to succeed in NEF, SEDA and Supplier Bridge programs.
`;

    // 4. Generate recommendation leveraging gemini-3.5-flash as mandated for Basic Text Tasks
    let recommendation: string;
    const client = getGeminiClient();
    let aiGenerated = false;
    if (client) {
      try {
        const response = await client.models.generateContent({
          model: FUNDING_ADVISOR_MODEL,
          contents: prompt
        });
        if (response && response.text) {
          recommendation = response.text;
          aiGenerated = true;
        } else {
          recommendation = '';
        }
      } catch (err) {
        console.error("Gemini context generation failed:", err);
        recommendation = '';
      }
    } else {
      recommendation = '';
    }
    if (!aiGenerated) {
      // Matches the ⚠️ [Template] disclosure pattern used elsewhere
      // (sales-agent.ts, executive-briefing.ts) when live AI generation
      // isn't available, instead of silently passing off template text as
      // an AI-generated assessment.
      recommendation = `⚠️ [Template -- live AI generation unavailable] Based on current records, this business's trust score is ${realTrustScore}/1000. Focus on regular beneficial ownership filings to CIPC, securing annual tax clearances, and recording sound digital financials via SMME411 invoice templates.`;
    }

    // 5. Commit assessment event back to Obsidian timeline for active versioned memory trailing
    await this.obsidian.updateBusinessTimeline(businessId, {
      date: new Date().toISOString().split('T')[0],
      description: 'Completed automated Obsidian-enhanced funding readiness assessment.',
      newScore: realTrustScore
    });
    
    return {
      recommendation,
      cachedNote: businessNote
    };
  }
}

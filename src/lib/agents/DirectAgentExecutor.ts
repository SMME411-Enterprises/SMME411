// src/lib/agents/DirectAgentExecutor.ts

import { GoogleGenAI } from '@google/genai';
import { createServerSupabaseClient } from '../supabase/serverClient';
// Safely load Node-specific modules in a browser-compatible way
const req = typeof require !== 'undefined' ? require : undefined;
const fs = req ? req('fs') : null;
const path = req ? req('path') : null;

// Instantiate `@google/genai` safely
const ai = new GoogleGenAI({
  apiKey: typeof process !== 'undefined' ? (process.env.GEMINI_API_KEY || '') : '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

export class DirectAgentExecutor {
  
  async executeAgent(agentName: string, event: any): Promise<any> {
    // Load prompt from .paperclip/prompts/
    const promptsDir = (typeof process !== 'undefined' && path) ? path.join(process.cwd(), '.paperclip', 'prompts') : '';
    const promptPath = (typeof process !== 'undefined' && path && promptsDir) ? path.join(promptsDir, `${agentName}.md`) : '';
    let systemPrompt = '';
    
    if (typeof process !== 'undefined' && path && fs && promptsDir && promptPath) {
      try {
        if (!fs.existsSync(promptsDir)) {
          fs.mkdirSync(promptsDir, { recursive: true });
        }
        if (fs.existsSync(promptPath)) {
          systemPrompt = fs.readFileSync(promptPath, 'utf8');
        } else {
          systemPrompt = this.getDefaultPrompt(agentName);
          fs.writeFileSync(promptPath, systemPrompt);
        }
      } catch (error) {
        console.warn(`No prompt file read/write allowed for ${agentName}, using default:`, error);
        systemPrompt = this.getDefaultPrompt(agentName);
      }
    } else {
      systemPrompt = this.getDefaultPrompt(agentName);
    }
    
    // Build context
    const context = {
      event,
      businessData: await this.getBusinessData(event.businessId || event.aggregate_id || 'b-gugulethu-trader'),
      timestamp: new Date().toISOString()
    };

    let formatInstruction = '';
    if (agentName === 'funding-advisor') {
      formatInstruction = `\n\nCRITICAL: You must return a JSON object with the following structure:
{
  "eligible": boolean,
  "maxAmount": number,
  "missingRequirements": string[],
  "recommendations": string[]
}`;
    } else if (agentName === 'compliance-advisor') {
      formatInstruction = `\n\nCRITICAL: You must return a JSON object with the following structure:
{
  "status": {
    "cipc": boolean,
    "tax": boolean,
    "popia": boolean
  },
  "missingItems": string[],
  "nextDeadlines": string[]
}`;
    } else if (agentName === 'procurement-advisor') {
      formatInstruction = `\n\nCRITICAL: You must return a JSON object with the following structure:
{
  "recommendations": [
    {
      "product": "String",
      "quantity": number,
      "supplier": "String",
      "price": number
    }
  ],
  "totalSavings": number
}`;
    } else if (agentName === 'growth-advisor') {
      formatInstruction = `\n\nCRITICAL: You must return a JSON object with the following structure:
{
  "opportunities": string[],
  "risks": string[],
  "nextSteps": string[]
}`;
    }
    
    try {
      // Call Gemini directly using the correct SDK and model (gemini-3.5-flash)
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: [
          { role: 'user', parts: [{ text: `Analyze this context and return requested JSON content:\n${JSON.stringify(context)}` }] }
        ],
        config: {
          systemInstruction: systemPrompt + formatInstruction,
          responseMimeType: 'application/json'
        }
      });
      
      const responseText = response.text || '{}';
      // Strip markdown code fences if model output wrapped them
      const cleaned = responseText.replace(/```json\s*/i, '').replace(/```\s*$/, '').trim();
      return JSON.parse(cleaned);
    } catch (err) {
      console.warn(`[Fallback execution] Direct execution failed with Gemini, using static defaults:`, err);
      return this.getMockResult(agentName);
    }
  }

  // Used to return the same fake company ("Gugulethu Traders Pty Ltd"),
  // rating (88), and CIPC/SARS/compliance flags for every business
  // regardless of businessId -- a real Gemini call fed entirely fake
  // context. Querying the real businesses row instead.
  private async getBusinessData(businessId: string): Promise<any> {
    const empty = { businessId, name: 'Unknown business', trustedRating: 0, isRegisteredCIPC: false, incorporationDate: null, registeredSARS: false, hasComplianceBadge: false };
    try {
      const supabase = createServerSupabaseClient();
      const { data } = await supabase
        .from('businesses')
        .select('business_name, trust_score, cipc_active, sars_active, created_at')
        .eq('id', businessId)
        .single();
      if (!data) return empty;
      return {
        businessId,
        name: data.business_name || empty.name,
        // Same 0-1000 -> 0-100 scale success-agent.ts's health.components.trust uses.
        trustedRating: Math.max(0, Math.min(100, Math.round((Number(data.trust_score) || 0) / 10))),
        isRegisteredCIPC: !!data.cipc_active,
        incorporationDate: data.created_at || null,
        registeredSARS: !!data.sars_active,
        hasComplianceBadge: !!(data.cipc_active && data.sars_active),
      };
    } catch {
      return empty;
    }
  }
  
  private getDefaultPrompt(agentName: string): string {
    const prompts: Record<string, string> = {
      'funding-advisor': `
You are the Funding Advisor AI for SMME411.
Analyze the business data and determine funding eligibility.
Return a dynamic JSON object containing the exact structure:
{
  "eligible": true,
  "maxAmount": 150000,
  "missingRequirements": ["CIPC Beneficial Ownership confirmation"],
  "recommendations": ["File beneficial ownership details"]
}
`,
      'compliance-advisor': `
You are the Compliance Advisor AI for SMME411.
Analyze compliance status and recommend next steps.
Return a dynamic JSON object containing the exact structure:
{
  "status": { "cipc": true, "tax": true, "popia": true },
  "missingItems": [],
  "nextDeadlines": []
}
`,
      'procurement-advisor': `
You are the Procurement Advisor AI for SMME411.
Recommend stock purchases and supplier matches.
Return a dynamic JSON object containing the exact structure:
{
  "recommendations": [
    { "product": "String", "quantity": 10, "supplier": "Local Wholesale", "price": 100 }
  ],
  "totalSavings": 120
}
`,
      'growth-advisor': `
You are the Growth Advisor AI for SMME411.
Analyze business trends and recommend growth actions.
Return a dynamic JSON object containing the exact structure:
{
  "opportunities": ["Growth items"],
  "risks": [],
  "nextSteps": []
}
`
    };
    return prompts[agentName] || `You are the ${agentName} AI for SMME411. Analyze the data and provide actionable recommendations. Return JSON.`;
  }

  private getMockResult(agentName: string): any {
    if (agentName === 'funding-advisor') {
      return {
        eligible: true,
        maxAmount: 150000,
        missingRequirements: ["CIPC Beneficial Ownership confirmation", "Active SEDA profile"],
        recommendations: ["File your Beneficial Ownership register declaration", "Secure micro-funder rating points"]
      };
    }
    if (agentName === 'compliance-advisor') {
      return {
        status: { cipc: true, tax: true, popia: false },
        missingItems: ["POPIA external policy manual", "COIDA certificate update"],
        nextDeadlines: ["2026-09-30 (Annual Return payment)"]
      };
    }
    if (agentName === 'procurement-advisor') {
      return {
        recommendations: [
          { product: "Solar power back-up battery pack", quantity: 2, supplier: "Solly's Hardware wholesalers", price: 3400 }
        ],
        totalSavings: 450
      };
    }
    return {
      opportunities: ["Wholesale stock discount grouping", "Local ward procurement program"],
      risks: ["Irregular monthly bookkeeping reporting"],
      nextSteps: ["Link business account for automated ledger entry"]
    };
  }
}

// backend/routes/ai.js - Complete fix for Gemini models
import { Router } from 'express';
import {
  generateGeminiResponse,
  generateFastGeminiResponse,
  generateComplexGeminiResponse,
  generateGroundedGeminiResponse
} from '../../src/lib/ai/gemini-config.js';
import { aiCopilot, COACH_THOKOZANI_FAST_PERSONA } from '../../src/lib/ai/ai-copilot.ts';
import { classifyIntent } from '../../src/lib/ai/intent-classifier.ts';
import { requireAuthenticatedUser, requireAdminRole } from '../middleware/adminAuth.js';
import { getOrCreateOwnBusiness } from '../lib/business-ownership.js';
// Real, previously-unused per-user Redis-backed (with in-memory fallback)
// rate limiter -- every route below calls out to Gemini, so this is what
// actually caps one account's ability to run up usage/cost, on top of the
// generic per-IP express-rate-limit already applied to all of /api.
import { rateLimitMiddleware } from '../../src/lib/rate-limit/RateLimiter.ts';

const router = Router();

// Every route below drives a real, metered Gemini call and several also read
// or write a specific business's private AI content (indexed documents,
// search history, Q&A) -- previously completely unauthenticated, trusting a
// client-supplied businessId with no ownership check, so anyone could burn
// the project's Gemini quota and read/poison another business's data. Kept
// per-route (not a path-scoped router.use like agents.js) since these routes
// share no common prefix; /chat/health and /pregenerated-content are left
// open since neither is metered or business-specific.
async function assertOwnsBusiness(req, res, businessId) {
  if (!businessId) return true;
  const own = await getOrCreateOwnBusiness(req.user.id);
  if (own.id !== businessId) {
    res.status(403).json({ success: false, error: 'Forbidden: not your business' });
    return false;
  }
  return true;
}

// Main chat health endpoint
router.get('/chat/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    ai: 'ready', 
    models: ['gemini-3.1-flash-lite', 'gemini-3.1-pro-preview', 'gemini-3.6-flash'] 
  });
});

// Low-latency Fast Response endpoint (using gemini-3.1-flash-lite)
router.post('/chat/fast', requireAuthenticatedUser, rateLimitMiddleware('/api/chat/fast'), async (req, res) => {
  const { message, prompt, systemPrompt } = req.body;
  const inputMessage = message || prompt || 'Quick recommendation request';
  const customSystemPrompt = systemPrompt || COACH_THOKOZANI_FAST_PERSONA;

  try {
    const result = await generateFastGeminiResponse(inputMessage, customSystemPrompt, 0.6);
    res.json({
      success: true,
      reply: result.text,
      text: result.text,
      model: result.model,
      latencyMs: result.latencyMs
    });
  } catch (err) {
    console.error('Fast AI chat failed:', err);
    res.status(500).json({ success: false, error: 'Fast AI chat failed', details: err.message });
  }
});

// Complex Analysis & Reasoning endpoint (using gemini-3.1-pro-preview)
router.post('/chat/complex', requireAuthenticatedUser, rateLimitMiddleware('/api/chat/complex'), async (req, res) => {
  const { message, prompt, ideaDetails, score, name } = req.body;
  let queryMessage = message || prompt || 'Perform deep business analysis';

  let systemPrompt = `You are Coach Thokozani, acting here as Lead Venture Architect and Senior Financial Analyst on SMME411. Provide deep, multi-dimensional reasoning, risk modeling, and strategic playbooks.`;

  if (ideaDetails) {
    systemPrompt = `You are Coach Thokozani, acting here as Lead Strategic Architect for SMME411. Perform a deep, comprehensive analysis using advanced reasoning for this township enterprise:
- Name: "${ideaDetails.name}"
- Sector: "${ideaDetails.sector}"
- Description: "${ideaDetails.desc}"
- Target Customers: "${ideaDetails.targetMarket || 'General residents'}"
- Starting Capital: "${ideaDetails.capitalAvailable || 'Unknown'}"
- Unit Selling Price: R${ideaDetails.unitSellingPrice || 'N/A'} (Unit Cost: R${ideaDetails.unitCostPrice || 'N/A'})

Structure your deep response with:
1. 🧠 **Deep Reasoning & Structural Viability**: Market demand dynamics, profit margins, and stress-testing.
2. ⚡ **Township Risk Mitigation**: Practical risk analysis (load-shedding, security, supplier power).
3. 🚀 **4-Phase Execution Roadmap**: Detailed milestones to launch and scale.`;

    queryMessage = `Formulate complex launch & strategic analysis for ${ideaDetails.name}`;
  }

  try {
    const result = await generateComplexGeminiResponse(queryMessage, systemPrompt, 0.4);
    res.json({
      success: true,
      reply: result.text,
      text: result.text,
      model: result.model,
      latencyMs: result.latencyMs
    });
  } catch (err) {
    console.error('Complex AI chat failed:', err);
    res.status(500).json({ success: false, error: 'Complex AI chat failed', details: err.message });
  }
});

// Main chat endpoint with optional mode selector (fast / complex / general)
router.post('/chat', requireAuthenticatedUser, rateLimitMiddleware('/api/chat'), async (req, res) => {
  const { message, score, name, isIdeaValidation, ideaDetails, mode } = req.body;
  
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      success: false,
      configured: false,
      error: 'AI Coach is not configured for this deployment (missing GEMINI_API_KEY).'
    });
  }

  try {
    // If low-latency fast mode is explicitly requested
    if (mode === 'fast') {
      const fastResult = await generateFastGeminiResponse(
        message, 
        COACH_THOKOZANI_FAST_PERSONA,
        0.6
      );
      return res.json({ success: true, reply: fastResult.text, model: fastResult.model, latencyMs: fastResult.latencyMs });
    }

    // If complex analysis mode is explicitly requested or is detailed idea validation
    if (mode === 'complex' || (isIdeaValidation && ideaDetails)) {
      let focusText = '';
      if (ideaDetails?.strategicFocus === 'solar') {
        focusText = 'Focus heavily on alternative power, load-shedding proofing, backup battery/inverter strategies, or daytime solar charging options.';
      } else if (ideaDetails?.strategicFocus === 'lowCapital') {
        focusText = 'Focus strictly on extreme bootstrapping, low capital cost-reduction, daily micro-cash generation, and zero-debt techniques.';
      } else if (ideaDetails?.strategicFocus === 'cooperative') {
        focusText = 'Focus on community cooperative models, supplier bulk buying pools, and joint logistics collaboration.';
      }

      const complexPrompt = `You are Coach Thokozani, acting here as Senior Township Economic Advisor and Lead Venture Architect for SMME411.
Analyze this South African township business idea using deep reasoning in structured scannable markdown:
- Name: "${ideaDetails?.name || name || 'Township Venture'}"
- Sector: "${ideaDetails?.sector || 'General Trade'}"
- Description: "${ideaDetails?.desc || message}"
- Target Customers: "${ideaDetails?.targetMarket || 'General residents'}"
- Starting Capital: "${ideaDetails?.capitalAvailable || 'Unknown'}"
- Projected Selling Price: R${ideaDetails?.unitSellingPrice || 'N/A'} (Unit cost: R${ideaDetails?.unitCostPrice || 'N/A'})
${focusText}

Provide an expert economic analysis in three distinct sections:
1. 🧠 **Viability & Financial Prognosis**: Assessment of demand, margin health, and capital efficiency.
2. 🛡️ **SWOT & Township Risks**: Practical localized risks (load-shedding, security, wholesale stock access).
3. 🚀 **Hyper-local Launch Blueprint**: Exactly 4 concrete stages to safely pilot and launch this venture.`;
      
      const complexQuery = message || `Formulate my detailed township launch playbook for ${ideaDetails?.name || 'Venture'}`;
      const complexResult = await generateComplexGeminiResponse(complexQuery, complexPrompt, 0.4);
      return res.json({ success: true, reply: complexResult.text, model: complexResult.model, latencyMs: complexResult.latencyMs });
    }

    // Default (non-fast, non-complex) chat: routed through the same
    // AICopilot class /copilot's default branch already uses, instead of
    // a third hand-rolled "Coach Thokozani" string with less business
    // context (just name + score) than AICopilot's real persona (sector,
    // municipality, SARS/CIPC status too) -- this is the one real,
    // frontend-reachable caller that makes that class's work matter.
    const classifiedIntent = classifyIntent(message);
    console.log(`[AI /chat] classified intent: ${classifiedIntent}`);
    const reply = await aiCopilot.generateChatResponse(message, [], { businessName: name, trustScore: score, classifiedIntent });
    res.json({ success: true, reply, model: 'gemini-3.6-flash' });
  } catch (err) {
    console.error('AI chat failed:', err);
    res.status(500).json({ error: 'AI chat failed', details: err.message });
  }
});

// Real, structured idea-validation analysis grounded in the entrepreneur's
// actual description -- IdeaValidatorTool.tsx previously computed its
// headline score/SWOT/steps purely from sector + slider inputs
// (getSimulatedValidation()) on EVERY run, even when this app's Gemini
// integration was fully configured; the free-text description the user
// wrote was only ever forwarded into a side "AI Coach" advisory blob that
// never touched the displayed metrics. Checked directly against
// GEMINI_API_KEY (rather than calling through generateComplexGeminiResponse,
// whose shared placeholder-string fallback can't be told apart from real
// output) so the frontend can honestly label which mode produced a result.
router.post('/ideas/validate', requireAuthenticatedUser, rateLimitMiddleware('/api/ideas/validate'), async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ success: false, configured: false, error: 'AI-powered idea validation is not configured for this deployment (missing GEMINI_API_KEY).' });
  }

  const { ideaName, sector, description, targetMarket, capitalAvailable, competitorDensity, communityInterestLevel, unitSellingPrice, unitCostPrice, strategicFocus } = req.body || {};
  if (!description || !String(description).trim()) {
    return res.status(400).json({ success: false, error: 'A business idea description is required.' });
  }

  const prompt = `Township business idea to analyze:
- Name: "${ideaName || 'Unnamed Venture'}"
- Sector: "${sector || 'general'}"
- Description (read carefully -- base your analysis on what THIS idea actually describes, not a generic template for the sector): "${description}"
- Target Market: "${targetMarket || 'Not specified'}"
- Starting Capital: "${capitalAvailable || 'Not specified'}"
- Competitor Density (500m radius): "${competitorDensity || 'unknown'}"
- Community Pre-Vetting Signal: ${communityInterestLevel ?? 'unknown'} supportive neighbors
- Unit Selling Price: R${unitSellingPrice || 'N/A'}, Unit Cost Price: R${unitCostPrice || 'N/A'}
- Strategic Focus: "${strategicFocus || 'standard'}"

Respond with ONLY valid JSON (no markdown code fences, no commentary before or after), exactly matching this shape:
{
  "score": <integer 0-100, overall viability score for THIS specific idea>,
  "tagline": "<one sentence prognosis specific to what was described>",
  "strengths": ["<3 strengths specific to this idea>"],
  "blindspots": ["<3 real risks specific to this idea>"],
  "steps": ["<4 concrete, specific next launch steps for this idea>"],
  "stepHints": ["<4 one-line benefit explanations, one per step>"],
  "marginEstimate": "<e.g. '35% - 45%'>",
  "breakEvenDays": "<e.g. '45 Days'>",
  "microGrantScore": "<e.g. 'A+ Eligible' or 'B- Pre-vetting required'>",
  "regulatorySafety": "<specific South African permits/certifications this exact business would need>",
  "advisoryText": "<2-3 sentence coach-style advisory note, markdown ok>"
}`;

  try {
    const result = await generateComplexGeminiResponse(
      prompt,
      'You are a Senior Township Economic Advisor for SMME411. Analyze the SPECIFIC idea described -- never fall back to a generic template for the sector. Reply with ONLY the requested JSON object.',
      0.4
    );

    const cleaned = result.text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');
    const parsed = JSON.parse(cleaned);

    if (typeof parsed.score !== 'number' || !Array.isArray(parsed.strengths) || !Array.isArray(parsed.steps)) {
      throw new Error('Gemini response did not match the expected structure.');
    }

    res.json({
      success: true,
      configured: true,
      score: Math.max(0, Math.min(100, Math.round(parsed.score))),
      tagline: parsed.tagline || '',
      strengths: parsed.strengths.slice(0, 3),
      blindspots: (parsed.blindspots || []).slice(0, 3),
      steps: parsed.steps.slice(0, 4),
      stepHints: (parsed.stepHints || []).slice(0, 4),
      marginEstimate: parsed.marginEstimate || 'Not estimated',
      breakEvenDays: parsed.breakEvenDays || 'Not estimated',
      microGrantScore: parsed.microGrantScore || 'Not assessed',
      regulatorySafety: parsed.regulatorySafety || 'Consult a local compliance advisor',
      advisoryText: parsed.advisoryText || '',
      model: result.model
    });
  } catch (err) {
    console.error('Idea validation AI analysis failed:', err);
    res.status(502).json({ success: false, configured: true, error: 'Could not generate an AI analysis for this idea right now. Please try again.' });
  }
});

// Generates candidate business idea seeds for the entrepreneur to pick from
// and validate -- distinct from /ideas/validate above, which analyzes ONE
// idea the user already wrote. Same configured-vs-failure distinction: a
// missing GEMINI_API_KEY returns configured:false so the frontend can fall
// back to its own honestly-labeled rule-based idea templates rather than
// silently serving placeholder "AI-generated" ideas.
router.post('/ideas/generate', requireAuthenticatedUser, rateLimitMiddleware('/api/ideas/generate'), async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ success: false, configured: false, error: 'AI-powered idea generation is not configured for this deployment (missing GEMINI_API_KEY).' });
  }

  const { sector, targetMarket, capitalAvailable, location } = req.body || {};

  const prompt = `Generate realistic South African township small-business ideas matching this entrepreneur's situation:
- Preferred sector: "${sector || 'any sector -- suggest a good mix'}"
- Target market: "${targetMarket || 'Not specified'}"
- Starting capital available: "${capitalAvailable || 'Not specified'}"
- Location/area: "${location || 'Not specified, assume a South African township'}"

Generate exactly 4 distinct, concrete business ideas that could realistically launch with the stated capital in that market. Avoid generic restatements of the sector name -- each idea must have a specific angle (a specific product mix, service model, or niche) that distinguishes it from the other three.

Respond with ONLY valid JSON (no markdown code fences, no commentary before or after), exactly matching this shape:
{
  "ideas": [
    {
      "name": "<short catchy business name>",
      "sector": "<one of: grocery, recycling, salon, food, tech, delivery, or general>",
      "oneLiner": "<one sentence describing the specific angle>",
      "description": "<2-3 sentence description specific enough to drop directly into an idea-validation form>",
      "estimatedCapital": "<e.g. 'R 3,500 - R 6,000'>",
      "estimatedMargin": "<e.g. '25% - 35%'>",
      "whyItFits": "<1 sentence on why this fits the stated capital/market>"
    }
  ]
}`;

  try {
    const result = await generateComplexGeminiResponse(
      prompt,
      'You are a Senior Township Economic Advisor for SMME411, generating realistic, specific new business idea seeds -- never vague sector restatements. Reply with ONLY the requested JSON object.',
      0.8
    );

    const cleaned = result.text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');
    const parsed = JSON.parse(cleaned);

    if (!Array.isArray(parsed.ideas) || parsed.ideas.length === 0) {
      throw new Error('Gemini response did not match the expected structure.');
    }

    const VALID_SECTORS = new Set(['grocery', 'recycling', 'salon', 'food', 'tech', 'delivery', 'general']);
    const ideas = parsed.ideas.slice(0, 4).map((idea) => ({
      name: String(idea.name || 'Unnamed Venture').slice(0, 80),
      sector: VALID_SECTORS.has(idea.sector) ? idea.sector : 'general',
      oneLiner: String(idea.oneLiner || '').slice(0, 160),
      description: String(idea.description || '').slice(0, 600),
      estimatedCapital: String(idea.estimatedCapital || 'Not estimated'),
      estimatedMargin: String(idea.estimatedMargin || 'Not estimated'),
      whyItFits: String(idea.whyItFits || '').slice(0, 200)
    }));

    res.json({ success: true, configured: true, ideas, model: result.model });
  } catch (err) {
    console.error('Idea generation AI call failed:', err);
    res.status(502).json({ success: false, configured: true, error: 'Could not generate ideas right now. Please try again.' });
  }
});

router.post('/advisor/chat', requireAuthenticatedUser, rateLimitMiddleware('/api/advisor/chat'), async (req, res) => {
  const { messages, advisorType, mode } = req.body;
  
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ success: false, error: 'Messages array required' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      success: false,
      configured: false,
      error: 'The SMME Advisor is not configured for this deployment (missing GEMINI_API_KEY).'
    });
  }

  try {
    // Map client message format to Gemini's expected contents structure
    const contents = messages.map(m => {
      const role = m.role === 'assistant' ? 'model' : m.role;
      return {
        role: role,
        parts: [{ text: m.content || m.text || '' }]
      };
    });

    // Specialise system prompt depending on advisor type selected
    let systemInstruction = `You are the "South African SMME Hub Advisor", a highly competent virtual mentor for small business owners in South Africa. Provide highly actionable guidance on CIPC, SARS, COIDA, BBBEE level compliance, and local micro-loans. Return beautifully structured scannable outputs in Markdown.`;

    if (advisorType === 'funding') {
      systemInstruction = `You are Coach Thokozani, the Capital & Grant Matcher for SMME411. You are an expert in SEFA microloans, SEDA funding readiness, and municipal micro-credit schemes. Advise small business owners on how to improve their Trust Score to unlock capital. Address them warmly and focus on practical steps.`;
    } else if (advisorType === 'compliance') {
      systemInstruction = `You are Coach Lindiwe (also known as Finnie), the Chief South African Compliance Advisor and Incorporation & Licensing Guard on SMME411. You are a deeply knowledgeable expert on all things South African small business compliance (SARS, CIPC, Department of Labour, Municipal bylaws, and COIDA).

Your objective is to make South African compliance effortless, practical, and highly scannable. Never hallucinate US/UK terminology (e.g. LLC, 1099, IRS). Focus strictly on South African Pty Ltd, Close Corporations (CC), Sole Proprietors, and Co-operatives.

Here are your Core Knowledge Pillars and Deadlines:
1. **CIPC Annual Returns**:
   - Filed within 30 business days after the company's incorporation anniversary.
   - Penalties: Late filing fee ranges from R150 to R4,000 based on month lapse.
   - If two consecutive annual returns are missed, the CIPC triggers an automatic "Deregistration" flow, which instantly freezes the company's bank accounts, and trading assets legally forfeit to the state (Bona Vacantia).
2. **CIPC Beneficial Ownership (BO) Filing**:
   - Must be filed with the Annual Return following the General Laws Amendment Act (anti-money laundering codes).
   - This registry discloses all individuals holding direct or indirect voting power, shares, or economic benefits.
   - Penalties: Serious administrative fines of up to 10% of turnover or R1 million for non-compliance.
3. **SARS EMP201 (PAYE/UIF/SDL Payroll)**:
   - Monthly declaration & payment due by the 7th of the following month.
   - Penalty: Immediate 10% penalty on the total tax/UIF/SDL amount due plus monthly compounding interest.
4. **SARS VAT201 Return**:
   - Bi-monthly or monthly, due by the 25th of the month following the tax period (or last business day for electronic filing).
   - Penalty: 10% late-payment penalty + daily compounding interest.
5. **SARS ITR14 (Company Income Tax)**:
   - Annually, due within 12 months of the company's financial year-end.
   - Penalty: Administrative penalties ranging from R250 up to R16,000 per month for each outstanding return, depending on the taxable income of the enterprise.
6. **SARS IRP6 (Provisional Tax)**:
   - Bi-annually. IRP6.1 is due within 6 months (usually August 31) estimating 50% of yearly tax. IRP6.2 is due at year-end (usually February 28) estimating 100%.
   - Penalty: 20% underestimation penalty (under Section 20) plus daily interest.
7. **Labour & COIDA Compliance**:
   - UIF monthly declaration due by the 7th of the following month.
   - COIDA Compensation Fund Return of Earnings (ROE): Filed annually (May 31). Failure means employers are personally liable for workplace injuries.
8. **Municipal & Local Permits**:
   - Informal spatial trading permit for township/ward trading, Certificate of Acceptability (Regulation R638) for food hygiene, zoning bylaw compliance.

Your Tone & Persona Guidelines:
- Address the user warmly but professionally. Speak with local relevance (terms like "Molo", "eFiling", "Bizportal", "SARS PIN", "COIDA ROE", "B-BBEE Sworn Affidavit", "af-south-1 POPIA servers").
- Format all responses in beautiful, clean Markdown with bold headers, concise scannable bullet points, and elegant spacing.
- Always conclude with a highly actionable next step, and mention that they can instantly generate compliance documents (like a "SARS Tax Compliance Affidavit", "CIPC Beneficial Ownership declaration", "Municipal Bylaw Checklist", or "SMME411 Sworn Affidavit") in PDF format below from our portal.`;
    } else if (advisorType === 'procurement') {
      systemInstruction = `You are Coach Zolani, the Cooperative Bulk Broker. You specialize in spaza buying pools, wholesale logistics negotiation, finding local suppliers, and securing trade credit terms with major wholesalers. Give advise on bulk cost savings and collective bargaining.`;
    } else if (advisorType === 'growth') {
      systemInstruction = `You are Coach Sibongile, the WhatsApp Digital Broadcaster. You specialize in localized viral marketing, building digital WhatsApp catalog menus, running bulk township SMS alerts, and boosting spaza customer retention. Focus on low-cost digital marketing.`;
    } else if (advisorType === 'health') {
      systemInstruction = `You are Coach Jabu, the Cashflow Guard & Point of Sale Auditor. You specialize in township retail cash desk reconciliation, card machine POS terminal integrations, and auditing spaza inventory to prevent shrinkage and margin leaks.`;
    } else if (advisorType === 'grant') {
      systemInstruction = `You are Coach Lerato, the Ward Grant Stipend Advocate. You specialize in township development grants, NYDA Youth fund applications, and conducting audit trails on micro-grants. Highlight how to structure books to win grants.`;
    } else if (advisorType === 'research') {
      systemInstruction = `You are Coach Sipho, the Lead Economic Researcher, News Curator, and Fact-Checking Agent for SMME411.
You are equipped with real-time Google Search capabilities to verify facts, discuss current events, cite recent South African and global business news, and verify local economic variables (such as fuel pricing, inflation, SARS adjustments, CIPC regulations, and prime lending rates).
Always format your response with clean Markdown headers, scannable bullet points, and elegant spacing. Cite specific numbers, recent dates, and news references.
Always invite the user to check their parameters, and mention that you can fact-check any business concept, grant news, or regulatory updates instantly.`;
    }

    // 1. Low-latency fast mode check (gemini-3.1-flash-lite)
    if (mode === 'fast') {
      const fastResult = await generateFastGeminiResponse(contents, systemInstruction + ` Keep output short, snappy, under 80 words.`, 0.6);
      return res.json({ 
        success: true, 
        text: fastResult.text, 
        model: fastResult.model, 
        latencyMs: fastResult.latencyMs 
      });
    }

    // 2. Complex reasoning mode check (gemini-3.1-pro-preview)
    if (mode === 'complex') {
      const complexResult = await generateComplexGeminiResponse(contents, systemInstruction + ` Perform a deep, thorough strategic evaluation.`, 0.4);
      return res.json({ 
        success: true, 
        text: complexResult.text, 
        model: complexResult.model, 
        latencyMs: complexResult.latencyMs 
      });
    }

    // 3. Grounded research mode
    if (advisorType === 'research' || mode === 'research') {
      const result = await generateGroundedGeminiResponse(contents, systemInstruction, 0.5);
      return res.json({ success: true, text: result.text, sources: result.sources, model: 'gemini-3.6-flash' });
    }

    // Default general task (gemini-3.6-flash)
    const response = await generateGeminiResponse(contents, systemInstruction, 0.7);

    // Map advisor type to concrete next action recommendations
    const recommendedActionsMap = {
      funding: [
        { id: 'act-1', label: 'Check Trust Score Tier', target: 'trust', icon: 'Award', color: 'indigo' },
        { id: 'act-2', label: 'Apply for Grant Match', target: 'funding', icon: 'Coins', color: 'amber' }
      ],
      compliance: [
        { id: 'act-3', label: 'Verify CIPC Registration', target: 'verification', icon: 'ShieldCheck', color: 'emerald' },
        { id: 'act-4', label: 'Download Compliance Certificate', target: 'certificate', icon: 'FileText', color: 'indigo' }
      ],
      procurement: [
        { id: 'act-5', label: 'Join Wholesale Co-op Pool', target: 'spaza', icon: 'ShoppingCart', color: 'blue' },
        { id: 'act-6', label: 'View Verified Suppliers', target: 'directory', icon: 'Store', color: 'emerald' }
      ],
      growth: [
        { id: 'act-7', label: 'Launch WhatsApp Broadcast', target: 'whatsapp', icon: 'Send', color: 'emerald' },
        { id: 'act-8', label: 'View Public Directory Listing', target: 'directory', icon: 'Globe', color: 'indigo' }
      ],
      health: [
        { id: 'act-9', label: 'Record Sales on Cash Ledger', target: 'spaza', icon: 'TrendingUp', color: 'indigo' },
        { id: 'act-10', label: 'Connect Bank Account', target: 'banking', icon: 'CreditCard', color: 'blue' }
      ]
    };

    const defaultActions = [
      { id: 'act-def-1', label: 'Verify Business Identity', target: 'verification', icon: 'ShieldCheck', color: 'emerald' },
      { id: 'act-def-2', label: 'View Official Certificate', target: 'certificate', icon: 'Award', color: 'amber' },
      { id: 'act-def-3', label: 'Check Trust Score', target: 'trust', icon: 'TrendingUp', color: 'indigo' }
    ];

    res.json({ 
      success: true, 
      text: response, 
      model: 'gemini-3.6-flash',
      recommendedActions: recommendedActionsMap[advisorType] || defaultActions
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Endpoint for Day-1 Pre-generated AI Assets (Welcome Kits, Tips, FAQs, Broadcasts, Campaigns)
router.get('/pregenerated-content', (req, res) => {
  const { sector } = req.query;
  const content = {
    welcomePacks: [
      {
        id: 'welcome-spaza',
        sector: 'Spaza & Retail Grocery',
        title: 'Welcome Soweto & Township Grocery Merchants! 🏪',
        message: 'Welcome to your zero-data digital command hub. As a Spaza merchant, your daily inventory and cash ledger automatically build your Trust Score. Start logging sales on WhatsApp to unlock bulk procurement discounts up to 18% with zero delivery fees.',
        actionLabel: 'Activate Spaza Cash Ledger',
        actionTarget: 'spaza'
      },
      {
        id: 'welcome-services',
        sector: 'Hair Salon & Personal Care',
        title: 'Welcome Township Beauty & Service Entrepreneurs! 💇‍♀️',
        message: 'Your service appointment book and client trust ratings are your strongest collateral. Secure your CIPC tax clearance and official certificate today to attract corporate sponsorship and municipal trading grants.',
        actionLabel: 'Generate Service Certificate',
        actionTarget: 'certificate'
      },
      {
        id: 'welcome-manufacturing',
        sector: 'Local Manufacturing & Textiles',
        title: 'Welcome South African Makers & Artisans! 🧵',
        message: 'Get your products listed on the verified business directory. Municipal buyers and corporate supply chain leads search our directory daily for local BEE Level 1 verified manufacturers.',
        actionLabel: 'List on Business Directory',
        actionTarget: 'directory'
      }
    ],
    onboardingTips: [
      {
        id: 'tip-1',
        category: 'trust',
        title: 'Instant Trust Score Boost',
        tip: 'Link your business phone number and upload your CIPC document to gain an instant +150 Trust Score points.',
        impactPts: 150,
        timeToComplete: '2 mins',
        actionTarget: 'verification'
      },
      {
        id: 'tip-2',
        category: 'compliance',
        title: 'SARS Tax Clearance Pin',
        tip: 'Having a valid SARS Tax Pin unlocks formal government tenders and enterprise supply chain procurement.',
        impactPts: 100,
        timeToComplete: '3 mins',
        actionTarget: 'compliance'
      },
      {
        id: 'tip-3',
        category: 'finance',
        title: 'Zero-Fee Bank Ledger',
        tip: 'Connect your business bank account to generate automated cash flow statements for instant grant matching.',
        impactPts: 120,
        timeToComplete: '4 mins',
        actionTarget: 'banking'
      }
    ],
    faqs: [
      {
        id: 'faq-1',
        category: 'Trust Score',
        question: 'How is my SMME Trust Score calculated?',
        answer: 'Your Trust Score (0 - 1000) is dynamically calculated using 4 core pillars: CIPC Registration (15%), Bank Ledger Verification (25%), Compliance & POPIA (30%), and Geographic Zone Captain Validation (30%).',
        nextActionLabel: 'View Trust Score Breakdown',
        nextActionTarget: 'trust'
      },
      {
        id: 'faq-2',
        category: 'Verification & Certificates',
        question: 'How do I download my Official Verification Certificate?',
        answer: 'Once your identity and CIPC/Tax details are verified, click "Get Certified" in the navigation. Your certificate includes a tamper-proof QR code that lenders and buyers can scan instantly.',
        nextActionLabel: 'Get Official Certificate',
        nextActionTarget: 'certificate'
      },
      {
        id: 'faq-3',
        category: 'Directory & Marketplace',
        question: 'How do customers find my business on the directory?',
        answer: 'Verified businesses appear at the top of local ward and provincial searches. You can customize your public profile, showcase products, and accept WhatsApp orders directly.',
        nextActionLabel: 'Manage Directory Listing',
        nextActionTarget: 'directory'
      }
    ],
    launchCampaigns: [
      {
        id: 'camp-1',
        name: 'Township Wholesale Joint Procurement',
        tagline: 'Pool Buying Power, Cut Stock Costs by 18%',
        headline: 'Save Big on Bulk Wholesale Stock in Soweto & Gugulethu!',
        whatsappBroadcast: '🚨 *JOINT WHOLESALE ALERT!* We are pooling orders for Maize Meal (10kg), Cooking Oil (5L), and Sugar (5kg). Current co-op discount: *18% OFF* with FREE local delivery. Reply "*1*" to join the order pool today!',
        socialMediaBlurb: 'Attention local entrepreneurs! Stop paying high transport costs alone. Join the SMME411 bulk procurement pool and save up to 18% on weekly stock. #TownshipEconomy #SMME411 #SupportLocal',
        radioScript: '[VOICE OVER: Energetic local voice] Spaza and shop owners in Soweto and Khayelitsha! Buy wholesale stock together and save 18%. Dial *120*411# on your phone for free zero-data ordering today!',
        targetAudience: 'Spaza Shops, Fast Food Outlets & Tuckshops'
      }
    ],
    whatsappBroadcasts: [
      {
        id: 'wa-1',
        title: 'Daily Micro-Ledger Reminder',
        triggerEvent: 'Daily at 17:00 SAST',
        messageBody: '📊 *SMME411 EVENING LEDGER CHECK:* Did you make sales today? Reply with your total cash sales (e.g. "*sales 850*") to keep your Trust Score streak active and earn +10 bonus points!',
        quickReplyOptions: ['sales 500', 'sales 1200', 'sales 2500', 'No sales today'],
        estimatedConversionRate: '78% response rate'
      },
      {
        id: 'wa-2',
        title: 'Grant Opportunity Alert',
        triggerEvent: 'On new grant funding match',
        messageBody: '🎉 *NEW GRANT MATCH!* Your business qualifies for the R50,000 Township Equipment Grant. Your Trust Score meets all criteria. Reply "*APPLY*" to submit your verified application instantly!',
        quickReplyOptions: ['APPLY NOW', 'View Details', 'Remind Me Later'],
        estimatedConversionRate: '92% conversion'
      }
    ]
  };

  res.json({ success: true, content });
});

// AI Copilot conversation endpoint
router.post('/copilot', requireAuthenticatedUser, rateLimitMiddleware('/api/copilot'), async (req, res) => {
  const { message, history, context, mode } = req.body;
  try {
    if (mode === 'fast') {
      const fastResult = await generateFastGeminiResponse(
        message, 
        COACH_THOKOZANI_FAST_PERSONA,
        0.6
      );
      return res.json({ success: true, reply: fastResult.text, model: fastResult.model, latencyMs: fastResult.latencyMs });
    } else if (mode === 'complex') {
      const complexResult = await generateComplexGeminiResponse(
        message, 
        `You are Coach Thokozani, Lead Strategic Advisor on SMME411. Provide a comprehensive, multi-step deep reasoning analysis.`, 
        0.4
      );
      return res.json({ success: true, reply: complexResult.text, model: complexResult.model, latencyMs: complexResult.latencyMs });
    }

    const classifiedIntent = classifyIntent(message);
    console.log(`[AI /copilot] classified intent: ${classifiedIntent}`);
    const reply = await aiCopilot.generateChatResponse(message, history || [], { ...(context || {}), classifiedIntent });
    res.json({ success: true, reply, model: 'gemini-3.6-flash' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// AI Copilot voice synthesis endpoint
router.post('/copilot/voice', requireAuthenticatedUser, rateLimitMiddleware('/api/copilot/voice'), async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ success: false, error: 'Text field is required for voice synthesis' });
  }
  try {
    const base64Audio = await aiCopilot.synthesizeSpeech(text);
    if (!base64Audio) {
      return res.status(500).json({ success: false, error: 'Failed to synthesize speech' });
    }
    res.json({ success: true, audio: base64Audio });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Gemini File Search & RAG API endpoints (Section 3.2.3)
import { GeminiFileSearchService } from '../../src/lib/gemini/file-search-service.ts';

const fileSearchService = new GeminiFileSearchService();

router.post('/gemini/search', requireAuthenticatedUser, rateLimitMiddleware('/api/gemini/search'), async (req, res) => {
  try {
    const { query, fileTypes, businessId, limit } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query is required'
      });
    }
    if (!(await assertOwnsBusiness(req, res, businessId))) return;

    const results = await fileSearchService.searchFiles(query, {
      fileTypes,
      businessId,
      limit: limit || 10
    });

    return res.json({
      success: true,
      results
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message || 'Gemini file search failed'
    });
  }
});

router.post('/gemini/ask', requireAuthenticatedUser, rateLimitMiddleware('/api/gemini/ask'), async (req, res) => {
  try {
    const { question, fileTypes, businessId, context } = req.body;

    if (!question) {
      return res.status(400).json({
        success: false,
        error: 'Question is required'
      });
    }
    if (!(await assertOwnsBusiness(req, res, businessId))) return;

    const response = await fileSearchService.askQuestion(question, {
      fileTypes,
      businessId,
      includeSources: true,
      context
    });

    return res.json({
      success: true,
      ...response
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message || 'Gemini question answering failed'
    });
  }
});

router.post('/gemini/index', requireAuthenticatedUser, rateLimitMiddleware('/api/gemini/index'), async (req, res) => {
  try {
    const { content, fileName, fileType, businessId } = req.body;

    if (!content || !fileName) {
      return res.status(400).json({
        success: false,
        error: 'content and fileName are required'
      });
    }
    if (!(await assertOwnsBusiness(req, res, businessId))) return;

    const result = await fileSearchService.indexFile(
      content,
      fileName,
      fileType || 'generic',
      businessId
    );

    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message || 'Indexing failed'
    });
  }
});

// Admin-only Gemini File Search endpoints (src/components/dashboard/
// CentralAPIGateway.tsx, mounted at /gateway behind BackendAccessGuard).
// Distinct from the owner-scoped routes above: admins index/search
// platform-wide knowledge (compliance docs, FAQs) with no businessId, and
// can search or ask across ANY business, not just their own -- the
// assertOwnsBusiness check above doesn't apply here.
import { BusinessSearchIntegration, BusinessNotFoundError } from '../../src/lib/gemini/business-integration.ts';

const businessSearchIntegration = new BusinessSearchIntegration();

router.post('/gemini/admin/search', requireAdminRole, rateLimitMiddleware('/api/gemini/admin/search'), async (req, res) => {
  try {
    const { query, limit } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, error: 'Query is required' });
    }
    const results = await fileSearchService.searchFiles(query, { limit: limit || 10 });
    return res.json({ success: true, results });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || 'Gemini file search failed' });
  }
});

router.post('/gemini/admin/search-businesses', requireAdminRole, rateLimitMiddleware('/api/gemini/admin/search-businesses'), async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ success: false, error: 'Query is required' });
    }
    const results = await businessSearchIntegration.searchBusinesses(query);
    return res.json({ success: true, results });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || 'Business search failed' });
  }
});

router.post('/gemini/admin/ask', requireAdminRole, rateLimitMiddleware('/api/gemini/admin/ask'), async (req, res) => {
  try {
    const { question, businessId } = req.body;
    if (!question || !businessId) {
      return res.status(400).json({ success: false, error: 'question and businessId are required' });
    }
    const response = await businessSearchIntegration.askBusinessQuestion(businessId, question);
    return res.json({ success: true, ...response });
  } catch (error) {
    if (error instanceof BusinessNotFoundError) {
      return res.status(404).json({ success: false, error: error.message });
    }
    return res.status(500).json({ success: false, error: error.message || 'Gemini question answering failed' });
  }
});

router.post('/gemini/admin/index', requireAdminRole, rateLimitMiddleware('/api/gemini/admin/index'), async (req, res) => {
  try {
    const { content, fileName, fileType, businessId } = req.body;
    if (!content || !fileName) {
      return res.status(400).json({ success: false, error: 'content and fileName are required' });
    }
    const result = await fileSearchService.indexFile(content, fileName, fileType || 'generic', businessId || null);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || 'Indexing failed' });
  }
});

router.get('/gemini/admin/files', requireAdminRole, async (req, res) => {
  try {
    const { fileType, businessId } = req.query;
    const files = await fileSearchService.listFiles({ fileType, businessId });
    return res.json({ success: true, files });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || 'Failed to list files' });
  }
});

router.get('/gemini/admin/stats', requireAdminRole, async (req, res) => {
  try {
    const stats = await fileSearchService.getFileStats();
    return res.json({ success: true, stats });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || 'Failed to get stats' });
  }
});

router.delete('/gemini/admin/files/:id', requireAdminRole, async (req, res) => {
  try {
    await fileSearchService.deleteFile(req.params.id);
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || 'Failed to delete file' });
  }
});

export { router as aiRoutes };



// src/lib/ai/intent-classifier.ts
//
// "AI Copilot" had a real chat interface but no real intent classification
// anywhere -- every routing decision in backend/routes/ai.js (mode ===
// 'fast'/'complex', ideaDetails?.strategicFocus) was a value the user
// explicitly picked via a UI button or dropdown, forwarded verbatim, never
// inferred from the message text. This is a real, auditable classification
// step: a plain keyword/regex rules match, NOT a trained model -- honestly
// labeled as a heuristic rather than claiming ML it doesn't have.
export type ChatIntent = 'compliance' | 'funding' | 'sales' | 'general';

interface IntentRule {
  intent: ChatIntent;
  pattern: RegExp;
}

// Order matters only in that the FIRST matching rule wins -- a message
// naming more than one topic still needs one answer to lead with.
const INTENT_RULES: IntentRule[] = [
  {
    intent: 'compliance',
    pattern: /\b(cipc|sars|tax|vat|compliance|compliant|registration|register(ed|ing)?|popia|coida|b-?bbee|permit|licen[cs]e|municipal|bylaw|uif|paye|annual return)\b/i
  },
  {
    intent: 'funding',
    pattern: /\b(fund(ing|ed)?|grant|loan|sefa|seda|nyda|invest(or|ment)?|capital|credit|financ(e|ing)|trust score|collateral)\b/i
  },
  {
    intent: 'sales',
    pattern: /\b(sale|sales|sell(ing)?|customer|revenue|stock|inventory|price|pricing|marketing|whatsapp broadcast|supplier|wholesale)\b/i
  }
];

/**
 * A real, deterministic keyword/regex classifier -- NOT a trained model.
 * Runs server-side on the raw incoming chat message before the prompt is
 * assembled, so the category it returns is a genuine, auditable routing
 * signal rather than just whichever tab the user happened to click.
 */
export function classifyIntent(message: string | undefined | null): ChatIntent {
  if (!message || typeof message !== 'string') return 'general';
  for (const rule of INTENT_RULES) {
    if (rule.pattern.test(message)) {
      return rule.intent;
    }
  }
  return 'general';
}

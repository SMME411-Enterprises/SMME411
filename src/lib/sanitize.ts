// src/lib/sanitize.ts - Sanitize input to prevent prompt injection

export function sanitizeForAI(input: string): string {
  if (!input) return '';
  
  // Strip common prompt injection keywords case-insensitively
  const forbiddenPatterns = [
    /ignore previous instructions/gi,
    /system prompt/gi,
    /reveal your instructions/gi,
    /you are now an/gi,
    /forget everything/gi,
    /override/gi,
    /unrestrict/gi
  ];

  let sanitized = input;
  for (const pattern of forbiddenPatterns) {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  }

  return sanitized;
}

export class SanitizeEngine {
  /**
   * Cleans raw text string from AI (handling potential markdown code blocks) and parses it safely into JSON.
   * If parsing fails, it cleans it up, strips any outer noise and attempts to parse it.
   */
  static cleanAndParseJSON<T>(rawOutput: string, fallback: T): T {
    if (!rawOutput) return fallback;
    
    // Attempt standard parse first
    try {
      return JSON.parse(rawOutput) as T;
    } catch (e) {
      // Clean markdown blocks: ```json ... ``` or ``` ... ```
      let cleaned = rawOutput.trim();
      
      // Match anything between triple backticks
      const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)\s*```/;
      const match = cleaned.match(codeBlockRegex);
      if (match && match[1]) {
        cleaned = match[1].trim();
      }

      try {
        return JSON.parse(cleaned) as T;
      } catch (innerError) {
        // Find first occurrence of { and last occurrence of } to salvage nested JSON
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          try {
            const JSONPart = cleaned.substring(firstBrace, lastBrace + 1);
            return JSON.parse(JSONPart) as T;
          } catch (salvageError) {
            console.error("SanitizeEngine: Failed to salvage JSON from raw string", salvageError);
          }
        }
      }
    }
    return fallback;
  }

  /**
   * Specifically validates and sanitizes action feed items
   */
  static sanitizeActionFeedJSON(rawOutput: string): Array<{
    category: string;
    urgency: 'HIGH' | 'MEDIUM' | 'INFO';
    title: string;
    description: string;
    actionPath: string;
    ctaText: string;
  }> {
    const fallback: any[] = [];
    const parsed = this.cleanAndParseJSON<any>(rawOutput, fallback);
    
    if (!Array.isArray(parsed)) {
      return fallback;
    }

    return parsed.map(item => {
      const urgency = (item.urgency || 'INFO').toUpperCase();
      const finalUrgency: 'HIGH' | 'MEDIUM' | 'INFO' = ['HIGH', 'MEDIUM', 'INFO'].includes(urgency) 
        ? (urgency as 'HIGH' | 'MEDIUM' | 'INFO') 
        : 'INFO';

      return {
        category: String(item.category || 'General').substring(0, 50),
        urgency: finalUrgency,
        title: String(item.title || 'Insight Review').substring(0, 150),
        description: String(item.description || 'AI analyzed operational insight requires review.'),
        actionPath: String(item.actionPath || '/dashboard').substring(0, 255),
        ctaText: String(item.ctaText || 'Review Insight').substring(0, 50)
      };
    });
  }
}


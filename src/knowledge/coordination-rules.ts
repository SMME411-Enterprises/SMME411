// src/knowledge/coordination-rules.ts
export const coordinationRules = {
  rules: {
    // Prevent contradictions
    consistency: [
      "All agents must use the same Trust Score value",
      "All agents must use the same verification status",
      "All agents must use the same business data",
      "All agents must use the same compliance status"
    ],
    // Prioritization
    priority: [
      "Compliance warnings always take highest priority",
      "Trust Score improvement suggestions come second",
      "Funding opportunities come third",
      "Growth opportunities come fourth",
      "Sales suggestions come fifth"
    ],
    // Fallback
    fallback: [
      "If an agent fails, the orchestrator provides a default response",
      "If knowledge is outdated, use cached version",
      "If uncertain, ask for clarification"
    ],
    // Formatting
    formatting: [
      "All responses must be in South African English",
      "All numbers must use R format (e.g., R1,200)",
      "All dates must be in SA format (DD/MM/YYYY)",
      "All phone numbers must be in SA format (+27 XX XXX XXXX)"
    ]
  }
};

export default coordinationRules;

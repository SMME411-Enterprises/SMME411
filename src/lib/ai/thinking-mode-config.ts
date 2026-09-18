export const THINKING_MODE_CONFIG = {
  // Enable thinking mode for these tasks
  enabledTasks: [
    'trust_score_explanation',
    'funding_eligibility',
    'verification_analysis',
    'compliance_checking',
    'certificate_recommendation',
  ],
  // Disable thinking mode for these tasks
  disabledTasks: [
    'quick_chat',
    'status_checks',
    'greeting',
    'simple_queries',
  ],
  // Response format with thinking
  thinkingFormat: '💭 Reasoning: {step-by-step analysis} ✅ Conclusion: {final answer} 📋 Recommendation: {next steps}',
};

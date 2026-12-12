export const THINKING_MODE_DECISION = {
  // ✅ Enable for these (Builds Trust)
  enabled: [
    'trust_score_explanation', // Users need to understand their score
    'funding_eligibility', // Critical decision with serious impact
    'verification_failure_help', // Users need to know why and how to fix
    'certificate_recommendation', // Achievement requires context
    'compliance_deadline_explanation', // Regulatory clarity
  ],
  // ❌ Disable for these (Speed matters)
  disabled: [
    'quick_chat', // Speed first
    'onboarding_greeting', // Keep it simple
    'support_faq', // Fast answers
    'status_checks', // Simple queries
    'dashboard_summary', // Overview only
  ],
  // ⚠️ Hybrid for these (Show summary, hide reasoning)
  hybrid: [
    'coach_recommendation', // Show "Here's why", not full reasoning
    'marketplace_suggestion', // Show brief reasoning
    'referral_recommendation', // Show 1-line explanation
  ],
};

export const AI_SCALING = {
  // Launch day settings
  launch: {
    maxConcurrent: 100,
    rateLimit: 50,
    timeout: 15, // seconds
    cache: true,
    fallback: true,
  },
  // Cache settings
  cache: {
    enabled: true,
    ttl: 3600, // 1 hour
    maxSize: 1000,
  },
  // Fallback responses
  fallback: {
    trust_score: "Your Trust Score is calculated from verification components. Complete more verifications to improve it.",
    funding: "We're experiencing high demand. I'll help you check funding eligibility shortly.",
    verification: "Let me help you with verification. Please upload your documents clearly.",
  },
};

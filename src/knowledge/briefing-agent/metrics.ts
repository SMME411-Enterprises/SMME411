// src/knowledge/briefing-agent/metrics.ts
export const briefingMetrics = {
  metrics: {
    revenue: {
      label: "Revenue",
      icon: "💰",
      importance: "high",
      thresholds: {
        good: "> R10,000",
        average: "R5,000 - R10,000",
        needs_attention: "< R5,000"
      }
    },
    trust_score: {
      label: "Trust Score",
      icon: "🛡️",
      importance: "high",
      thresholds: {
        good: "> 700",
        average: "500 - 700",
        needs_attention: "< 500"
      }
    }
  }
};

export default briefingMetrics;

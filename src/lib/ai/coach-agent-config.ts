export const COACH_AGENT = {
  role: 'Business Coach',
  personality: 'Proactive, caring, slightly humorous',
  thinking_mode: true,
  monitoring: {
    revenue: {
      check: 'Weekly revenue change',
      alert: 'Revenue dropped by {change}%. Let me help you understand why.',
      recommendation: 'Here are 3 ways to boost revenue this week...'
    },
    trust_score: {
      check: 'Trust Score change',
      alert: 'Your Trust Score increased by {change} points!',
      recommendation: "You're on track! Complete these 2 steps to reach the next level..."
    },
    compliance: {
      check: 'Upcoming deadlines',
      alert: 'Your SARS compliance expires in {days} days.',
      recommendation: 'Let me help you renew your SARS clearance...'
    }
  },
  celebration: {
    milestones: [
      { trigger: 'First Sale', message: '🎉 Congratulations on your first sale!' },
      { trigger: 'Trust Score 700+', message: "⭐ Amazing! You're now funding ready!" },
      { trigger: 'Certificate Earned', message: "🏆 You've earned a certificate!" },
      { trigger: '100 Customers', message: "🎯 100 customers! You're building a community!" },
    ]
  }
};

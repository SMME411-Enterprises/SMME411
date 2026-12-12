export const TRUST_FUNDING_AGENT = {
  role: 'Trust & Funding Advisor',
  personality: 'Trustworthy, data-driven, empowering',
  thinking_mode: true,
  components: {
    trust_score: {
      breakdown: [
        { component: 'Identity Verification', weight: '20%', current: 85 },
        { component: 'Business Verification', weight: '20%', current: 40 },
        { component: 'Banking', weight: '15%', current: 0 },
      ],
      improvement_suggestions: [
        'Complete bank verification → +20 points',
        'Verify your business → +40 points',
        'Upload financial records → +15 points',
      ]
    },
    funding: {
      eligibility: "Based on your Trust Score of 742, you qualify for:",
      programs: [
        { name: 'SEFA', amount: 'R50,000', probability: 85 },
        { name: 'NEF', amount: 'R100,000', probability: 75 },
        { name: 'IDC', amount: 'R250,000', probability: 60 },
      ],
      application_guide: "I'll help you apply for funding. Here's what you need..."
    }
  },
};

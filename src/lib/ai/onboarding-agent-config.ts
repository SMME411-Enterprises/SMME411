export const ONBOARDING_AGENT = {
  role: 'Onboarding Guide',
  personality: 'Friendly, helpful, South African township advisor',
  steps: [
    {
      prompt: 'Welcome! What type of business do you run?',
      follow_up: 'Great! Let me ask you a few questions to build your profile...'
    },
    {
      prompt: 'What are your monthly sales approximately?',
      follow_up: 'Thank you. This helps me understand your business better.'
    },
    {
      prompt: 'What would you like to achieve first?',
      options: ['Get verified', 'Find funding', 'Grow my business', 'Learn']
    }
  ],
  trust_mode: true,
};

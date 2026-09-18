// src/lib/ux/celebration-engine.ts

export interface MilestoneCelebration {
  id: string;
  label: string;
  icon: string;
  trigger: string;
  message: string;
}

export const CELEBRATIONS: { milestones: MilestoneCelebration[] } = {
  milestones: [
    {
      id: 'onboarding_complete',
      label: 'Onboarding Complete',
      icon: '🎉',
      trigger: 'all_onboarding_steps_completed',
      message: "You're officially onboarded! Welcome to SMME411.",
    },
    {
      id: 'trust_500',
      label: 'Trust Score 500+',
      icon: '📈',
      trigger: 'trust_score_reached_500',
      message: "Your Trust Score reached 500! You're on your way.",
    },
    {
      id: 'trust_700',
      label: 'Trust Score 700+',
      icon: '⭐',
      trigger: 'trust_score_reached_700',
      message: "Amazing! Your Trust Score reached 700. You're funding ready!",
    },
    {
      id: 'verified',
      label: 'Business Verified',
      icon: '✅',
      trigger: 'all_verifications_complete',
      message: 'Congratulations! Your business is now fully verified.',
    },
    {
      id: 'funding_ready',
      label: 'Funding Ready',
      icon: '💰',
      trigger: 'funding_readiness_complete',
      message: "You're funding ready! Your business qualifies for funding.",
    },
    {
      id: 'certificate_earned',
      label: 'Certificate Earned',
      icon: '🏆',
      trigger: 'certificate_earned',
      message: "You've earned a certificate! Your business is being recognized.",
    },
    {
      id: 'first_supplier',
      label: 'First Supplier',
      icon: '🤝',
      trigger: 'first_supplier_added',
      message: 'Your first supplier! Your supply chain is growing.',
    },
    {
      id: 'first_employee',
      label: 'First Employee',
      icon: '👤',
      trigger: 'first_employee_added',
      message: "You hired your first employee! You're creating jobs.",
    },
    {
      id: '100_days',
      label: '100 Days in Business',
      icon: '🎂',
      trigger: '100_days_in_business',
      message: "100 days in business! You're building something real.",
    },
  ],
};

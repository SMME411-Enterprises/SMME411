export const VERIFICATION_POINTS = {
  identity: { points: 20, label: 'Identity Verified', icon: '🪪' },
  business: { points: 40, label: 'Business Verified', icon: '🏢' },
  bank: { points: 20, label: 'Bank Verified', icon: '🏦' },
  tax: { points: 15, label: 'Tax Verified', icon: '📋' },
  phone: { points: 10, label: 'Phone Verified', icon: '📱' },
  email: { points: 10, label: 'Email Verified', icon: '✉️' },
  address: { points: 10, label: 'Address Verified', icon: '📍' },
  trading: { points: 15, label: 'Trading Verified', icon: '📊' },
  dna: { points: 20, label: 'Business DNA Verified', icon: '🧬' },
  funding: { points: 25, label: 'Funding Ready', icon: '💰' },
};

export function calculateVerificationScore(verifications: Record<string, boolean>): number {
  let total = 0;
  for (const [key, verified] of Object.entries(verifications)) {
    if (verified && VERIFICATION_POINTS[key as keyof typeof VERIFICATION_POINTS]) {
      total += VERIFICATION_POINTS[key as keyof typeof VERIFICATION_POINTS].points;
    }
  }
  return total;
}

export function getNextVerificationSteps(verifications: Record<string, boolean>): string[] {
  const steps = [];
  for (const [key, verified] of Object.entries(verifications)) {
    if (!verified && VERIFICATION_POINTS[key as keyof typeof VERIFICATION_POINTS]) {
      steps.push(VERIFICATION_POINTS[key as keyof typeof VERIFICATION_POINTS].label);
    }
  }
  return steps.slice(0, 3);
}

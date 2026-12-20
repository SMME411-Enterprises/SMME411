// src/components/verification/verify-page/types.ts
//
// Shared with VerifyPage.tsx's own declarations -- moved here so the
// pieces extracted from it (one of 9 components flagged in the
// duplication/size audit as too large to navigate safely) can import
// the same shapes without re-declaring them.
export interface VerificationMilestone {
  stage: string;
  label: string;
  date: string | null;
  score: number | null;
  description: string;
  status: string;
}

export interface VerifiedResult {
  valid: boolean;
  businessName: string;
  registrationNumber?: string;
  level: string;
  trustScore: number;
  category?: string;
  securityHash?: string;
  issueDate: string;
  expiryDate: string;
  verificationId: string;
  certificateNumber?: string;
  location: string;
  verificationHash?: string;
  milestones?: VerificationMilestone[];
  auditTrail?: any[];
}

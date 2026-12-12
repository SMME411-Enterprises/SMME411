// src/lib/investor/InvestorCommitments.ts
//
// Thin client over backend/routes/investor-commitments.js -- the real
// capital-commitment rail for the investor vertical. Submitting an
// expression of interest is public (no real investor identity/auth system
// exists yet); it never moves money on its own -- only an admin confirming
// a real bank reference does that (see backend/routes/investor-commitments.js).

import { api } from '../api/APIClient';

export interface InvestorCommitment {
  id: string;
  businessId: string | null;
  investorName: string;
  investorEmail: string;
  investorCompany: string;
  amount: number;
  instrument: 'equity' | 'debt' | 'revenue_share';
  note?: string;
  status: 'pending' | 'confirmed' | 'declined' | 'cancelled';
  bankConfirmationReference?: string;
  declineReason?: string;
  confirmedAt?: string;
  createdAt: string;
}

export interface InvestorEvidence {
  total_businesses: number;
  new_businesses_30d: number;
  total_funding_unlocked: number;
  businesses_funded: number;
  jobs_created: number;
  compliance_achieved: number;
  snapshot_date: string;
  // jobs_created is a real count, but nothing in this app yet records an
  // individual job-creation event, so it is currently always 0 regardless
  // of real activity -- this distinguishes "no jobs created" from "not
  // tracked yet" (see src/lib/warehouse/ImpactWarehouse.ts).
  jobsCreatedTrackingExists: boolean;
}

export async function submitInvestorCommitment(input: {
  investorName: string;
  investorEmail: string;
  investorCompany: string;
  amount: number;
  instrument?: 'equity' | 'debt' | 'revenue_share';
  businessId?: string;
  note?: string;
}): Promise<InvestorCommitment> {
  const res = await api.post<{ success: boolean; commitment: InvestorCommitment; error?: string }>('/investor-commitments', input);
  if (!res.success) throw new Error(res.error || 'Could not submit your expression of interest');
  return res.commitment;
}

export async function listInvestorCommitments(): Promise<InvestorCommitment[]> {
  const res = await api.get<{ success: boolean; commitments: InvestorCommitment[] }>('/investor-commitments');
  return res.commitments || [];
}

export async function confirmInvestorCommitment(id: string, bankReference: string): Promise<{ success: boolean; amount?: number; error?: string }> {
  try {
    return await api.post(`/investor-commitments/${id}/confirm`, { bankReference });
  } catch (err: any) {
    return { success: false, error: err?.message || 'Could not confirm this commitment' };
  }
}

export async function declineInvestorCommitment(id: string, reason: string): Promise<InvestorCommitment> {
  const res = await api.post<{ success: boolean; commitment: InvestorCommitment; error?: string }>(`/investor-commitments/${id}/decline`, { reason });
  if (!res.success) throw new Error(res.error || 'Could not decline this commitment');
  return res.commitment;
}

export async function getInvestorEvidence(): Promise<InvestorEvidence> {
  const res = await api.get<{ success: boolean } & InvestorEvidence>('/impact/investor-evidence');
  return res;
}

// src/lib/partners/AgencyDistribution.ts
//
// Thin client over backend/routes/partners.js -- the real
// agency_partners/partner_referrals/agency_commission_payouts tables
// (supabase/migrations/409_agency_partners_and_referrals.sql) do the
// actual persistence and row mapping server-side. This class previously
// talked to Supabase directly with camelCase fields Postgres never had,
// self-seeded hardcoded demo data into whatever table it found, and
// created a brand-new `businesses` row straight from an unverified
// partner submission (impossible anyway -- businesses.user_id is NOT
// NULL). None of that survives here: a referral is only ever unverified
// metadata until an admin links it to a real, already-registered
// business via the backend's /verify route.

import { api } from '../api/APIClient';
import { supabase } from '../db/supabase';

export interface AgencyPartner {
  id: string;
  name: string;
  // 'fintech'/'ngo' added alongside the original 5 government-agency codes
  // (507_partner_api_fintech_ngo_types.sql) -- the Partner API
  // (backend/routes/partners.js's business-lookup/referral-by-key routes)
  // is explicitly for external fintechs and NGOs.
  type: 'sefa' | 'nyda' | 'seda' | 'dti' | 'municipality' | 'fintech' | 'ngo';
  region: string;
  contactPerson: string;
  email: string;
  phone: string;
  apiKey?: string;
  webhookUrl?: string;
  // The real SMME411 user account (profiles.role = 'agency') linked to this
  // partner, if any -- lets that user see their own /agency dashboard via
  // GET /partners/me (435_agency_partner_accounts.sql). Still null/undefined
  // until an admin links it via PartnerPortal.tsx.
  userId?: string | null;

  commission: number; // per verified referral
  monthlyMinimum: number;

  canOnboard: boolean;
  canViewReports: boolean;
  canRefer: boolean;

  status: 'active' | 'inactive' | 'pending';
  bankAccountNumber?: string;
  bankName?: string;
  bankBranchCode?: string;
  joinedAt: Date;
  lastActive: Date;
}

export interface PartnerReferral {
  id: string;
  partnerId: string;
  businessId: string | null;
  businessName: string;
  submittedOwnerName?: string;
  submittedLocation?: string;
  submittedEmployees?: number;
  submittedRevenue?: number;
  status: 'pending' | 'onboarded' | 'funded' | 'rejected';
  referredAt: Date;
  commission: number;
  rejectionReason?: string;
  commissionPayoutId?: string | null;
}

export interface CommissionSummary {
  referralsCount: number;
  verifiedCount: number;
  lifetimeCommission: number;
  unpaidCommission: number;
}

function fromPartnerJson(p: any): AgencyPartner {
  return {
    ...p,
    joinedAt: new Date(p.joinedAt),
    lastActive: new Date(p.lastActive)
  };
}

function fromReferralJson(r: any): PartnerReferral {
  return {
    id: r.id,
    partnerId: r.partnerId,
    businessId: r.businessId ?? null,
    businessName: r.businessName || r.submittedBusinessName || 'Referred Business',
    submittedOwnerName: r.submittedOwnerName,
    submittedLocation: r.submittedLocation,
    submittedEmployees: r.submittedEmployees,
    submittedRevenue: r.submittedRevenue,
    status: r.status,
    referredAt: new Date(r.referredAt),
    commission: Number(r.commission) || 0,
    rejectionReason: r.rejectionReason,
    commissionPayoutId: r.commissionPayoutId ?? null
  };
}

export class AgencyDistributionNetwork {

  async getPartners(): Promise<AgencyPartner[]> {
    try {
      const res = await api.get<{ success: boolean; partners: any[] }>('/partners');
      return (res.partners || []).map(fromPartnerJson);
    } catch (e) {
      console.error('Error loading agency partners:', e);
      return [];
    }
  }

  async getPartner(partnerId: string): Promise<AgencyPartner> {
    const res = await api.get<{ success: boolean; partner: any }>(`/partners/${partnerId}`);
    return fromPartnerJson(res.partner);
  }

  async onboardPartner(partner: Pick<AgencyPartner, 'name' | 'type' | 'region' | 'contactPerson' | 'email' | 'phone' | 'commission' | 'monthlyMinimum'> & Partial<Pick<AgencyPartner, 'userId'>>): Promise<AgencyPartner> {
    const res = await api.post<{ success: boolean; partner: any }>('/partners', partner);
    return fromPartnerJson(res.partner);
  }

  async updatePartner(partnerId: string, updates: Partial<Pick<AgencyPartner, 'webhookUrl' | 'bankAccountNumber' | 'bankName' | 'bankBranchCode' | 'status' | 'userId'>>): Promise<AgencyPartner> {
    const res = await api.request<{ success: boolean; partner: any }>(`/partners/${partnerId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    return fromPartnerJson(res.partner);
  }

  async regenerateApiKey(partnerId: string): Promise<string> {
    const res = await api.post<{ success: boolean; apiKey: string }>(`/partners/${partnerId}/regenerate-key`, {});
    return res.apiKey;
  }

  async testWebhook(partnerId: string): Promise<{ success: boolean; httpStatus?: number; ok?: boolean; latencyMs?: number; error?: string }> {
    return api.post(`/partners/${partnerId}/webhook-test`, {});
  }

  async processReferral(partnerId: string, businessData: { name: string; ownerName?: string; location?: string; employees?: number; revenue?: number }): Promise<PartnerReferral> {
    const res = await api.post<{ success: boolean; referral: any }>(`/partners/${partnerId}/referrals`, businessData);
    return fromReferralJson(res.referral);
  }

  async verifyReferral(referralId: string, businessId: string): Promise<PartnerReferral> {
    const res = await api.post<{ success: boolean; referral: any }>(`/partners/referrals/${referralId}/verify`, { businessId });
    return fromReferralJson(res.referral);
  }

  async rejectReferral(referralId: string, reason: string): Promise<PartnerReferral> {
    const res = await api.post<{ success: boolean; referral: any }>(`/partners/referrals/${referralId}/reject`, { reason });
    return fromReferralJson(res.referral);
  }

  async getCompletedReferrals(partnerId: string): Promise<PartnerReferral[]> {
    try {
      const res = await api.get<{ success: boolean; referrals: any[] }>(`/partners/${partnerId}/referrals`);
      return (res.referrals || []).map(fromReferralJson);
    } catch (e) {
      console.error('Error loading partner referrals:', e);
      return [];
    }
  }

  async calculateCommission(partnerId: string): Promise<number> {
    try {
      const res = await api.get<{ success: boolean } & CommissionSummary>(`/partners/${partnerId}/commission`);
      return res.lifetimeCommission;
    } catch (e) {
      return 0;
    }
  }

  async getCommissionSummary(partnerId: string): Promise<CommissionSummary> {
    const res = await api.get<{ success: boolean } & CommissionSummary>(`/partners/${partnerId}/commission`);
    return res;
  }

  // Generates a real bank-batch CSV for all unpaid, verified commission
  // owed to this partner and returns it for download, plus the payout id
  // to confirm once the payment is actually executed via online banking.
  async requestCommissionPayoutBatch(partnerId: string): Promise<{ blob: Blob; payoutId: string; filename: string }> {
    const accessToken = typeof supabase?.auth?.getSession === 'function'
      ? (await supabase.auth.getSession()).data?.session?.access_token || ''
      : '';

    const response = await fetch(`/api/partners/${partnerId}/commission/generate-batch`, {
      method: 'POST',
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {}
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
      throw new Error(errBody.error || `Could not generate commission payout batch (HTTP ${response.status})`);
    }

    const payoutId = response.headers.get('X-Payout-Id') || '';
    const disposition = response.headers.get('Content-Disposition') || '';
    const filenameMatch = disposition.match(/filename="([^"]+)"/);
    const filename = filenameMatch ? filenameMatch[1] : `commission-payout-${partnerId}.csv`;
    const blob = await response.blob();

    return { blob, payoutId, filename };
  }

  async confirmCommissionPayout(payoutId: string, bankReference: string): Promise<{ success: boolean; amount?: number; error?: string }> {
    try {
      return await api.post(`/partners/commission-payouts/${payoutId}/confirm`, { bankReference });
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not confirm commission payout' };
    }
  }

  // ---- Self-service (signed-in agency user, backend/routes/partners.js' /me routes) ----

  async getMyPartner(): Promise<AgencyPartner> {
    const res = await api.get<{ success: boolean; partner: any }>('/partners/me');
    return fromPartnerJson(res.partner);
  }

  async getMyReferrals(): Promise<PartnerReferral[]> {
    const res = await api.get<{ success: boolean; referrals: any[] }>('/partners/me/referrals');
    return (res.referrals || []).map(fromReferralJson);
  }

  async getMyCommissionSummary(): Promise<CommissionSummary> {
    const res = await api.get<{ success: boolean } & CommissionSummary>('/partners/me/commission');
    return res;
  }

  // Self-service key rotation -- AgencyPortal.tsx previously had no way
  // for a signed-in partner to rotate their own key; only an admin could
  // via regenerateApiKey(partnerId) above.
  async regenerateMyApiKey(): Promise<string> {
    const res = await api.post<{ success: boolean; apiKey: string }>('/partners/me/regenerate-key', {});
    return res.apiKey;
  }

  // ---- Public partner applications (unauthenticated submit; admin review) ----

  async submitApplication(application: {
    businessName: string;
    contactName: string;
    contactEmail: string;
    contactPhone?: string;
    partnerType?: 'sefa' | 'nyda' | 'seda' | 'dti' | 'municipality' | 'fintech' | 'ngo';
    message?: string;
  }): Promise<{ success: boolean; applicationId?: string; error?: string }> {
    try {
      return await api.post('/partners/applications', application);
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not submit application' };
    }
  }

  async getApplications(status?: 'pending' | 'approved' | 'rejected'): Promise<any[]> {
    const res = await api.get<{ success: boolean; applications: any[] }>(
      `/partners/applications${status ? `?status=${status}` : ''}`
    );
    return res.applications || [];
  }

  async approveApplication(applicationId: string, overrides?: Partial<Pick<AgencyPartner, 'name' | 'type' | 'region' | 'contactPerson' | 'email' | 'phone' | 'commission' | 'monthlyMinimum'>>): Promise<AgencyPartner> {
    const res = await api.post<{ success: boolean; partner: any }>(`/partners/applications/${applicationId}/approve`, overrides || {});
    return fromPartnerJson(res.partner);
  }

  async rejectApplication(applicationId: string, reason?: string): Promise<{ success: boolean }> {
    return api.post(`/partners/applications/${applicationId}/reject`, { reason });
  }

  // ---- Public referral-link landing page (unauthenticated) ----

  async getPublicPartnerInfo(partnerId: string): Promise<{ id: string; name: string; type: string; status: string }> {
    const res = await api.get<{ success: boolean; partner: any }>(`/partners/${partnerId}/public`);
    return res.partner;
  }

  // Credits the caller's own (real, already-created) business to this
  // partner's referral pipeline -- see POST /:partnerId/attribute's guards
  // (partner must be active, business must be <24h old, idempotent).
  async attributeReferral(partnerId: string): Promise<{ success: boolean; alreadyAttributed?: boolean; referral?: PartnerReferral; error?: string }> {
    try {
      const res = await api.post<{ success: boolean; alreadyAttributed?: boolean; referral?: any }>(`/partners/${partnerId}/attribute`, {});
      return { success: res.success, alreadyAttributed: res.alreadyAttributed, referral: res.referral ? fromReferralJson(res.referral) : undefined };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not record referral attribution' };
    }
  }
}

export const agencyDistributionNetwork = new AgencyDistributionNetwork();

// src/lib/warehouse/ImpactWarehouse.ts
import { createServerSupabaseClient } from '../supabase/serverClient';

const supabase = createServerSupabaseClient();

export interface InvestorEvidence {
  total_businesses: number;
  new_businesses_30d: number;
  total_funding_unlocked: number;
  businesses_funded: number;
  jobs_created: number;
  compliance_achieved: number;
  snapshot_date: string;
  // jobs_created is a real COUNT, not fabricated -- but nothing in this
  // app yet records an individual job-creation event anywhere, so it is
  // currently always 0 regardless of how many real jobs businesses on
  // the platform have actually created. This flag lets a caller
  // distinguish "no jobs created" from "not tracked yet" (same honest-
  // disclosure pattern as founderMetrics' dailyActiveUsersTrackingExists).
  jobsCreatedTrackingExists: boolean;
}

export class ImpactWarehouse {
  private async getBusinessType(businessId: string): Promise<string> {
    try {
      const { data } = await supabase.from('businesses').select('*').eq('id', businessId).single();
      if (data) {
        return data.registered ? 'registered' : 'informal';
      }
    } catch (e) {
      console.error('Error fetching business type in warehouse:', e);
    }
    return 'informal';
  }

  private async getBusinessTier(businessId: string): Promise<string> {
    try {
      const { data } = await supabase.from('businesses').select('*').eq('id', businessId).single();
      if (data) {
        return data.stage || 'informal';
      }
    } catch (e) {
      console.error('Error fetching business tier in warehouse:', e);
    }
    return 'informal';
  }

  private async updateBusinessFormalized(businessId: string): Promise<void> {
    try {
      await supabase.from('businesses').update({
        registered: true,
        stage: 'banked',
      }).eq('id', businessId);
    } catch (e) {
      console.error('Error updating business formalization:', e);
    }
  }

  async recordBusinessRegistration(businessId: string, source: string): Promise<void> {
    const registrationType = await this.getBusinessType(businessId);
    const tierAtRegistration = await this.getBusinessTier(businessId);
    
    await supabase.from('fact_business_registrations').insert({
      business_id: businessId,
      registration_date: new Date().toISOString().split('T')[0],
      registration_type: registrationType,
      tier_at_registration: tierAtRegistration,
      source
    });
  }

  async recordFunding(businessId: string, funderId: string | null, amount: number, status: string, investorCommitmentId?: string): Promise<void> {
    await supabase.from('fact_business_funding').insert({
      business_id: businessId,
      funder_id: funderId,
      investor_commitment_id: investorCommitmentId || null,
      application_date: new Date().toISOString().split('T')[0],
      approval_date: status === 'approved' ? new Date().toISOString().split('T')[0] : null,
      amount,
      status
    });

    if (status === 'approved') {
      await this.updateBusinessFormalized(businessId);
    }
  }

  async recordJobCreated(businessId: string, jobTitle: string, employmentType: string = 'full-time'): Promise<void> {
    await supabase.from('fact_jobs_created').insert({
      business_id: businessId,
      job_title: jobTitle,
      employment_type: employmentType,
      start_date: new Date().toISOString().split('T')[0]
    });
  }

  async recordComplianceCompleted(businessId: string, complianceType: string): Promise<void> {
    await supabase.from('fact_compliance_completed').insert({
      business_id: businessId,
      compliance_type: complianceType,
      completion_date: new Date().toISOString().split('T')[0]
    });
  }

  async getInvestorEvidence(): Promise<InvestorEvidence> {
    const { data } = await supabase
      .from('investor_impact_summary')
      .select('*')
      .single();

    return {
      total_businesses: data?.total_businesses ?? 0,
      new_businesses_30d: data?.new_businesses_30d ?? 0,
      total_funding_unlocked: data?.total_funding_unlocked ?? 0,
      businesses_funded: data?.businesses_funded ?? 0,
      jobs_created: data?.jobs_created ?? 0,
      compliance_achieved: data?.compliance_achieved ?? 0,
      snapshot_date: data?.snapshot_date || new Date().toISOString(),
      jobsCreatedTrackingExists: false
    };
  }
}

export const impactWarehouse = new ImpactWarehouse();

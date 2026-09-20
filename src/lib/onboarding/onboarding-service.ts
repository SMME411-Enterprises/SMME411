// src/lib/onboarding/onboarding-service.ts
import { supabase } from '../db/supabase';
import { businessPassportService } from '../passport/BusinessPassport';
import { api } from '../api/APIClient';
import type { TrustScoreResult } from '../trust/TrustScoreEngine';
import { certificateEngine } from '../certificates/CertificateEngine';
import { CertificationLevel } from '../certificates/CertificationLevels';
import { getDirectoryService } from '../directory/directory-service';
import { EventTracker } from '../intelligence/event-tracker';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  order: number;
}

export class OnboardingService {
  async getOnboardingSteps(businessId: string): Promise<OnboardingStep[]> {
    const steps: OnboardingStep[] = [
      {
        id: 'register',
        title: 'Business Registration',
        description: 'Register your business with CIPC',
        status: 'pending',
        order: 1,
      },
      {
        id: 'verify',
        title: 'Identity & Compliance Verification',
        description: 'Verify your RSA ID, SARS tax status, and ownership',
        status: 'pending',
        order: 2,
      },
      {
        id: 'banking',
        title: 'Banking & Financial Rails',
        description: 'Connect commercial bank account & statement feeds',
        status: 'pending',
        order: 3,
      },
      {
        id: 'profile',
        title: 'Business DNA & Profile',
        description: 'Compute operational DNA and public directory listing',
        status: 'pending',
        order: 4,
      },
      {
        id: 'certificate',
        title: 'Digital Certification',
        description: 'Earn tamper-proof QR verified operating credential',
        status: 'pending',
        order: 5,
      },
      {
        id: 'funding',
        title: 'Funding Readiness & Funder Matches',
        description: 'Pre-qualify for SEFA, NEF, and Kazang working capital',
        status: 'pending',
        order: 6,
      },
    ];
    
    // Get progress from database
    try {
      const { data } = await supabase
        .from('onboarding_progress')
        .select('*')
        .eq('business_id', businessId);
      
      if (data && data.length > 0) {
        const progress = data.reduce((acc: any, curr: any) => {
          acc[curr.step_id] = curr.status;
          return acc;
        }, {});
        
        return steps.map(step => ({
          ...step,
          status: progress[step.id] || (step.order === 1 ? 'in_progress' : 'pending'),
        }));
      }
    } catch (e) {
      console.warn('[OnboardingService] Error fetching progress, defaulting', e);
    }
    
    return steps;
  }
  
  async updateStep(businessId: string, stepId: string, status: OnboardingStep['status']): Promise<void> {
    try {
      await supabase
        .from('onboarding_progress')
        .upsert({
          business_id: businessId,
          step_id: stepId,
          status,
          completed_at: status === 'completed' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        });
    } catch (e) {
      console.warn('[OnboardingService] Could not persist step update', e);
    }
    
    // Check if all steps are completed
    if (status === 'completed') {
      const steps = await this.getOnboardingSteps(businessId);
      const allCompleted = steps.every(s => s.status === 'completed');
      
      if (allCompleted) {
        // Generate all assets
        await this.generateBusinessAssets(businessId);
      }
    }
  }
  
  async generateBusinessAssets(businessId: string): Promise<void> {
    try {
      // 1. Generate Business Passport Snapshot
      await this.generatePassport(businessId);
      
      // 2. Calculate Trust Score
      await this.calculateTrustScore(businessId);
      
      // 3. Issue Digital Certificate
      await this.generateCertificate(businessId);
      
      // 4. Create Public Directory Listing
      await this.createDirectoryListing(businessId);
      
      // 5. Generate Digital Badge & Event
      await this.generateBadge(businessId);
      
      // 6. Update onboarding status
      await supabase
        .from('businesses')
        .update({
          onboarding_completed: true,
          onboarding_completed_at: new Date().toISOString(),
        })
        .eq('id', businessId);

      await EventTracker.track(businessId, 'onboarding_complete', 'Full Onboarding Pipeline Completed', 'growth', {
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      console.warn('[OnboardingService] Assets generation non-fatal notice:', err);
    }
  }
  
  private async generatePassport(businessId: string): Promise<void> {
    try {
      await businessPassportService.generateSnapshot(businessId);
    } catch (e) {
      // Fallback via RPC if available
      try {
        await supabase.rpc('generate_business_passport', { p_business_id: businessId });
      } catch (rpcErr) {
        // ignore
      }
    }
  }
  
  private async calculateTrustScore(businessId: string): Promise<void> {
    try {
      // TrustScoreEngine constructs a privileged (service-role) Supabase client
      // and can only run server-side, so this goes through the backend's
      // trust-scoring route instead of instantiating it here.
      const { score: scoreResult } = await api.get<{ success: boolean; score: TrustScoreResult }>(
        `/trust/score/${encodeURIComponent(businessId)}`
      );
      await supabase
        .from('businesses')
        .update({ trustScore: scoreResult.overall })
        .eq('id', businessId);
    } catch (e) {
      try {
        await supabase.rpc('calculate_trust_score', { p_business_id: businessId });
      } catch (rpcErr) {
        // ignore
      }
    }
  }
  
  private async generateCertificate(businessId: string): Promise<void> {
    try {
      await certificateEngine.issueCertificate(businessId, CertificationLevel.MEMBER);
    } catch (e) {
      try {
        await supabase.rpc('generate_certificate', { p_business_id: businessId, p_level: 'MEMBER' });
      } catch (rpcErr) {
        // ignore
      }
    }
  }
  
  private async createDirectoryListing(businessId: string): Promise<void> {
    try {
      const dirService = getDirectoryService();
      const existing = await dirService.getListing(businessId);
      if (!existing) {
        await dirService.createListing(businessId, {
          listingTitle: 'Registered SMME Enterprise',
          listingDescription: 'Verified South African township business on SMME411 directory.',
          isPublished: true,
          isVerified: true
        });
      }
    } catch (e) {
      try {
        await supabase.rpc('create_directory_listing', { p_business_id: businessId });
      } catch (rpcErr) {
        // ignore
      }
    }
  }
  
  private async generateBadge(businessId: string): Promise<void> {
    try {
      await supabase.from('digital_badges').upsert({
        business_id: businessId,
        badge_name: 'Verified Township Business',
        issued_at: new Date().toISOString(),
        status: 'active'
      });
    } catch (e) {
      try {
        await supabase.rpc('generate_business_badge', { p_business_id: businessId });
      } catch (rpcErr) {
        // ignore
      }
    }
  }
}

let onboardingInstance: OnboardingService | null = null;

export function getOnboardingService(): OnboardingService {
  if (!onboardingInstance) {
    onboardingInstance = new OnboardingService();
  }
  return onboardingInstance;
}


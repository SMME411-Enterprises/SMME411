// src/lib/onboarding/onboarding-service.ts
import { supabase } from '../db/supabase';
import { businessPassportService } from '../passport/BusinessPassport';
import { TrustStackService } from '../trust/trust-stack-service';
import { CertificateEngine } from '../certificates/CertificateEngine';
import { CertificationLevel } from '../certificates/CertificationLevels';
import { createServerSupabaseClient } from '../supabase/serverClient';
import { getDirectoryService } from '../directory/directory-service';
import { getBusinessIntelligenceEngine } from '../intelligence/business-intelligence-engine';

// This service is only ever invoked server-side (backend/routes/onboarding.js's
// /generate-assets endpoint), so it talks to TrustStackService and
// BusinessIntelligenceEngine directly rather than through their HTTP routes --
// both construct a privileged (service-role) Supabase client anyway, and a
// relative fetch('/api/...') has no base URL to resolve against from Node.
const trustStackService = new TrustStackService();
const certificateEngine = new CertificateEngine(createServerSupabaseClient());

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

      await getBusinessIntelligenceEngine().trackEvent({
        businessId,
        eventType: 'onboarding_complete',
        eventName: 'Full Onboarding Pipeline Completed',
        eventCategory: 'growth',
        eventData: { timestamp: new Date().toISOString() },
        source: 'system'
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
  
  // Used to write `.update({ trustScore: ... })` -- camelCase, not a real
  // column (the real column is `trust_score`, snake_case -- see
  // 402_fix_business_ownership.sql and every other real trust-score write
  // in this codebase). Wrapped in a try/catch that silently swallowed the
  // error, so the score this real TrustScoreEngine computation returned
  // was NEVER actually persisted after onboarding -- every freshly
  // onboarded business kept whatever trust_score it already had (usually
  // 0), regardless of what got computed here. The RPC fallback
  // ('calculate_trust_score') was also never defined in any migration, so
  // that "fallback" always silently failed too.
  private async calculateTrustScore(businessId: string): Promise<void> {
    try {
      const scoreResult = await trustStackService.getTrustScore(businessId);
      const { error } = await supabase
        .from('businesses')
        .update({ trust_score: scoreResult.overall })
        .eq('id', businessId);
      if (error) {
        console.warn('[OnboardingService] Could not persist trust score:', error.message);
      }
    } catch (e) {
      console.warn('[OnboardingService] Trust score calculation failed:', (e as Error).message);
    }
  }
  
  private async generateCertificate(businessId: string): Promise<void> {
    try {
      await certificateEngine.issueCertificate(businessId, CertificationLevel.MEMBER);
    } catch (e) {
      // MEMBER-level requirements weren't met yet -- no certificate issued.
      // (Previously fell back to supabase.rpc('generate_certificate', ...),
      // a Postgres function that has never existed in any migration, so
      // that fallback always failed too; removed rather than kept as dead
      // code that looked like a real second path.)
      console.warn(`[Onboarding] Could not auto-issue MEMBER certificate for ${businessId}:`, (e as Error).message);
    }
  }
  
  private async createDirectoryListing(businessId: string): Promise<void> {
    try {
      const dirService = getDirectoryService();
      const existing = await dirService.getListing(businessId);
      if (!existing) {
        // Completing onboarding (basic info collection) is not the same as
        // being independently verified -- this used to mark every single
        // listing isVerified: true unconditionally, which BusinessDirectory.tsx
        // then renders as a public "✓ Verified" badge for every business on
        // the public directory regardless of real CIPC/SARS status.
        const { data: business } = await supabase
          .from('businesses')
          .select('verification_state')
          .eq('id', businessId)
          .single();
        const isVerified = business?.verification_state === 'fully_verified';
        await dirService.createListing(businessId, {
          listingTitle: 'Registered SMME Enterprise',
          listingDescription: isVerified
            ? 'Verified South African township business on SMME411 directory.'
            : 'South African township business on SMME411 directory (verification pending).',
          isPublished: true,
          isVerified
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


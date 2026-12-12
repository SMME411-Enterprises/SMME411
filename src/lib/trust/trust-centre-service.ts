// src/lib/trust/trust-centre-service.ts
import { createServerSupabaseClient } from '../supabase/serverClient';

export interface TrustLevel {
  level: number;
  name: string;
  description: string;
  icon: string;
  color: string;
  requirements: any;
  benefits: string[];
  badgeImageUrl?: string;
}

export interface TrustProgress {
  currentLevel: number;
  nextLevel: number;
  progressPercentage: number;
  completedSteps: Array<{
    step: string;
    label: string;
    completed: boolean;
  }>;
  pendingSteps: Array<{
    step: string;
    label: string;
    action: string;
  }>;
  verificationTimeline: Array<{
    id: string;
    eventType: string;
    description: string;
    eventDate: string;
    level?: number;
  }>;
}

export interface TrustBenefit {
  id: string;
  name: string;
  code: string;
  description: string;
  minTrustLevel: number;
  icon: string;
  category: 'feature' | 'discount' | 'access' | 'badge' | 'certificate';
  isActive: boolean;
}

export interface VerificationTimelineEvent {
  id: string;
  eventType: string;
  level?: number;
  description: string;
  metadata: any;
  eventDate: string;
}

// In-memory fallbacks if database tables do not exist yet
const STATIC_TRUST_LEVELS: TrustLevel[] = [
  { level: 0, name: 'Registered User', description: 'Initial registration complete', icon: 'User', color: 'gray', requirements: { requirements: ["register"] }, benefits: ['public_profile'] },
  { level: 1, name: 'Identity Verified', description: 'Identity verification complete', icon: 'UserCheck', color: 'blue', requirements: { requirements: ["identity_verified"] }, benefits: ['public_profile', 'trust_badge'] },
  { level: 2, name: 'Business Verified', description: 'Business registration verified', icon: 'Building', color: 'indigo', requirements: { requirements: ["identity_verified", "cipc_verified"] }, benefits: ['public_profile', 'trust_badge', 'business_passport'] },
  { level: 3, name: 'Bank Verified', description: 'Bank account verified', icon: 'CreditCard', color: 'green', requirements: { requirements: ["identity_verified", "cipc_verified", "bank_verified"] }, benefits: ['public_profile', 'trust_badge', 'business_passport'] },
  { level: 4, name: 'SARS Verified', description: 'SARS compliance verified', icon: 'FileCheck', color: 'teal', requirements: { requirements: ["identity_verified", "cipc_verified", "bank_verified", "sars_verified"] }, benefits: ['public_profile', 'trust_badge', 'business_passport'] },
  { level: 5, name: 'Funding Ready', description: 'Ready for funding opportunities', icon: 'TrendingUp', color: 'emerald', requirements: { requirements: ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready"] }, benefits: ['public_profile', 'trust_badge', 'business_passport', 'funding_access'] },
  { level: 6, name: 'SMME411 Certified', description: 'Full certification complete', icon: 'Award', color: 'gold', requirements: { requirements: ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready", "certified"] }, benefits: ['public_profile', 'trust_badge', 'business_passport', 'funding_access', 'premium_badge'] },
  { level: 7, name: 'Trusted Enterprise', description: 'Highest trust level achieved', icon: 'Shield', color: 'purple', requirements: { requirements: ["identity_verified", "cipc_verified", "bank_verified", "sars_verified", "funding_ready", "certified", "trusted"] }, benefits: ['public_profile', 'trust_badge', 'business_passport', 'funding_access', 'premium_badge', 'investor_network'] }
];

const STATIC_TRUST_BENEFITS: TrustBenefit[] = [
  { id: 'b1', name: 'Public Profile', code: 'public_profile', description: 'Create a public business profile in the directory', minTrustLevel: 0, icon: 'Globe', category: 'feature', isActive: true },
  { id: 'b2', name: 'Trust Badge', code: 'trust_badge', description: 'Display a trust badge on your profile', minTrustLevel: 1, icon: 'BadgeCheck', category: 'badge', isActive: true },
  { id: 'b3', name: 'Business Passport', code: 'business_passport', description: 'Get your digital business passport', minTrustLevel: 2, icon: 'Wallet', category: 'certificate', isActive: true },
  { id: 'b4', name: 'Funding Access', code: 'funding_access', description: 'Access funding opportunities', minTrustLevel: 5, icon: 'TrendingUp', category: 'access', isActive: true },
  { id: 'b5', name: 'Premium Badge', code: 'premium_badge', description: 'Premium verified badge', minTrustLevel: 6, icon: 'Shield', category: 'badge', isActive: true },
  { id: 'b6', name: 'Investor Network', code: 'investor_network', description: 'Access to investor network', minTrustLevel: 7, icon: 'Users', category: 'access', isActive: true }
];

export class TrustCentreService {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Get trust levels
  async getTrustLevels(): Promise<TrustLevel[]> {
    try {
      const { data, error } = await this.supabase
        .from('trust_levels_config')
        .select('*')
        .eq('is_active', true)
        .order('level', { ascending: true });

      if (error) throw error;
      return data && data.length > 0 ? data : STATIC_TRUST_LEVELS;
    } catch (e) {
      console.warn('Fallback to static trust levels:', e);
      return STATIC_TRUST_LEVELS;
    }
  }

  // Get business trust progress
  async getTrustProgress(businessId: string): Promise<TrustProgress | null> {
    try {
      // Try calling the RPC function
      await this.supabase.rpc('calculate_trust_progress', {
        p_business_id: businessId
      });
    } catch (err) {
      console.warn('RPC calculate_trust_progress failed or not present, relying on client-side calculation or fallback.');
    }

    try {
      const { data, error } = await this.supabase
        .from('business_trust_progress')
        .select('*')
        .eq('business_id', businessId)
        .single();

      if (error || !data) {
        throw new Error('No DB record found');
      }

      const timeline = await this.getVerificationTimeline(businessId);

      return {
        currentLevel: data.current_level,
        nextLevel: data.next_level,
        progressPercentage: data.progress_percentage,
        completedSteps: data.completed_steps || [],
        pendingSteps: data.pending_steps || [],
        verificationTimeline: timeline
      };
    } catch (err) {
      // Smart local calculation fallback
      const verificationStatus = await this.getVerificationStatus(businessId);
      const scoreSummary = await this.getTrustScoreSummary(businessId);
      
      let currentLevel = 0;
      if (verificationStatus.email.verified || verificationStatus.phone.verified) currentLevel = 1;
      if (verificationStatus.identity.verified) currentLevel = 1;
      if (verificationStatus.business.verified) currentLevel = 2;
      if (verificationStatus.bank.verified) currentLevel = 3;
      if (verificationStatus.sars.verified) currentLevel = 4;
      
      if (currentLevel >= 4 && scoreSummary.overall >= 600) {
        currentLevel = 5;
      }
      
      const certStatus = await this.getCertificationStatus(businessId);
      if (currentLevel >= 5 && certStatus.hasCertificate) {
        currentLevel = 6;
      }

      const nextLevel = Math.min(currentLevel + 1, 7);
      
      const levelProgressMap: Record<number, number> = {
        0: 10, 1: 30, 2: 50, 3: 65, 4: 80, 5: 90, 6: 95, 7: 100
      };
      const progressPercentage = levelProgressMap[currentLevel] || 10;

      const completedSteps = [];
      const pendingSteps = [];

      for (const [key, details] of Object.entries(verificationStatus)) {
        const d = details as any;
        if (d.verified) {
          completedSteps.push({ step: key, label: d.label, completed: true });
        } else {
          pendingSteps.push({ step: key, label: d.label, action: 'Verify Now' });
        }
      }

      const timeline = await this.getVerificationTimeline(businessId);

      return {
        currentLevel,
        nextLevel,
        progressPercentage,
        completedSteps,
        pendingSteps,
        verificationTimeline: timeline
      };
    }
  }

  // Get verification timeline
  async getVerificationTimeline(businessId: string): Promise<VerificationTimelineEvent[]> {
    try {
      const { data, error } = await this.supabase
        .from('verification_timeline')
        .select('*')
        .eq('business_id', businessId)
        .order('event_date', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (err) {
      // No real timeline rows (or the query failed) -- an empty timeline is
      // the honest answer, not two fabricated events that used to appear
      // identically for every business regardless of its real history.
      return [];
    }
  }

  // Add timeline event
  async addTimelineEvent(
    businessId: string,
    eventType: string,
    description: string,
    metadata?: any,
    level?: number
  ): Promise<void> {
    try {
      await this.supabase
        .from('verification_timeline')
        .insert({
          business_id: businessId,
          event_type: eventType,
          level: level,
          description: description,
          metadata: metadata || {},
          event_date: new Date()
        });

      // Recalculate progress
      await this.supabase.rpc('calculate_trust_progress', {
        p_business_id: businessId
      });
    } catch (e) {
      console.warn('Failed to insert timeline event into DB:', e);
    }
  }

  // Get trust benefits
  async getTrustBenefits(level: number): Promise<TrustBenefit[]> {
    try {
      const { data, error } = await this.supabase
        .from('trust_benefits')
        .select('*')
        .eq('is_active', true)
        .lte('min_trust_level', level)
        .order('min_trust_level', { ascending: true });

      if (error) throw error;
      return data && data.length > 0 ? data : STATIC_TRUST_BENEFITS.filter(b => b.minTrustLevel <= level);
    } catch (e) {
      return STATIC_TRUST_BENEFITS.filter(b => b.minTrustLevel <= level);
    }
  }

  // Get all trust benefits (public)
  async getAllTrustBenefits(): Promise<TrustBenefit[]> {
    try {
      const { data, error } = await this.supabase
        .from('trust_benefits')
        .select('*')
        .eq('is_active', true)
        .order('min_trust_level', { ascending: true });

      if (error) throw error;
      return data && data.length > 0 ? data : STATIC_TRUST_BENEFITS;
    } catch (e) {
      return STATIC_TRUST_BENEFITS;
    }
  }

  // Get verification status with details
  async getVerificationStatus(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('business_verifications')
        .select('*')
        .eq('business_id', businessId)
        .single();

      if (error || !data) {
        throw new Error('Verification data not found');
      }

      return {
        identity: {
          verified: data.id_verified || false,
          label: 'Identity Verification',
          icon: 'UserCheck',
          verifiedAt: data.id_verified_at
        },
        business: {
          verified: data.cipc_verified || false,
          label: 'Business Registration',
          icon: 'Building',
          verifiedAt: data.cipc_verified_at
        },
        sars: {
          verified: data.tax_verified || false,
          label: 'SARS Clearance',
          icon: 'FileCheck',
          verifiedAt: data.tax_verified_at
        },
        bank: {
          verified: data.bank_verified || false,
          label: 'Bank Account',
          icon: 'CreditCard',
          verifiedAt: data.bank_verified_at
        },
        address: {
          verified: data.address_verified || false,
          label: 'Business Address',
          icon: 'MapPin',
          verifiedAt: data.address_verified_at
        },
        phone: {
          verified: data.phone_verified || false,
          label: 'Phone Number',
          icon: 'Phone',
          verifiedAt: data.phone_verified_at
        },
        email: {
          verified: data.email_verified || false,
          label: 'Email Address',
          icon: 'Mail',
          verifiedAt: data.email_verified_at
        }
      };
    } catch (err) {
      // No business_verifications row yet (new business, or the lookup
      // genuinely failed) -- report honestly as not-yet-verified rather
      // than a fabricated "mostly verified 3 days ago" fallback that used
      // to show for every business with no real verification record.
      return {
        identity: { verified: false, label: 'Identity Verification', icon: 'UserCheck' },
        business: { verified: false, label: 'Business Registration (CIPC)', icon: 'Building' },
        sars: { verified: false, label: 'SARS Tax Compliance', icon: 'FileCheck' },
        bank: { verified: false, label: 'Secure Bank Account', icon: 'CreditCard' },
        address: { verified: false, label: 'Business Address', icon: 'MapPin' },
        phone: { verified: false, label: 'Phone Number', icon: 'Phone' },
        email: { verified: false, label: 'Email Address', icon: 'Mail' }
      };
    }
  }

  // Get trust score summary
  async getTrustScoreSummary(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('business_trust_scores')
        .select('*')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .single();

      if (error || !data) {
        throw new Error('Score not found');
      }

      return {
        overall: data.overall_score || 0,
        level: data.current_level || 'BRONZE',
        components: data.component_scores || {}
      };
    } catch (error) {
      // No business_trust_scores row yet -- this business has not had any
      // component score computed (TrustScoreEngine.addPoints() hasn't run,
      // or its tables didn't exist until this table was added). Report a
      // genuine zero rather than a fixed fake "785, SILVER" that used to
      // show identically for every unscored business.
      return {
        overall: 0,
        level: 'BRONZE',
        components: {
          identityVerification: 0,
          businessVerification: 0,
          compliance: 0,
          bankingVerification: 0,
          fundingReadiness: 0,
          certification: 0,
          platformActivity: 0
        }
      };
    }
  }

  // Get business passport status
  async getPassportStatus(businessId: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('business_directory')
        .select('is_published, trust_level, is_verified')
        .eq('business_id', businessId)
        .single();

      if (error || !data) {
        throw new Error('Passport status not found');
      }

      return {
        exists: true,
        status: data.is_published ? 'Active' : 'Draft',
        trustLevel: data.trust_level,
        isVerified: data.is_verified
      };
    } catch (error) {
      // No business_directory row yet -- this business has no passport
      // listing at all, not an "Active SILVER verified" one.
      return {
        exists: false,
        status: 'Not Created',
        trustLevel: 'BRONZE',
        isVerified: false
      };
    }
  }

  // Get certification status
  async getCertificationStatus(businessId: string): Promise<any> {
    try {
      // Also require expiry_date to still be in the future -- nothing in
      // this codebase ever flips a certificate's status to 'EXPIRED' once
      // its expiry_date passes (check_expiring_certificates() in
      // 201_certificate_expiry.sql only surfaces renewal-reminder
      // candidates, it doesn't expire anything), so a lapsed certificate
      // could otherwise keep reporting hasCertificate: true -- and keep
      // counting toward getTrustProgress()'s Trust Level 6 "SMME411
      // Certified" -- indefinitely. This mirrors the expiry check
      // CertificateEngine.verifyCertificate() already does correctly.
      const { data, error } = await this.supabase
        .from('certificates')
        .select('*')
        .eq('business_id', businessId)
        .eq('status', 'ACTIVE')
        .gte('expiry_date', new Date().toISOString())
        .order('issued_date', { ascending: false })
        .limit(1)
        .single();

      if (error || !data) {
        throw new Error('Certification not found');
      }

      return {
        hasCertificate: true,
        level: data.level,
        issuedAt: data.issued_date,
        expiresAt: data.expiry_date
      };
    } catch (error) {
      // No active certificate row -- do not claim one exists.
      return {
        hasCertificate: false,
        level: null,
        issuedAt: null,
        expiresAt: null
      };
    }
  }
}

let trustCentreInstance: TrustCentreService | null = null;

export function getTrustCentreService(): TrustCentreService {
  if (!trustCentreInstance) {
    trustCentreInstance = new TrustCentreService();
  }
  return trustCentreInstance;
}

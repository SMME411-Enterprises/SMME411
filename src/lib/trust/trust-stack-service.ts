// src/lib/trust/trust-stack-service.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { TrustScoreEngine, TrustScoreComponents } from './TrustScoreEngine';

export interface VerificationResult {
  success: boolean;
  pointsAwarded: number;
  newScore?: number;
  level?: string;
  message: string;
  // Raw TrustScoreEngine.addPoints() fields, passed through so a caller
  // with real email/notification access (backend/routes/trust/
  // verification.js, backend/routes/admin/verification-review.js) can
  // call maybeSendTrustScoreUpdateEmail(businessId, result) the same way
  // backend/routes/business.js, kazang.js and trust/scoring.js already do
  // for their own addPoints() callers -- this engine/service pair lives
  // under src/lib/, outside tsconfig.json's backend include, so it can't
  // send the email itself (see backend/lib/trust-score-notifications.js).
  overall?: number;
  levelChanged?: boolean;
  previousScore?: number;
}

export class TrustStackService {
  private engine: TrustScoreEngine;
  private supabase: any;

  constructor() {
    this.engine = new TrustScoreEngine();
    this.supabase = createServerSupabaseClient();
  }

  // Verify an element and award points - THIS IS THE CRITICAL FIX
  async verifyElement(
    businessId: string,
    elementType: 'identity' | 'cipc' | 'sars' | 'bank' | 'address' | 'phone' | 'email' | 'cipcLiveBonus',
    verificationData: Record<string, any>
  ): Promise<VerificationResult> {
    // Award points based on element type
    const pointsConfig = {
      identity: { points: 50, component: 'identityVerification', label: 'Identity Verification' },
      cipc: { points: 40, component: 'businessVerification', label: 'CIPC Registration' },
      sars: { points: 35, component: 'compliance', label: 'SARS Clearance' },
      bank: { points: 45, component: 'bankingVerification', label: 'Bank Account' },
      address: { points: 25, component: 'businessVerification', label: 'Address Verification' },
      phone: { points: 20, component: 'identityVerification', label: 'Phone Verification' },
      email: { points: 15, component: 'identityVerification', label: 'Email Verification' },
      cipcLiveBonus: { points: 15, component: 'platformActivity', label: 'CIPC Live Lookup Bonus' }
    };

    const config = pointsConfig[elementType];
    if (!config) {
      return {
        success: false,
        pointsAwarded: 0,
        message: 'Unknown verification element type'
      };
    }

    try {
      // Record the verification
      await this.recordVerification(businessId, elementType, verificationData);

      // AWARD POINTS - THIS IS THE CRITICAL CALL
      const result = await this.engine.addPoints(
        businessId,
        config.component as keyof TrustScoreComponents,
        config.points,
        `${config.label} verified`,
        { elementType, verificationData }
      );

      // Update verification status in business_verifications
      await this.updateVerificationStatus(businessId, elementType);

      return {
        success: true,
        pointsAwarded: config.points,
        newScore: result.overall,
        level: result.level,
        overall: result.overall,
        levelChanged: result.levelChanged,
        previousScore: result.previousScore,
        message: `${config.label} verified successfully! +${config.points} points awarded.`
      };
    } catch (error) {
      console.error('Verification failed:', error);
      return {
        success: false,
        pointsAwarded: 0,
        message: error instanceof Error ? error.message : 'Verification failed'
      };
    }
  }

  // Record verification in database
  private async recordVerification(
    businessId: string,
    elementType: string,
    verificationData: Record<string, any>
  ): Promise<void> {
    try {
      await this.supabase
        .from('verification_records')
        .insert({
          business_id: businessId,
          element_type: elementType,
          verification_data: verificationData,
          status: 'verified',
          verified_at: new Date()
        });
    } catch (e) {}
  }

  // Update verification status in business_verifications
  private async updateVerificationStatus(
    businessId: string,
    elementType: string
  ): Promise<void> {
    const fieldMap = {
      identity: 'id_verified',
      cipc: 'cipc_verified',
      sars: 'tax_verified',
      bank: 'bank_verified',
      address: 'address_verified',
      phone: 'phone_verified',
      email: 'email_verified'
    };

    const field = fieldMap[elementType as keyof typeof fieldMap];
    if (!field) return;

    // Update the verification status
    const updateQuery = {
      business_id: businessId,
      [field]: true,
      [`${field}_at`]: new Date(),
      updated_at: new Date()
    };

    try {
      await this.supabase
        .from('business_verifications')
        .upsert(updateQuery);
    } catch (e) {}

    // This was the ONLY place a real verifyElement() call persisted
    // anything -- to business_verifications, a table 15+ real modules
    // (FundingPipeline.tsx, EffortlessCompliance.tsx, HomePortal.tsx,
    // compliance-agent.ts, sales-agent.ts, success-agent.ts, the public
    // profile badge, ApplicationSnapshot.ts, report generators, ...) never
    // read. They all read businesses.cipc_active/sars_active/id_verified/
    // bank_account_opened instead, which previously only POST
    // /verify/manual and the admin manual-review route ever set directly.
    // A business that passed the real biometric check at
    // /verify/smile-identity (or the live CIPC/SARS/bank/identity routes)
    // could end up showing "unverified" everywhere that actually reads
    // the business's status, while one that only passed the
    // acknowledged-format-only /verify/manual check showed as verified.
    // One chokepoint now updates the one field everything else reads.
    const businessColumnMap: Record<string, string> = {
      cipc: 'cipc_active',
      sars: 'sars_active',
      identity: 'id_verified',
      bank: 'bank_account_opened'
    };
    const businessColumn = businessColumnMap[elementType];
    if (businessColumn) {
      try {
        await this.supabase
          .from('businesses')
          .update({ [businessColumn]: true, updated_at: new Date() })
          .eq('id', businessId);
      } catch (e) {}
    }
  }

  // Get trust score for a business
  async getTrustScore(businessId: string): Promise<any> {
    return this.engine.calculateOverallScore(businessId);
  }

  // Get verification status for a business
  async getVerificationStatus(businessId: string): Promise<Record<string, boolean>> {
    try {
      const { data, error } = await this.supabase
        .from('business_verifications')
        .select('*')
        .eq('business_id', businessId)
        .single();

      if (error || !data) {
        return {
          identity: false,
          cipc: false,
          sars: false,
          bank: false,
          address: false,
          phone: false,
          email: false
        };
      }

      return {
        identity: data.id_verified || false,
        cipc: data.cipc_verified || false,
        sars: data.tax_verified || false,
        bank: data.bank_verified || false,
        address: data.address_verified || false,
        phone: data.phone_verified || false,
        email: data.email_verified || false
      };
    } catch (err) {
      return {
        identity: false,
        cipc: false,
        sars: false,
        bank: false,
        address: false,
        phone: false,
        email: false
      };
    }
  }

  // Get trust score history
  async getTrustScoreHistory(businessId: string, limit: number = 10): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('trust_score_history')
        .select('*')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(limit);

      if (error) {
        return [];
      }

      return data || [];
    } catch (err) {
      return [];
    }
  }

  // Get trust score audit log
  async getTrustScoreAudit(businessId: string, limit: number = 10): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('trust_score_audit')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        return [];
      }

      return data || [];
    } catch (err) {
      return [];
    }
  }
}

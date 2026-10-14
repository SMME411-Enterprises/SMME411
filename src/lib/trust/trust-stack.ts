// src/lib/trust/trust-stack.ts
import { supabase } from '../db/supabase';

export interface TrustCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  display_order: number;
}

export interface TrustElement {
  id: string;
  category_id: string;
  name: string;
  description: string;
  points_weight: number;
  verification_type: 'automated' | 'manual' | 'third_party';
}

export interface BusinessTrustStackItem {
  id: string;
  business_id: string;
  element_id: string;
  status: 'verified' | 'pending' | 'expired' | 'failed';
  verified_at: string | null;
  verified_by: string | null;
  verification_proof: any;
  expiration_date: string | null;
  created_at: string;
  updated_at: string;
}

export const trustStackService = {
  /**
   * Fetch all default categories of trust.
   */
  async getTrustCategories(): Promise<TrustCategory[]> {
    const { data, error } = await supabase.from('trust_stack_categories').select('*').order('display_order');
    if (error || !data || data.length === 0) {
      // Return hardcoded seed data if DB table isn't fully loaded in frontend yet
      return [
        { id: 'identity', name: 'Identity & Registration', description: 'Verification of business existence and legal entities in South Africa.', icon: 'ShieldCheck', display_order: 1 },
        { id: 'financial', name: 'Financial Integrity', description: 'Verifiable commercial bank accounts, transaction histories, and funding health.', icon: 'Banknote', display_order: 2 },
        { id: 'compliance', name: 'Governance & Compliance', description: 'POPIA, B-BBEE, tax clearances, and municipal trading permits compliance.', icon: 'Award', display_order: 3 },
        { id: 'location', name: 'Geographic Verification', description: 'Physical store presence, regional coordinate validation, and local township mapping.', icon: 'MapPin', display_order: 4 }
      ];
    }
    return data;
  },

  /**
   * Fetch all default elements of trust.
   */
  async getTrustElements(): Promise<TrustElement[]> {
    const { data, error } = await supabase.from('trust_stack_elements').select('*');
    if (error || !data || data.length === 0) {
      // Return hardcoded seed elements if DB table isn't fully loaded in frontend yet
      return [
        { id: 'cipc_verification', category_id: 'identity', name: 'CIPC Registered Company', description: 'Company is registered under South Africa CIPC records and active.', points_weight: 15, verification_type: 'automated' },
        { id: 'bank_verification', category_id: 'financial', name: 'Secure Bank-Verified Account', description: 'Validated active transactional bank account with micro-deposit verification.', points_weight: 15, verification_type: 'automated' },
        { id: 'tax_clearance', category_id: 'compliance', name: 'SARS Tax Clearance', description: 'Active taxpayer tax clearance PIN verified through SARS eFiling portal.', points_weight: 20, verification_type: 'third_party' },
        { id: 'bee_certificate', category_id: 'compliance', name: 'B-BBEE Affidavit/Certificate', description: 'Affidavit or B-BBEE verification certificate validated and on file.', points_weight: 10, verification_type: 'manual' },
        { id: 'popia_consent', category_id: 'compliance', name: 'POPIA Information Officer Registered', description: 'Formally signed and recorded POPIA compliance consent with details on file.', points_weight: 10, verification_type: 'automated' },
        { id: 'location_gps', category_id: 'location', name: 'Zone Captain Geo-Validated', description: 'Site physically mapped and validated on coordinates by a local Zone Captain.', points_weight: 30, verification_type: 'manual' }
      ];
    }
    return data;
  },

  /**
   * Fetch a business's current verified trust stack items.
   */
  async getBusinessTrustStack(businessId: string): Promise<BusinessTrustStackItem[]> {
    const { data, error } = await supabase
      .from('business_trust_stack')
      .select('*')
      .eq('business_id', businessId);
    
    if (error) {
      console.error('Error fetching business trust stack:', error);
      return [];
    }
    return data || [];
  },

  /**
   * Associate a verifier proof with a trust element for a business.
   * This automatically recalculates and increases the business's overall Trust Score.
   */
  async addTrustVerification(
    businessId: string,
    elementId: string,
    proof: any = {},
    verifiedBy: string = 'system'
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      // Fetch the element first to know its weight
      const elements = await this.getTrustElements();
      const element = elements.find(e => e.id === elementId);
      if (!element) {
        return { success: false, error: 'Trust element not found' };
      }

      // Check if already verified
      const existingItems = await this.getBusinessTrustStack(businessId);
      const isAlreadyVerified = existingItems.some(item => item.element_id === elementId && item.status === 'verified');

      // Create or update the business trust stack verification link
      const verificationRecord = {
        id: `bts-${Date.now()}`,
        business_id: businessId,
        element_id: elementId,
        status: 'verified' as const,
        verified_at: new Date().toISOString(),
        verified_by: verifiedBy,
        verification_proof: proof,
        expiration_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 1 year expiry
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('business_trust_stack')
        .upsert(verificationRecord);

      if (error) {
        return { success: false, error: error.message || 'Database insert failed' };
      }

      // If it's a new verification, add the points weight to the business's overall trustScore
      if (!isAlreadyVerified) {
        // Fetch current business
        const { data: business } = await supabase
          .from('businesses')
          .select('*')
          .eq('id', businessId)
          .maybeSingle();

        if (business) {
          const currentScore = Number(business.trustScore || business.trust_score || 45);
          const newScore = Math.min(100, currentScore + element.points_weight);
          
          await supabase
            .from('businesses')
            .update({ 
              trustScore: newScore,
              trust_score: newScore,
              updated_at: new Date().toISOString()
            })
            .eq('id', businessId);
            
          console.log(`[Trust Engine] Added ${element.points_weight} points to business ${businessId}. New score: ${newScore}`);
        }
      }

      return { success: true, data: verificationRecord };
    } catch (err: any) {
      return { success: false, error: err.message || 'Verification execution failed' };
    }
  }
};

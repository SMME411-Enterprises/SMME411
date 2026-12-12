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
  }

  // addTrustVerification() used to live here: a second, unused path that
  // wrote verification rows into business_trust_stack and bumped
  // businesses.trustScore/trust_score directly on a hardcoded 0-100 scale
  // (stale since the real scale moved to 0-1000 in
  // 427_trust_score_scale_1000.sql). supabase/migrations/
  // 422_fix_overpermissive_rls_policies.sql's own comment confirms it was
  // "unreferenced anywhere in the app today" when its RLS policy was
  // locked down, and no caller has been added since (TrustStackDashboard.tsx
  // only reads getTrustCategories/getTrustElements/getBusinessTrustStack
  // above). Removed as dead code rather than left to silently drift
  // further from the real trust score scale.
};

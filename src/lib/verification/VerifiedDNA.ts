// src/lib/verification/VerifiedDNA.ts
import { supabase } from '../db/supabase';
import { TRUST_SCORE_BASELINE } from '../score/trustScale';

export interface VerificationSource {
  type: 'cipc' | 'bank' | 'sars' | 'gps' | 'photo' | 'utility';
  status: 'verified' | 'pending' | 'failed';
  verifiedAt?: Date;
  evidence?: string;
  weight: number; // 0-100
}

export interface VerifiedBusinessDNA {
  overall: number; // 0-1000
  confidence: number; // 0-100%
  selfReported: {
    trustScore: number;
    components: any;
  };
  verified: {
    trustScore: number;
    components: any;
    verificationSources: VerificationSource[];
    lastVerified: string;
  };
  insights: string[];
}

export class BusinessVerificationEngine {
  
  async getBusiness(businessId: string): Promise<any> {
    const { data: business } = await supabase.from('businesses').select('*').eq('id', businessId).single();
    if (business) {
      return business;
    }
    // Demo/offline fallback for display purposes only (same convention used
    // elsewhere in the app, e.g. MasterDashboard's "Gugulethu" persona) --
    // but deliberately WITHOUT any CIPC/tax/bank number. Previously this
    // filled in valid-looking values, which verifyCIPC/verifySARS/
    // verifyBankAccount's length checks then passed, making a business that
    // doesn't even exist in the real database come back as fully
    // government/bank verified -- indistinguishable from a genuinely
    // verified business. Leaving these fields empty lets the real
    // verification checks below honestly report 'pending' for a business
    // with no real record.
    return {
      id: businessId,
      name: "Gugulethu Spaza Traders",
      owner: "Thokozani Nkwanyana",
      location: "Gugulethu, Cape Town, ZA",
      registered: false,
      phone: "+27834921011",
      email: "thoko@spaza411.co.za",
      address: "Soweto Zone 1, House 992",
      trustScore: TRUST_SCORE_BASELINE
    };
  }

  // Checks the business's real cipc_active flag (set by
  // backend/routes/trust/verification.js's /verify/manual CIPC branch)
  // instead of a bare "is this string longer than 3 characters" check --
  // that heuristic treated any typed-in text as verified regardless of
  // whether a real verification had ever actually happened.
  async verifyCIPC(business: any): Promise<{ verified: boolean; certificateUrl?: string }> {
    const regNo = business?.registration_number || business?.cipcNumber;
    const valid = business?.cipc_active === true && !!regNo;
    return {
      verified: valid,
      certificateUrl: valid ? `https://cipc.co.za/registry/${regNo}` : undefined
    };
  }

  // Queries the real bank_accounts table (keyed by business_id) for a row
  // with verification_status = 'verified' -- backend/routes/banking.js's
  // real bank-verification flow -- instead of a bare string-length check
  // on whatever account number was typed into the business's own profile.
  async verifyBankAccount(businessId: string): Promise<{ verified: boolean; confirmationUrl?: string }> {
    try {
      const { data } = await supabase
        .from('bank_accounts')
        .select('id')
        .eq('business_id', businessId)
        .eq('verification_status', 'verified')
        .limit(1)
        .maybeSingle();
      return {
        verified: !!data,
        confirmationUrl: data ? `https://api.bankdoc.co.za/verify/${data.id}` : undefined
      };
    } catch {
      return { verified: false };
    }
  }

  // Checks the business's real sars_active flag instead of a bare
  // string-length check on whatever tax number was typed in -- same fix
  // as verifyCIPC above.
  async verifySARS(business: any): Promise<{ compliant: boolean; certificateUrl?: string }> {
    const taxNo = business?.sars_number || business?.taxNumber;
    const valid = business?.sars_active === true && !!taxNo;
    return {
      compliant: valid,
      certificateUrl: valid ? `https://sars.gov.za/tax-status/${taxNo}` : undefined
    };
  }

  // No real geofence/field-verification pipeline is wired up yet
  // (GeoFenceVerificationEngine.ts is explicitly simulation-only) -- this
  // can never honestly report verified, same as verifyBusinessPhoto and
  // verifyUtilityBill below (it previously treated any location string
  // over 4 characters as GPS-verified).
  async verifyGPS(_location?: string): Promise<{ verified: boolean }> {
    return { verified: false };
  }

  async verifyBusinessPhoto(id: string): Promise<{ verified: boolean; photoUrl?: string }> {
    // No storefront photo upload pipeline is wired up yet -- there is no
    // real evidence to check, so this can never honestly report verified
    // (previously always returned true with a stock Unsplash photo).
    return { verified: false };
  }

  async verifyUtilityBill(id: string): Promise<{ verified: boolean; billUrl?: string }> {
    // No utility bill upload/OCR pipeline is wired up yet -- there is no
    // real evidence to check, so this can never honestly report verified
    // (previously always returned true with a fabricated municipality URL).
    return { verified: false };
  }

  async calculateVerifiedComponents(businessId: string, sources: VerificationSource[]): Promise<any> {
    return {
      identity_vetted: sources.find(s => s.type === 'gps')?.status === 'verified',
      financial_linked: sources.find(s => s.type === 'bank')?.status === 'verified',
      regulatory_vetted: sources.find(s => s.type === 'cipc')?.status === 'verified' && sources.find(s => s.type === 'sars')?.status === 'verified',
      physical_audited: sources.find(s => s.type === 'photo')?.status === 'verified' && sources.find(s => s.type === 'utility')?.status === 'verified'
    };
  }

  generateVerificationInsights(sources: VerificationSource[]): string[] {
    const insights: string[] = [];
    const verifiedTypes = sources.filter(s => s.status === 'verified').map(s => s.type);
    
    if (verifiedTypes.includes('cipc') && verifiedTypes.includes('bank') && verifiedTypes.includes('sars')) {
      insights.push("Core compliance triad is verified. You are pre-vetted for prime commercial loans.");
    } else {
      if (!verifiedTypes.includes('cipc')) {
        insights.push("Upload your official CIPC registration certificate to unlock official SMME micro-grants.");
      }
      if (!verifiedTypes.includes('bank')) {
        insights.push("Connect your business bank account to activate automated transaction auditing and build daily score momentum.");
      }
    }
    if (verifiedTypes.includes('gps') && verifiedTypes.includes('photo')) {
      insights.push("Storefront GPS coordinates and real-time photos have been matched by Field Agents.");
    }
    return insights;
  }
  
  async verifyBusiness(businessId: string): Promise<VerifiedBusinessDNA> {
    const business = await this.getBusiness(businessId);
    const sources: VerificationSource[] = [];
    let verifiedScore = 0;
    
    // 1. CIPC Verification (weight: 200)
    const cipcStatus = await this.verifyCIPC(business);
    sources.push({
      type: 'cipc',
      status: cipcStatus.verified ? 'verified' : 'pending',
      verifiedAt: cipcStatus.verified ? new Date() : undefined,
      evidence: cipcStatus.certificateUrl,
      weight: 200
    });
    if (cipcStatus.verified) verifiedScore += 200;
    
    // 2. Bank Account Verification (weight: 150)
    const bankStatus = await this.verifyBankAccount(businessId);
    sources.push({
      type: 'bank',
      status: bankStatus.verified ? 'verified' : 'pending',
      verifiedAt: bankStatus.verified ? new Date() : undefined,
      evidence: bankStatus.confirmationUrl,
      weight: 150
    });
    if (bankStatus.verified) verifiedScore += 150;
    
    // 3. SARS Tax Status (weight: 150)
    const sarsStatus = await this.verifySARS(business);
    sources.push({
      type: 'sars',
      status: sarsStatus.compliant ? 'verified' : 'pending',
      verifiedAt: sarsStatus.compliant ? new Date() : undefined,
      evidence: sarsStatus.certificateUrl,
      weight: 150
    });
    if (sarsStatus.compliant) verifiedScore += 150;
    
    // 4. GPS Location (weight: 50)
    const gpsStatus = await this.verifyGPS(business.location);
    sources.push({
      type: 'gps',
      status: gpsStatus.verified ? 'verified' : 'pending',
      verifiedAt: gpsStatus.verified ? new Date() : undefined,
      weight: 50
    });
    if (gpsStatus.verified) verifiedScore += 50;
    
    // 5. Business Photo (weight: 50)
    const photoStatus = await this.verifyBusinessPhoto(business.id);
    sources.push({
      type: 'photo',
      status: photoStatus.verified ? 'verified' : 'pending',
      verifiedAt: photoStatus.verified ? new Date() : undefined,
      evidence: photoStatus.photoUrl,
      weight: 50
    });
    if (photoStatus.verified) verifiedScore += 50;
    
    // 6. Utility Bill (weight: 100)
    const utilityStatus = await this.verifyUtilityBill(business.id);
    sources.push({
      type: 'utility',
      status: utilityStatus.verified ? 'verified' : 'pending',
      verifiedAt: utilityStatus.verified ? new Date() : undefined,
      evidence: utilityStatus.billUrl,
      weight: 100
    });
    if (utilityStatus.verified) verifiedScore += 100;
    
    const totalPossible = 700; // Adjusted based on weight sum (200 + 150 + 150 + 50 + 50 + 100)
    const confidence = Math.round((verifiedScore / totalPossible) * 100);
    
    // Trust Score is already on the 0-1000 scale
    const selfReportedScore = business.trustScore || TRUST_SCORE_BASELINE;
    
    // Verified score = self-reported * confidence
    const verifiedOverall = Math.round(selfReportedScore * (confidence / 100));
    
    return {
      overall: verifiedOverall,
      confidence,
      selfReported: {
        trustScore: selfReportedScore,
        components: {
          ledger_audit_ready: true,
          self_declared_assets: true
        }
      },
      verified: {
        trustScore: verifiedOverall,
        components: await this.calculateVerifiedComponents(businessId, sources),
        verificationSources: sources,
        lastVerified: new Date().toISOString()
      },
      insights: this.generateVerificationInsights(sources)
    };
  }
}

export const verificationEngine = new BusinessVerificationEngine();

// src/lib/agents/compliance-agent.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { TRUST_SCORE_BASELINE } from '../score/trustScale';

export interface CheckResult {
  name: string;
  status: 'compliant' | 'non-compliant' | 'expiring' | 'pending';
  details: string;
  action: string | null;
}

export interface ComplianceReport {
  allCompliant: boolean;
  issues: {
    item: string;
    status: string;
    details: string;
    action: string | null;
  }[];
  summary: string;
}

export class ComplianceAgent {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Daily compliance check
  async dailyComplianceCheck(businessId: string): Promise<ComplianceReport> {
    const checks = await Promise.all([
      this.checkCIPC(businessId),
      this.checkSARS(businessId),
      this.checkPOPIA(businessId),
      this.checkBBBEE(businessId),
      this.checkLicence(businessId),
      this.checkInsurance(businessId),
      this.checkBankVerification(businessId),
      this.checkBusinessPassport(businessId),
      this.checkCertificates(businessId),
      this.checkTrustScore(businessId),
    ]);

    const statuses = checks.map(c => c.status);
    const allCompliant = statuses.every(s => s === 'compliant');
    const issues = checks.filter(c => c.status !== 'compliant');

    return {
      allCompliant,
      issues: issues.map(i => ({
        item: i.name,
        status: i.status,
        details: i.details,
        action: i.action,
      })),
      summary: allCompliant 
        ? '✅ Everything compliant' 
        : `⚠️ ${issues.length} compliance item(s) need attention`,
    };
  }

  private async getBusiness(businessId: string) {
    // No matching row, or the query itself failed, is the honest "nothing
    // verified yet" state -- this used to default to
    // { cipc_verified: true, sars_active: true, trust_score: 742 }, which
    // reported a business with no real record as fully compliant and
    // funding-ready. cipc_active/sars_active/id_verified are the columns
    // 402_fix_business_ownership.sql actually adds to `businesses` (not
    // cipc_verified/bank_verified/tax_verified, which some other SQL in
    // this codebase references but nothing ever creates).
    const empty = { cipc_active: false, sars_active: false, id_verified: false, trust_score: 0 };
    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();
      if (!data) return empty;

      // businesses.trust_score is a stale snapshot -- written once at
      // onboarding and ad hoc by kazang.js, never by TrustScoreEngine.ts
      // (which only ever writes business_trust_scores/trust_score_history).
      // Reading the real, continuously-updated score instead, same source
      // growth-agent.ts/success-agent.ts/ApplicationSnapshot.ts already use.
      const { data: trustRow } = await this.supabase
        .from('trust_score_history')
        .select('overall_score')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      return { ...data, trust_score: trustRow?.overall_score ?? TRUST_SCORE_BASELINE };
    } catch {
      return empty;
    }
  }

  private async hasVerifiedBankAccount(businessId: string): Promise<boolean> {
    try {
      const { data } = await this.supabase
        .from('bank_accounts')
        .select('verification_status')
        .eq('business_id', businessId);
      return (data || []).some((a: any) => a.verification_status === 'verified');
    } catch {
      return false;
    }
  }

  private daysUntil(dateString: string): number {
    const target = new Date(dateString).getTime();
    const now = Date.now();
    return Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
  }

  private async checkCIPC(businessId: string): Promise<CheckResult> {
    const business = await this.getBusiness(businessId);
    if (!business.cipc_active) {
      return {
        name: 'CIPC Registration',
        status: 'non-compliant',
        details: 'Business not registered or verified with CIPC',
        action: 'Register or verify your business with CIPC',
      };
    }
    if (business.cipc_expiry && new Date(business.cipc_expiry) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)) {
      return {
        name: 'CIPC Registration',
        status: 'expiring',
        details: `Expires in ${this.daysUntil(business.cipc_expiry)} days`,
        action: 'Renew CIPC registration annual return',
      };
    }
    return {
      name: 'CIPC Registration',
      status: 'compliant',
      details: 'Active & Verified',
      action: null,
    };
  }

  private async checkSARS(businessId: string): Promise<CheckResult> {
    const business = await this.getBusiness(businessId);
    if (!business.sars_active) {
      return {
        name: 'SARS Compliance',
        status: 'non-compliant',
        details: 'Not SARS compliant or tax pin expired',
        action: 'Complete SARS tax clearance pin renewal',
      };
    }
    return {
      name: 'SARS Compliance',
      status: 'compliant',
      details: 'Active Tax Pin',
      action: null,
    };
  }

  // POPIA consent, B-BBEE affidavit status, municipal trading permits, and
  // commercial insurance have no real per-business data model anywhere in
  // this codebase yet (no table any of these methods could honestly read
  // from). These used to hardcode 'compliant' (or, for the municipal
  // permit, an identical "expires in 14 days" claim) for every business --
  // false assurance on a compliance report. Reporting them as 'pending'
  // with an honest "not tracked yet" note instead of fabricating a result.
  private async checkPOPIA(_businessId: string): Promise<CheckResult> {
    return {
      name: 'POPIA Compliance',
      status: 'pending',
      details: 'Not yet tracked for your business',
      action: 'Complete POPIA consent and data-handling declarations',
    };
  }

  private async checkBBBEE(_businessId: string): Promise<CheckResult> {
    return {
      name: 'B-BBEE Affidavit',
      status: 'pending',
      details: 'Not yet tracked for your business',
      action: 'Submit a B-BBEE sworn affidavit',
    };
  }

  private async checkLicence(_businessId: string): Promise<CheckResult> {
    return {
      name: 'Municipal Trading Permit',
      status: 'pending',
      details: 'Not yet tracked for your business',
      action: 'Apply for a municipal trading permit',
    };
  }

  private async checkInsurance(_businessId: string): Promise<CheckResult> {
    return {
      name: 'Commercial Micro-Insurance',
      status: 'pending',
      details: 'Not yet tracked for your business',
      action: 'Explore micro-insurance cover for stock loss',
    };
  }

  private async checkBankVerification(businessId: string): Promise<CheckResult> {
    const verified = await this.hasVerifiedBankAccount(businessId);
    return verified
      ? { name: 'Bank Account Verification', status: 'compliant', details: 'Bank account verified', action: null }
      : { name: 'Bank Account Verification', status: 'non-compliant', details: 'No verified bank account on file', action: 'Link and verify a bank account' };
  }

  private async checkBusinessPassport(businessId: string): Promise<CheckResult> {
    // Mirrors checkTrustScore's benchmark -- the Business Passport is a
    // presentation of the same underlying verification signals, not a
    // separately tracked credential.
    const business = await this.getBusiness(businessId);
    const active = !!(business.cipc_active && business.id_verified);
    return active
      ? { name: 'Digital Business Passport', status: 'compliant', details: 'Identity and CIPC verification on file', action: null }
      : { name: 'Digital Business Passport', status: 'pending', details: 'Complete identity and CIPC verification to activate', action: 'Complete verification' };
  }

  private async checkCertificates(_businessId: string): Promise<CheckResult> {
    return {
      name: 'Trust Certificates',
      status: 'pending',
      details: 'Not yet tracked for your business',
      action: null,
    };
  }

  private async checkTrustScore(businessId: string): Promise<CheckResult> {
    const business = await this.getBusiness(businessId);
    if ((business.trust_score || 0) < 500) {
      return {
        name: 'Minimum Trust Score Benchmark',
        status: 'non-compliant',
        details: `Trust score ${business.trust_score}/1000 is below 500 benchmark`,
        action: 'Record daily WhatsApp trades to elevate score',
      };
    }
    return {
      name: 'Minimum Trust Score Benchmark',
      status: 'compliant',
      details: `Trust score ${business.trust_score}/1000 above funding baseline`,
      action: null,
    };
  }
}

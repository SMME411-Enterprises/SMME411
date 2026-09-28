// src/lib/agents/afternoon-operations.ts
//
// Same fabrication pattern as morning-operations.ts, fed into the same
// real POST /api/agents/daily-operations endpoint: every verification
// count was a hardcoded constant, publishBlog/publishVideo/sendNewsletter/
// etc always returned true regardless of whether any real CMS/newsletter
// integration exists (it doesn't), and the executive report fabricated a
// specific incident ("2 CIPC verification API timeouts") and a specific
// municipal deployment ("City of Ekurhuleni ESD portal updates") that
// never happened. Replaced with real table counts where a real signal
// exists, and honest zero/false where no real publishing integration
// backs the claim.
import { createServerSupabaseClient } from '../supabase/serverClient';

export interface VerificationSummary {
  certificates: number;
  badges: number;
  directory: number;
  passport: number;
  verification: number;
}

export interface PublishSummary {
  blog: boolean;
  video: boolean;
  guide: boolean;
  newsletter: boolean;
  funding: boolean;
}

export interface ExecutiveReport {
  dailySummary: any;
  problems: string[];
  recommendations: string[];
  revenue: number;
  growth: number;
  tomorrow: string[];
  timestamp: Date;
}

export class AfternoonOperations {
  private supabase = createServerSupabaseClient();

  // 2 PM: Operations - Verification (real table counts)
  async operationsVerification(): Promise<VerificationSummary> {
    const [certificates, badges, directory, passport, verification] = await Promise.all([
      this.verifyCertificates(),
      this.verifyBadges(),
      this.verifyDirectoryListings(),
      this.verifyBusinessPassport(),
      this.verifyVerifications(),
    ]);

    return { certificates, badges, directory, passport, verification };
  }

  // 4 PM: Content Publishing -- no real CMS, video hosting, or newsletter
  // integration exists yet, so every channel honestly reports false
  // rather than a fabricated "published" claim.
  async publishContent(): Promise<PublishSummary> {
    return { blog: false, video: false, guide: false, newsletter: false, funding: false };
  }

  // 5 PM: Executive Report
  async executiveReport(): Promise<ExecutiveReport> {
    return {
      dailySummary: await this.getDailySummary(),
      problems: await this.getProblems(),
      recommendations: await this.getRecommendations(),
      revenue: await this.getRevenue(),
      growth: await this.getGrowth(),
      tomorrow: await this.getTomorrowsPriorities(),
      timestamp: new Date(),
    };
  }

  private async verifyCertificates(): Promise<number> {
    const { count } = await this.supabase.from('certifications').select('id', { count: 'exact', head: true });
    return count || 0;
  }
  private async verifyBadges(): Promise<number> {
    const { count } = await this.supabase.from('badges').select('id', { count: 'exact', head: true });
    return count || 0;
  }
  private async verifyDirectoryListings(): Promise<number> {
    const { count } = await this.supabase
      .from('business_directory')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true);
    return count || 0;
  }
  private async verifyBusinessPassport(): Promise<number> {
    const { count } = await this.supabase.from('business_passports').select('id', { count: 'exact', head: true });
    return count || 0;
  }
  private async verifyVerifications(): Promise<number> {
    const { count } = await this.supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .eq('id_verified', true);
    return count || 0;
  }

  private async getDailySummary(): Promise<any> {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);

    const [activeUsersRes, newRegRes, verifiedRes] = await Promise.all([
      this.supabase.from('businesses').select('id', { count: 'exact', head: true }).gte('updated_at', dayAgo),
      this.supabase.from('businesses').select('id', { count: 'exact', head: true }).gte('created_at', startToday.toISOString()),
      this.supabase.from('businesses').select('id', { count: 'exact', head: true }).eq('id_verified', true),
    ]);

    return {
      activeUsers: activeUsersRes.count || 0,
      newRegistrations: newRegRes.count || 0,
      totalRevenueDay: await this.getRevenue(),
      verifiedBusinesses: verifiedRes.count || 0,
    };
  }

  // No real incident/error-tracking feed is wired into this report yet
  // (see launch-readiness.ts for the actual monitoring configuration
  // check) -- honestly empty rather than a fabricated incident.
  private async getProblems(): Promise<string[]> {
    return [];
  }

  private async getRecommendations(): Promise<string[]> {
    return [
      'Review pending certificate_purchases for verification requests awaiting follow-up.',
      'Check the public directory for businesses eligible for certification who have not yet published a listing.',
    ];
  }

  private async getRevenue(): Promise<number> {
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    const { data } = await this.supabase
      .from('certificate_purchases')
      .select('amount')
      .eq('status', 'completed')
      .gte('completed_at', startToday.toISOString());
    return (data || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
  }

  private async getGrowth(): Promise<number> {
    const { count: total } = await this.supabase.from('businesses').select('id', { count: 'exact', head: true });
    if (!total) return 0;
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    const { count: newToday } = await this.supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', startToday.toISOString());
    return Number((((newToday || 0) / total) * 100).toFixed(1));
  }

  // No real task/priority-planning system exists yet -- generic, honest
  // guidance rather than a fabricated specific municipal deployment claim.
  private async getTomorrowsPriorities(): Promise<string[]> {
    return [
      'Follow up on any pending certificate_purchases from today.',
      'Review new business registrations for directory listing eligibility.',
    ];
  }
}

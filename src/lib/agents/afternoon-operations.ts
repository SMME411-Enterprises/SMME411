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
import { ContentPipeline } from '../marketing/content-pipeline';
import { queueContentForApproval } from '../comms/content-approval-queue';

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
  private contentPipeline = new ContentPipeline();

  // 4 PM: Content Publishing -- blog/video/guide still honestly report
  // false: BlogPage.tsx is a static hardcoded page, not a real CMS, and no
  // video-hosting or guide-publishing integration exists anywhere in this
  // codebase. `newsletter` is now real: this queues the week's real
  // content (ContentPipeline.generateWeeklyContent()) for admin approval
  // in content_approval_queue (migration 504) -- nothing actually emails
  // newsletter_subscribers until an admin approves it via
  // POST /api/agents/content/send-newsletter (backend/routes/agents.js,
  // backend/lib/newsletter-dispatch.js). `funding` stays false: there is
  // no separate "funding opportunities" distribution channel distinct
  // from the newsletter content itself.
  async publishContent(): Promise<PublishSummary> {
    const weekly = await this.contentPipeline.generateWeeklyContent();
    const body = [
      weekly.founderArticle,
      weekly.fundingUpdate,
      weekly.grantUpdate,
      weekly.businessSpotlight,
    ].join('\n');
    const queued = await queueContentForApproval('newsletter', 'Your Weekly SMME411 Update', body, []);

    return { blog: false, video: false, guide: false, newsletter: !!queued, funding: false };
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

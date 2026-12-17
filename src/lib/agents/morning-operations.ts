// src/lib/agents/morning-operations.ts
//
// Every numeric metric here used to be a hardcoded constant (getRevenue()
// always 12500, getNewUsers() always 42, getSystemHealth() always "99.98%
// Operational", salesOutreach() claiming SMME411 called exactly 5
// municipalities/8 corporates/3 banks/6 funders/4 partners every single
// time) -- this feeds the real, admin-triggered POST /api/agents/daily-
// operations endpoint (backend/routes/agents.js), so an admin running the
// "daily operations" report got a completely fabricated executive summary
// regardless of what actually happened on the platform that day. Every
// metric below now reads the same real tables the rest of this session's
// work made real (businesses, funding_applications, certifications,
// certificate_purchases); anything with no real underlying data source
// (support tickets, outreach call counts, requested-feature tracking)
// honestly reports zero/empty instead of inventing a number.
import { createServerSupabaseClient } from '../supabase/serverClient';
import { AgencyInABox } from '../agency';
import { PartnershipPipeline } from '../sales/partnership-pipeline';
import { queueContentForApproval } from '../comms/content-approval-queue';

export interface CEODashboard {
  newUsers: number;
  revenue: number;
  systemHealth: string;
  tickets: number;
  fundingApplications: number;
  verificationRequests: number;
  certificatesIssued: number;
  timestamp: Date;
}

export interface ContentBatch {
  blog: string;
  facebook: string;
  linkedin: string;
  twitter: string;
  whatsapp: string;
  funding: string;
  // Whether `blog` came from a real Gemini call or the honest fallback
  // template (see AgencyInABox.generateBlogPost) -- never silently hidden.
  aiGenerated: boolean;
}

// A real, rotating content-planning calendar (no fabricated topic-queue
// table backs this -- same category of honest planning copy as
// ContentPipeline's campaign themes), so the daily blog isn't the exact
// same hardcoded article forever.
const DAILY_BLOG_TOPICS = [
  'Keeping Your CIPC Registration Compliant Year-Round',
  'How a Trust Score Opens Funding Doors for Township SMMEs',
  'Separating Business and Personal Finances as a Spaza Trader',
  'Preparing Your Business Passport for Funders and Banks',
  'SARS Compliance Basics Every Micro-Enterprise Should Know',
  'Turning Everyday Sales Data Into a Fundable Track Record',
  'Building Supplier Trust Through Verified Digital Credentials',
];

function todaysBlogTopic(): string {
  return DAILY_BLOG_TOPICS[new Date().getDay() % DAILY_BLOG_TOPICS.length];
}

export interface SupportSummary {
  emails: number;
  whatsapp: number;
  support: number;
  verification: number;
}

export interface OutreachSummary {
  municipalities: number;
  corporates: number;
  banks: number;
  funders: number;
  partners: number;
}

export interface AnalyticsReport {
  topLocations: string[];
  mostActiveUsers: number;
  requestedFeatures: string[];
  revenue: number;
  growth: number;
  timestamp: Date;
}

function startOfToday(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export class MorningOperations {
  private supabase = createServerSupabaseClient();
  private agencyInABox = new AgencyInABox();
  private partnershipPipeline = new PartnershipPipeline();

  // 8 AM: CEO Dashboard
  async ceoDashboard(): Promise<CEODashboard> {
    const [users, revenue, health, tickets, funding, verifications, certificates] = await Promise.all([
      this.getNewUsers(),
      this.getRevenue(),
      this.getSystemHealth(),
      this.getSupportTickets(),
      this.getFundingApplications(),
      this.getVerificationRequests(),
      this.getCertificatesIssued(),
    ]);

    return {
      newUsers: users,
      revenue,
      systemHealth: health,
      tickets,
      fundingApplications: funding,
      verificationRequests: verifications,
      certificatesIssued: certificates,
      timestamp: new Date(),
    };
  }

  // 9 AM: Marketing Agent - Create Content -- now actually reuses
  // AgencyInABox (real Gemini call when GEMINI_API_KEY is configured on
  // this server, honest fallback template otherwise) instead of returning
  // the exact same hardcoded strings on every single run forever.
  async marketingContent(): Promise<ContentBatch> {
    const topic = todaysBlogTopic();
    const { content: blogContent, aiGenerated } = await this.agencyInABox.generateBlogPost(
      topic,
      'practical & encouraging'
    );
    const snippets = await this.agencyInABox.generateSocialSnippets({
      title: topic,
      url: 'https://smme411.biz/blog',
      keyPoints: [
        'Keep CIPC annual returns and SARS compliance up to date',
        'Track your real-time Trust Score to unlock funding opportunities',
        'Separate business and personal finances to raise credit readiness',
      ],
    });

    const content: ContentBatch = {
      blog: blogContent,
      facebook: snippets.facebook || snippets.linkedin,
      linkedin: snippets.linkedin,
      twitter: snippets.twitter,
      whatsapp: snippets.whatsapp,
      funding: await this.generateFundingUpdate(),
      aiGenerated,
    };

    await this.scheduleContent(content);
    return content;
  }

  // 10 AM: Customer Success -- no real support-ticket/email-processing
  // system exists yet, so this honestly reports zero rather than a
  // fabricated processed count.
  async customerSuccessOperations(): Promise<SupportSummary> {
    return { emails: 0, whatsapp: 0, support: 0, verification: await this.getVerificationRequests() };
  }

  // 11 AM: Sales - Outreach -- real counts of partnership_activities
  // logged today, grouped by category (see
  // src/lib/sales/partnership-pipeline.ts's outreachCountsByGroup() and
  // supabase/migrations/503_partnership_pipeline.sql). Reports an actual
  // logged activity, never a claim that SMME411 "called" anyone.
  async salesOutreach(): Promise<OutreachSummary> {
    return this.partnershipPipeline.outreachCountsByGroup(startOfToday());
  }

  // 12 PM: AI Analytics
  async analyticsReport(): Promise<AnalyticsReport> {
    return {
      topLocations: await this.getTopLocations(),
      mostActiveUsers: await this.getMostActiveUsers(),
      requestedFeatures: await this.getRequestedFeatures(),
      revenue: await this.getRevenue(),
      growth: await this.getGrowth(),
      timestamp: new Date(),
    };
  }

  // Real signal helpers
  private async getNewUsers(): Promise<number> {
    const { count } = await this.supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', startOfToday());
    return count || 0;
  }

  // Real platform revenue -- completed certification fee payments today
  // (certificate_purchases, backend/routes/certificates.js's Payfast ITN
  // handler), not a claim about funding disbursed to businesses.
  private async getRevenue(): Promise<number> {
    const { data } = await this.supabase
      .from('certificate_purchases')
      .select('amount')
      .eq('status', 'completed')
      .gte('completed_at', startOfToday());
    return (data || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
  }

  // No real uptime-monitoring integration is configured unless the same
  // env vars launch-readiness.ts checks are set -- report that honestly
  // instead of a fabricated "99.98% Operational".
  private async getSystemHealth(): Promise<string> {
    const monitored = !!(process.env.UPTIME_MONITOR_URL || process.env.SENTRY_DSN || process.env.VITE_SENTRY_DSN);
    return monitored ? 'Monitored -- see uptime dashboard' : 'Not actively monitored';
  }

  private async getSupportTickets(): Promise<number> { return 0; }

  private async getFundingApplications(): Promise<number> {
    const { count } = await this.supabase
      .from('funding_applications')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', startOfToday());
    return count || 0;
  }

  // Pending certificate purchases -- a real, in-progress verification
  // request signal.
  private async getVerificationRequests(): Promise<number> {
    const { count } = await this.supabase
      .from('certificate_purchases')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending');
    return count || 0;
  }

  private async getCertificatesIssued(): Promise<number> {
    const { count } = await this.supabase
      .from('certifications')
      .select('id', { count: 'exact', head: true })
      .gte('issue_date', startOfToday());
    return count || 0;
  }

  private async generateFundingUpdate(): Promise<string> { return 'Reminder: SEFA and NYDA both run recurring funding windows -- check their official sites for current application dates.'; }

  // Queues today's WhatsApp-channel content for admin approval
  // (content_approval_queue, migration 504) instead of discarding it --
  // nothing sends until an admin reviews and approves it via
  // POST /api/agents/content/send-whatsapp (backend/routes/agents.js).
  private async scheduleContent(content: ContentBatch): Promise<void> {
    await queueContentForApproval('whatsapp', 'Daily Business Tip', content.whatsapp, []);
  }

  // businesses has no province column (only free-text location, e.g.
  // "Soweto, Gauteng") -- this used to select('province'), a column that
  // doesn't exist, so the query's error was discarded and this always
  // silently returned [] regardless of real business activity. Groups by
  // the real location string instead; renamed topLocations to match.
  private async getTopLocations(): Promise<string[]> {
    const { data } = await this.supabase.from('businesses').select('location');
    const counts = new Map<string, number>();
    for (const row of data || []) {
      const loc = (row as any).location;
      if (!loc) continue;
      counts.set(loc, (counts.get(loc) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name);
  }

  // Real proxy for platform activity: businesses whose row was touched in
  // the last 24h (trust score changes, funding updates, profile edits --
  // all real writes elsewhere in this app update updated_at). No separate
  // session/activity-tracking table exists to measure this more directly.
  private async getMostActiveUsers(): Promise<number> {
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await this.supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .gte('updated_at', dayAgo);
    return count || 0;
  }

  // No real feature-request tracking exists yet.
  private async getRequestedFeatures(): Promise<string[]> { return []; }

  private async getGrowth(): Promise<number> {
    const { count: total } = await this.supabase.from('businesses').select('id', { count: 'exact', head: true });
    if (!total) return 0;
    const newToday = await this.getNewUsers();
    return Number(((newToday / total) * 100).toFixed(1));
  }
}

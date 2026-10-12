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

  // 9 AM: Marketing Agent - Create Content
  async marketingContent(): Promise<ContentBatch> {
    const content = {
      blog: await this.generateBlog(),
      facebook: await this.generateFacebookPost(),
      linkedin: await this.generateLinkedInPost(),
      twitter: await this.generateTweet(),
      whatsapp: await this.generateWhatsAppBroadcast(),
      funding: await this.generateFundingUpdate(),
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

  // 11 AM: Sales - Outreach -- no real outreach/calling system exists
  // (see src/lib/sales/partnership-pipeline.ts), so every channel
  // honestly reports zero rather than a fabricated call count.
  async salesOutreach(): Promise<OutreachSummary> {
    return { municipalities: 0, corporates: 0, banks: 0, funders: 0, partners: 0 };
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

  // Content *ideas* -- generic template copy, not a claim about specific
  // live data (same category as CRM's INITIAL_TEMPLATES).
  private async generateBlog(): Promise<string> { return '5 Key Compliance Steps for Township SMMEs in 2026'; }
  private async generateFacebookPost(): Promise<string> { return 'Is your business funding-ready? Check your SMME Trust Score today for free!'; }
  private async generateLinkedInPost(): Promise<string> { return 'How enterprise supplier development programmes are bridging the funding gap in SA.'; }
  private async generateTweet(): Promise<string> { return 'Boost your business trust rating with verified CIPC & SARS credentials on SMME OS 🚀'; }
  private async generateWhatsAppBroadcast(): Promise<string> { return '📢 Reminder: Check the funding programs directory for grant and loan opportunities that match your business.'; }
  private async generateFundingUpdate(): Promise<string> { return 'Reminder: SEFA and NYDA both run recurring funding windows -- check their official sites for current application dates.'; }
  private async scheduleContent(_content: ContentBatch): Promise<void> { /* no real content-scheduling integration exists yet */ }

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

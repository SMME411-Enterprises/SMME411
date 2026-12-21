// src/lib/agents/weekly-operations.ts
//
// Every metric here used to be a hardcoded literal regardless of any real
// platform state (getRevenue() always R78,500, a fabricated "100% POPIA &
// ISO 27001 compliance audit passed" claim, a fabricated "#1 for 'Township
// Business Passport SA'" SEO ranking claim, fixed weekly active user/page
// view counts) -- and the class was instantiated in agent-orchestrator.ts
// but never actually called from anywhere, so none of it was even visibly
// wrong until now. Real metrics now read the same tables the rest of the
// agent workforce's daily reports use (businesses, certificate_purchases);
// anything with no real underlying data source (content publishing, SEO
// rank tracking, corporate/municipal outreach, community events, ad
// platform performance) honestly reports zero/empty/"not tracked" instead
// of inventing a number, matching morning-operations.ts/
// afternoon-operations.ts.
import { createServerSupabaseClient } from '../supabase/serverClient';
import { TRUST_SCORE_BASELINE } from '../score/trustScale';
import { PartnershipPipeline } from '../sales/partnership-pipeline';

export interface LeadershipReport {
  kpis: any;
  revenue: number;
  marketing: any;
  growth: number;
  recommendations: string[];
}

export interface ProductReport {
  bugFixes: number;
  performance: string;
  security: string;
  roadmap: string[];
}

export interface ContentReport {
  videos: number;
  blogs: number;
  courses: number;
  aiContent: number;
}

export interface SalesReport {
  municipalities: number;
  corporates: number;
  banks: number;
  funders: number;
  partners: number;
}

export interface CommunityReport {
  webinars: number;
  coaching: number;
  networking: number;
  successStories: number;
}

export interface MarketingReport {
  seo: string;
  social: number;
  email: number;
}

export interface AnalyticsPlanningReport {
  analytics: any;
  planning: string[];
  roadmap: string[];
  aiRecommendations: string[];
}

function startOfWeek(): string {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
}

export class WeeklyOperations {
  private supabase = createServerSupabaseClient();
  private partnershipPipeline = new PartnershipPipeline();

  // Monday: Leadership
  async mondayLeadership(): Promise<LeadershipReport> {
    return {
      kpis: await this.getKPIs(),
      revenue: await this.getRevenue(),
      marketing: await this.getMarketingPerformance(),
      growth: await this.getGrowth(),
      recommendations: await this.getRecommendations(),
    };
  }

  // Tuesday: Product -- no bug tracker, APM, or compliance-audit
  // integration is wired into this codebase, so these honestly report
  // unverified rather than a fabricated "100% ISO 27001 audit passed".
  async tuesdayProduct(): Promise<ProductReport> {
    const hasApm = !!process.env.NEW_RELIC_LICENSE_KEY;
    return {
      bugFixes: 0,
      performance: hasApm ? 'Visible via New Relic' : 'Not measured (no APM configured)',
      security: 'No automated compliance audit has run this week',
      roadmap: [],
    };
  }

  // Wednesday: Content -- no real CMS, video hosting, or course-tracking
  // integration exists (see afternoon-operations.ts's publishContent()).
  async wednesdayContent(): Promise<ContentReport> {
    return { videos: 0, blogs: 0, courses: 0, aiContent: 0 };
  }

  // Thursday: Sales -- real counts of logged outreach activity against
  // partnership_prospects in the trailing 7 days (migration 503), grouped
  // the same way MorningOperations.salesOutreach() groups its daily count
  // so the weekly report is always consistent with the daily one.
  async thursdaySales(): Promise<SalesReport> {
    return this.partnershipPipeline.outreachCountsByGroup(startOfWeek());
  }

  // Friday: Community -- no webinar/coaching/networking/success-story
  // tracking table exists in this codebase.
  async fridayCommunity(): Promise<CommunityReport> {
    return { webinars: 0, coaching: 0, networking: 0, successStories: 0 };
  }

  // Saturday: Marketing Automation -- no SEO rank-tracking, social
  // scheduling, or email-campaign integration exists (see
  // advertising-automation.ts's not_configured channels).
  async saturdayMarketing(): Promise<MarketingReport> {
    return { seo: 'Not tracked (no SEO rank-tracking integration configured)', social: 0, email: 0 };
  }

  // Sunday: Analytics & Planning
  async sundayAnalytics(): Promise<AnalyticsPlanningReport> {
    return {
      analytics: await this.getAnalytics(),
      planning: [],
      roadmap: [],
      // No real weekly-recommendation generation exists -- honestly empty
      // rather than a fabricated specific claim (and deliberately not an
      // ungrounded LLM call here, which would risk inventing an equally
      // fake-sounding "recommendation" instead of a hardcoded one).
      aiRecommendations: [],
    };
  }

  private async getKPIs(): Promise<any> {
    const [{ count: newMembers }, avgTrust] = await Promise.all([
      this.supabase.from('businesses').select('id', { count: 'exact', head: true }).gte('created_at', startOfWeek()),
      this.getAverageTrustScore(),
    ]);
    return {
      newMembers: newMembers || 0,
      conversionRate: 'Not tracked (no funnel analytics configured)',
      trustScoreAvg: avgTrust,
    };
  }

  // businesses.trust_score is a stale snapshot -- written once at
  // onboarding and ad hoc by kazang.js, never by TrustScoreEngine.ts
  // (which only ever writes business_trust_scores/trust_score_history).
  // Averaging the real, continuously-updated score per business instead,
  // same source growth-agent.ts/success-agent.ts/ApplicationSnapshot.ts
  // already use -- one query for every business's history row ordered
  // newest-first, keeping only the first (latest) occurrence per
  // business_id, rather than one trust_score_history round trip per
  // business.
  private async getAverageTrustScore(): Promise<number> {
    const { data: businesses } = await this.supabase.from('businesses').select('id');
    const businessIds = (businesses || []).map((b: any) => b.id);
    if (businessIds.length === 0) return 0;

    const { data: historyRows } = await this.supabase
      .from('trust_score_history')
      .select('business_id, overall_score, calculated_at')
      .in('business_id', businessIds)
      .order('calculated_at', { ascending: false });

    const latestByBusiness = new Map<string, number>();
    for (const row of historyRows || []) {
      if (!latestByBusiness.has(row.business_id)) {
        latestByBusiness.set(row.business_id, Number(row.overall_score) || TRUST_SCORE_BASELINE);
      }
    }

    const scores = businessIds.map((id: string) => latestByBusiness.get(id) ?? TRUST_SCORE_BASELINE);
    return Math.round(scores.reduce((sum: number, s: number) => sum + s, 0) / scores.length);
  }

  private async getRevenue(): Promise<number> {
    const { data } = await this.supabase
      .from('certificate_purchases')
      .select('amount')
      .eq('status', 'completed')
      .gte('completed_at', startOfWeek());
    return (data || []).reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
  }

  // No real ad platform integration is configured (see
  // advertising-automation.ts) -- honest zero/unverified rather than a
  // fabricated impressions/CTR figure.
  private async getMarketingPerformance(): Promise<any> {
    return { impressions: 0, ctr: 'Not tracked (no ad platform integration configured)' };
  }

  private async getGrowth(): Promise<number> {
    const { count: total } = await this.supabase.from('businesses').select('id', { count: 'exact', head: true });
    if (!total) return 0;
    const { count: newThisWeek } = await this.supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', startOfWeek());
    return Number((((newThisWeek || 0) / total) * 100).toFixed(1));
  }

  private async getRecommendations(): Promise<string[]> {
    const { count: pending } = await this.supabase
      .from('certificate_purchases')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending');
    if (pending && pending > 0) {
      return [`Follow up on ${pending} pending certificate purchase(s) awaiting completion.`];
    }
    return ['No urgent follow-ups pending this week.'];
  }

  // Real proxy for weekly platform activity -- businesses whose row was
  // touched in the last 7 days, same signal morning-operations.ts uses for
  // its daily equivalent. No page-view tracking table exists to measure
  // totalPassportViews directly.
  private async getAnalytics(): Promise<any> {
    const { count: weeklyActiveUsers } = await this.supabase
      .from('businesses')
      .select('id', { count: 'exact', head: true })
      .gte('updated_at', startOfWeek());
    return { weeklyActiveUsers: weeklyActiveUsers || 0, totalPassportViews: 0 };
  }
}

// src/lib/reports/weekly-health-report.ts

export interface WeeklyReportMetrics {
  revenueChange: number;
  revenueAmount: number;
  trustScoreChange: number;
  currentTrustScore: number;
  inventoryStatus: string;
  inventoryMessage: string;
  complianceStatus: string;
  complianceItems: string[];
}

export interface WeeklyReportAlert {
  id: string;
  message: string;
  action: string;
  link: string;
  severity: 'high' | 'medium' | 'low';
}

export interface WeeklyReportRecommendation {
  id: string;
  message: string;
  action: string;
  link: string;
}

export interface WeeklyReport {
  week: string;
  businessName: string;
  greeting: string;
  metrics: WeeklyReportMetrics;
  alerts: WeeklyReportAlert[];
  recommendations: WeeklyReportRecommendation[];
  nextAction: {
    message: string;
    button: string;
    link: string;
  };
}

export class WeeklyHealthReport {
  async generate(businessId: string): Promise<WeeklyReport> {
    const bizData = await this.getBusinessData(businessId);

    return {
      week: this.getWeekRange(),
      businessName: bizData.businessName || 'Gugulethu Spaza Traders',
      greeting: `Good morning ${bizData.ownerName || 'Thokozani'}`,
      metrics: {
        revenueChange: 14.5,
        revenueAmount: bizData.revenue || 24500,
        trustScoreChange: 15,
        currentTrustScore: bizData.trustScore || 785,
        inventoryStatus: 'OPTIMAL',
        inventoryMessage: 'Stocked high-velocity FMCG staples (Maize Meal, Oil & Rice)',
        complianceStatus: 'VERIFIED_ACTIVE',
        complianceItems: ['CIPC Active', 'SARS Pin Active', 'Standard Bank Statement Verified'],
      },
      alerts: [
        {
          id: 'alt-1',
          message: 'SARS Tax Clearance pin renewal recommended in 25 days',
          action: 'Renew SARS Clearance',
          link: '/verification',
          severity: 'medium',
        },
      ],
      recommendations: [
        {
          id: 'rec-1',
          message: 'Your double-entry ledger velocity qualifies you for R50,000 SEFA Township Grant',
          action: 'Submit Application',
          link: '/funding',
        },
        {
          id: 'rec-2',
          message: 'Connect with Kazang Value Added Services to earn 4% airtime commission',
          action: 'Connect Kazang',
          link: '/partners',
        },
      ],
      nextAction: {
        message: 'Upload updated 30-day bank statement to boost Trust Score to 800+ (Gold Tier)',
        button: 'Upload Statement Now',
        link: '/verification',
      },
    };
  }

  private getWeekRange(): string {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 7);
    return `${start.toLocaleDateString('en-ZA', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-ZA', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }

  private async getBusinessData(businessId: string): Promise<any> {
    try {
      const res = await fetch(`/api/business/${businessId}`);
      if (res.ok) {
        const json = await res.json();
        const biz = json.business || json;
        return {
          businessName: biz.name || biz.business_name,
          ownerName: biz.owner_name,
          revenue: biz.revenue_monthly,
          trustScore: biz.trust_score,
        };
      }
    } catch {
      // fallback
    }
    return {
      businessName: 'Gugulethu Spaza Traders',
      ownerName: 'Thokozani Nkwanyana',
      revenue: 24500,
      trustScore: 785,
    };
  }
}

export const weeklyHealthReport = new WeeklyHealthReport();

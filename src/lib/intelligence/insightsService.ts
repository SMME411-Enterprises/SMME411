// src/lib/intelligence/insightsService.ts
import { supabase } from '../supabase/client';

export interface ProactiveInsight {
  id: string;
  category: 'tax' | 'compliance' | 'funding' | 'trade' | 'security';
  severity: 'critical' | 'warning' | 'opportunity' | 'info';
  title: string;
  description: string;
  dueDate?: string;
  impactScore?: number;
  actionText: string;
  actionTab: string;
  source: string;
  timestamp: string;
}

export async function fetchBusinessProactiveInsights(businessId: string): Promise<ProactiveInsight[]> {
  try {
    // Attempt fetching real-time insights from Supabase table if populated
    const { data, error } = await supabase
      .from('business_insights')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return data.map((item: any) => ({
        id: item.id || `ins-${Math.random()}`,
        category: item.category || 'compliance',
        severity: item.severity || 'warning',
        title: item.title,
        description: item.description,
        dueDate: item.due_date,
        impactScore: item.impact_score || 85,
        actionText: item.action_text || 'Take Action',
        actionTab: item.action_tab || 'compliance',
        source: item.source || 'CIPC & SARS Registry',
        timestamp: item.created_at || new Date().toISOString()
      }));
    }
  } catch (err) {
    console.warn('Supabase query fallback for business insights:', err);
  }

  // Fallback for when business_insights has no real rows yet (the common
  // case for a new/unestablished business). This used to present specific,
  // fabricated per-business claims with the exact same shape as real
  // Supabase-sourced insights above -- "Your Trust Score (885 PTS)...
  // top 5% of eligible township applicants" and "3 regional spaza traders
  // in Gugulethu are pooling orders" are invented numbers/names, not this
  // business's actual data, with nothing distinguishing them from a real
  // fetched insight. The tax/compliance entries below are kept: they're
  // generic, date-calculated regulatory deadlines genuinely applicable to
  // any SA business, not personalized claims. The funding/trade entries
  // are rewritten to stop claiming specific facts about the viewer's own
  // business that were never actually true.
  const now = new Date();
  const currentMonth = now.toLocaleString('default', { month: 'long' });
  const year = now.getFullYear();

  return [
    {
      id: 'ins-tax-1',
      category: 'tax',
      severity: 'warning',
      title: `SARS EMP201 Monthly Payroll Return (${currentMonth})`,
      description: `EMP201 PAYE/UIF/SDL declaration is due by the 7th of next month. Submit your payroll statement now to prevent a 10% late filing penalty.`,
      dueDate: `07 ${currentMonth} ${year}`,
      impactScore: 90,
      actionText: 'Submit SARS Tax Pin',
      actionTab: 'compliance',
      source: 'SARS eFiling Gateway',
      timestamp: new Date().toISOString()
    },
    {
      id: 'ins-fund-1',
      category: 'funding',
      severity: 'info',
      title: 'SEFA Micro-Finance Grants Available (Up to R250,000)',
      description: 'SEFA offers preferred buyer credits to qualifying township businesses. Check your real Trust Score and compliance status on the Funding tab to see what you qualify for.',
      impactScore: 70,
      actionText: 'Check Funding Eligibility',
      actionTab: 'funding',
      source: 'SEFA Township Economy Portal',
      timestamp: new Date().toISOString()
    },
    {
      id: 'ins-comp-1',
      category: 'compliance',
      severity: 'critical',
      title: 'CIPC Beneficial Ownership Disclosure Annual Notice',
      description: 'CIPC compliance rules require updating directorship & voting share disclosures within 30 days of annual return. Prevent company status suspension.',
      dueDate: `30 days from anniversary`,
      impactScore: 98,
      actionText: 'Verify CIPC Disclosure',
      actionTab: 'compliance',
      source: 'CIPC BizPortal Database',
      timestamp: new Date().toISOString()
    },
    {
      id: 'ins-trade-1',
      category: 'trade',
      severity: 'info',
      title: 'Wholesale Bulk Buying Programs',
      description: 'Pooling stock orders with other local traders can unlock bulk discounts at wholesalers like Metro Cash & Carry. Explore the Marketplace tab to find or start a pool near you.',
      impactScore: 60,
      actionText: 'Explore Wholesale Pools',
      actionTab: 'kazang',
      source: 'Township Wholesale Buying Engine',
      timestamp: new Date().toISOString()
    }
  ];
}

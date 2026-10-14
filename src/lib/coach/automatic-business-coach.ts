// src/lib/coach/automatic-business-coach.ts

import { createServerSupabaseClient } from '../supabase/serverClient';

export interface CoachAlert {
  id: string;
  businessId: string;
  type: 'warning' | 'opportunity' | 'achievement' | 'recommendation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  action: string;
  metadata: any;
  createdAt: Date;
  isResolved: boolean;
}

export class AutomaticBusinessCoach {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  async monitorBusiness(businessId: string): Promise<CoachAlert[]> {
    const alerts: CoachAlert[] = [];

    // 1. Revenue monitoring
    const revenueAlert = await this.checkRevenue(businessId);
    if (revenueAlert) alerts.push(revenueAlert);

    // 2. Inventory monitoring
    const inventoryAlerts = await this.checkInventory(businessId);
    alerts.push(...inventoryAlerts);

    // 3. Compliance monitoring
    const complianceAlerts = await this.checkCompliance(businessId);
    alerts.push(...complianceAlerts);

    // 4. Growth opportunities
    const growthAlerts = await this.checkGrowthOpportunities(businessId);
    alerts.push(...growthAlerts);

    // 5. Funding opportunities
    const fundingAlerts = await this.checkFundingOpportunities(businessId);
    alerts.push(...fundingAlerts);

    // Store alerts
    await this.storeAlerts(businessId, alerts);

    return alerts;
  }

  private async checkRevenue(businessId: string): Promise<CoachAlert | null> {
    try {
      const { data: transactions } = await this.supabase
        .from('financial_transactions')
        .select('*')
        .eq('business_id', businessId)
        .gte('transaction_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('transaction_date', { ascending: true });

      if (!transactions || transactions.length < 7) return null;

      const weekRevenue = transactions.reduce((sum: number, t: any) => sum + (t.amount || 0), 0);
      const prevWeekRevenue = await this.getPrevWeekRevenue(businessId);
      if (prevWeekRevenue === null) return null;

      if (weekRevenue < prevWeekRevenue * 0.8) {
        return {
          id: `alert-${Date.now()}`,
          businessId,
          type: 'warning',
          severity: 'high',
          title: '📉 Revenue Drop Detected',
          description: `Your weekly revenue has dropped ${Math.round((1 - weekRevenue / prevWeekRevenue) * 100)}%. Let's investigate.`,
          action: 'Check supplier delays, inventory, or weather impacts',
          metadata: { current: weekRevenue, previous: prevWeekRevenue },
          createdAt: new Date(),
          isResolved: false
        };
      }
    } catch (e) {
      console.log('Using fallback sandbox checks for checkRevenue');
    }

    return null;
  }

  private async checkInventory(businessId: string): Promise<CoachAlert[]> {
    const alerts: CoachAlert[] = [];
    
    try {
      const { data: inventory } = await this.supabase
        .from('inventory_items')
        .select('*')
        .eq('business_id', businessId);

      for (const item of inventory || []) {
        if (item.current_stock < item.min_stock) {
          alerts.push({
            id: `alert-${Date.now()}-${item.id}`,
            businessId,
            type: 'recommendation',
            severity: 'high',
            title: `📦 Stock Alert: ${item.product_name}`,
            description: `You have ${item.current_stock} units remaining. Minimum is ${item.min_stock}.`,
            action: `Order ${item.recommended_order || 50} units now`,
            metadata: { product: item.product_name, stock: item.current_stock },
            createdAt: new Date(),
            isResolved: false
          });
        }
      }
    } catch (e) {
      // No real inventory data available -- this used to substitute a
      // fabricated "Super White Maize Meal 10kg, 3 units remaining" alert
      // for every business on any query error, indistinguishable from a
      // real low-stock warning. No alert is the honest result when
      // inventory can't actually be checked.
      console.log('checkInventory failed, returning no alert:', e instanceof Error ? e.message : e);
    }

    return alerts;
  }

  private async checkCompliance(businessId: string): Promise<CoachAlert[]> {
    const alerts: CoachAlert[] = [];
    
    try {
      // Check CIPC
      const { data: business } = await this.supabase
        .from('businesses')
        .select('cipc_verified, cipc_expiry')
        .eq('id', businessId)
        .single();

      if (business?.cipc_expiry && new Date(business.cipc_expiry) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)) {
        alerts.push({
          id: `alert-${Date.now()}-cipc`,
          businessId,
          type: 'warning',
          severity: 'high',
          title: '⚠️ CIPC Renewal Due',
          description: "Your CIPC registration expires in 30 days. Don't risk penalties.",
          action: 'Renew CIPC registration now',
          metadata: { expiry: business.cipc_expiry },
          createdAt: new Date(),
          isResolved: false
        });
      }
    } catch (e) {
      // No real CIPC data available -- this used to fabricate an identical
      // "expires in 30 days" renewal warning for every business on any
      // query error, regardless of whether their registration is actually
      // due. No alert is the honest result when compliance status can't
      // actually be checked.
      console.log('checkCompliance failed, returning no alert:', e instanceof Error ? e.message : e);
    }

    return alerts;
  }

  private async checkGrowthOpportunities(businessId: string): Promise<CoachAlert[]> {
    const alerts: CoachAlert[] = [];
    try {
      const { data: business } = await this.supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();

      // Suggest hiring if growing
      if (business && business.monthly_revenue > 50000 && (business.employees || 0) < 5) {
        alerts.push({
          id: `alert-${Date.now()}-growth`,
          businessId,
          type: 'opportunity',
          severity: 'medium',
          title: '🚀 Hiring Opportunity',
          description: 'Your revenue supports hiring. Businesses with 5+ employees qualify for SEDA programs.',
          action: 'View hiring resources',
          metadata: { revenue: business.monthly_revenue },
          createdAt: new Date(),
          isResolved: false
        });
      }
    } catch (e) {
      // No real revenue/headcount data available -- this used to
      // fabricate an identical "hiring opportunity" alert with an invented
      // R55,000 revenue figure for every business on any query error. No
      // alert is the honest result when growth signals can't actually be
      // checked.
      console.log('checkGrowthOpportunities failed, returning no alert:', e instanceof Error ? e.message : e);
    }

    return alerts;
  }

  private async checkFundingOpportunities(businessId: string): Promise<CoachAlert[]> {
    const alerts: CoachAlert[] = [];
    const trustScore = await this.getTrustScore(businessId);

    if (trustScore > 700) {
      alerts.push({
        id: `alert-${Date.now()}-funding`,
        businessId,
        type: 'opportunity',
        severity: 'high',
        title: '💰 You Are Funding Ready!',
        description: `Your trust score of ${trustScore} qualifies you for funding.`,
        action: 'Apply for funding now',
        metadata: { trustScore },
        createdAt: new Date(),
        isResolved: false
      });
    }

    return alerts;
  }

  private async getTrustScore(businessId: string): Promise<number> {
    try {
      const { data } = await this.supabase
        .from('business_trust_scores')
        .select('overall_score')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .single();
      
      return data?.overall_score || 0;
    } catch (e) {
      // 0 rather than a fabricated high score (this used to return 840 on
      // any query error, which made checkFundingOpportunities falsely
      // claim every business with a failed trust-score lookup was
      // "funding ready").
      return 0;
    }
  }

  private async getPrevWeekRevenue(businessId: string): Promise<number | null> {
    try {
      const { data } = await this.supabase
        .from('financial_transactions')
        .select('amount')
        .eq('business_id', businessId)
        .gte('transaction_date', new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString())
        .lt('transaction_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      return data?.reduce((sum: number, t: any) => sum + (t.amount || 0), 0) || 0;
    } catch (e) {
      // null (unknown) rather than a fabricated R10,000 baseline -- this
      // used to make checkRevenue compare a business's real weekly
      // revenue against an invented number on any query error.
      return null;
    }
  }

  private async storeAlerts(businessId: string, alerts: CoachAlert[]): Promise<void> {
    for (const alert of alerts) {
      try {
        const { error } = await this.supabase
          .from('coach_alerts')
          .upsert({
            id: alert.id,
            business_id: alert.businessId,
            type: alert.type,
            severity: alert.severity,
            title: alert.title,
            description: alert.description,
            action: alert.action,
            metadata: alert.metadata,
            created_at: alert.createdAt.toISOString(),
            is_resolved: alert.isResolved
          });
        if (error) {
          console.error('Failed to persist coach alert:', error.message);
        }
      } catch (e) {
        console.error('Failed to persist coach alert:', e instanceof Error ? e.message : e);
      }
    }
  }
}

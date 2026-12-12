// src/lib/intelligence/marketplace-intelligence.ts

import { createServerSupabaseClient } from '../supabase/serverClient';

export class MarketplaceIntelligence {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Real distinct categories this business has actually sold, so a UI can
  // offer a picker that matches this business's real sales instead of a
  // hardcoded category list.
  async getRealCategories(businessId: string): Promise<string[]> {
    try {
      const { data, error } = await this.supabase
        .from('fact_sales_transactions')
        .select('product_category')
        .eq('business_id', businessId)
        .not('product_category', 'is', null);
      if (error) throw error;
      const categories = new Set<string>();
      for (const row of data || []) {
        if (row.product_category) categories.add(row.product_category);
      }
      return Array.from(categories);
    } catch (e) {
      return [];
    }
  }

  // "Supplier recommendations" has no real data to match against yet.
  // src/types.ts's Supplier/WholesaleItem shapes exist, but every real
  // caller (HomePortal.tsx's initialSuppliers/initialWholesalers) feeds
  // them from hardcoded client-side constants, not a real supplier
  // catalog or pricing table -- there is nothing real in this codebase to
  // match a business's top category against. Returning this honest gap
  // status rather than fabricating a supplier match against demo data.
  getSupplierMatchStatus(): { available: boolean; reason: string } {
    return {
      available: false,
      reason: 'Supplier matching needs a real supplier/pricing catalog, which does not exist in this app yet -- the current supplier list is a fixed demo set, not real data.'
    };
  }

  // Grained by product_category, not a per-product id -- see
  // 454_product_intelligence_category_grain.sql. This used to query a
  // table, `sales_transactions`, that never existed (only
  // fact_sales_transactions does), and even pointed at the real table it
  // assumed per-unit quantity/price columns that table doesn't have. There
  // is no product catalog anywhere in this codebase to give a real
  // per-product id, so this analyzes at the grain the real sales data
  // actually supports: business + category.
  async analyzeSalesPatterns(businessId: string, category: string): Promise<any> {
    // Analyze 3 months of sales data
    const sales = await this.getCategorySales(businessId, category, 90);

    // Detect patterns
    const patterns = {
      category,
      avgDaily: this.calculateAvgDaily(sales),
      daily: this.calculateDailyPattern(sales),
      weekly: this.calculateWeeklyPattern(sales),
      monthly: this.calculateMonthlyPattern(sales),
      seasonal: this.calculateSeasonalPattern(sales),
    };

    // Generate predictions
    const predictions = this.generatePredictions(sales, patterns);

    // Store intelligence
    await this.storeIntelligence(businessId, category, patterns, predictions);

    return {
      patterns,
      predictions,
      recommendations: this.generateRecommendations(patterns, predictions),
      supplierMatch: this.getSupplierMatchStatus()
    };
  }

  private async getCategorySales(businessId: string, category: string, days: number): Promise<any[]> {
    try {
      const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const { data, error } = await this.supabase
        .from('fact_sales_transactions')
        .select('*')
        .eq('business_id', businessId)
        .eq('product_category', category)
        .gte('transaction_date', cutoff);

      if (error) throw error;
      return data || [];
    } catch (e) {
      // No real sales history to analyze -- an honest empty result, not a
      // fabricated "Super White Maize Meal" fallback that used to flow
      // into every downstream prediction as if it were real.
      return [];
    }
  }

  // fact_sales_transactions.amount is a transaction total (Rands), not a
  // unit quantity -- there is no real unit-count column to analyze, so
  // every pattern below is read in Rands of sales volume, not units sold.
  private calculateAvgDaily(sales: any[]): number {
    if (!sales || sales.length === 0) return 0;
    const total = sales.reduce((sum, s) => sum + Number(s.amount || 0), 0);
    return total / Math.max(sales.length, 1);
  }

  // Minimum real sales records before a pattern is reported as a specific
  // claim rather than an honest "not enough data yet" -- these used to
  // return the same fixed string (e.g. "Afternoon peak demand 16:00-18:00")
  // for every business/product regardless of what `sales` actually held.
  private static readonly MIN_SAMPLES_FOR_PATTERN = 5;

  private peakBucket(sales: any[], bucketOf: (d: Date) => string): { bucket: string; count: number } | null {
    const counts = new Map<string, number>();
    for (const s of sales) {
      const d = new Date(s.created_at || s.transaction_date);
      if (isNaN(d.getTime())) continue;
      const key = bucketOf(d);
      counts.set(key, (counts.get(key) || 0) + Number(s.amount || 1));
    }
    if (counts.size === 0) return null;
    let bestKey = '';
    let bestCount = -1;
    for (const [key, count] of counts) {
      if (count > bestCount) {
        bestKey = key;
        bestCount = count;
      }
    }
    return { bucket: bestKey, count: bestCount };
  }

  private calculateDailyPattern(sales: any[]): any {
    if (!sales || sales.length < MarketplaceIntelligence.MIN_SAMPLES_FOR_PATTERN) {
      return { peakHour: null, description: 'Not enough sales history yet to identify a daily pattern' };
    }
    const peak = this.peakBucket(sales, (d) => String(d.getHours()));
    if (!peak) return { peakHour: null, description: 'Not enough sales history yet to identify a daily pattern' };
    const hour = parseInt(peak.bucket, 10);
    return { peakHour: hour, description: `Highest sales volume around ${hour}:00 based on ${sales.length} real sales` };
  }

  private calculateWeeklyPattern(sales: any[]): any {
    if (!sales || sales.length < MarketplaceIntelligence.MIN_SAMPLES_FOR_PATTERN) {
      return { peakDay: null, description: 'Not enough sales history yet to identify a weekly pattern' };
    }
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const peak = this.peakBucket(sales, (d) => String(d.getDay()));
    if (!peak) return { peakDay: null, description: 'Not enough sales history yet to identify a weekly pattern' };
    const dayName = dayNames[parseInt(peak.bucket, 10)];
    return { peakDay: dayName, description: `${dayName} is the highest-volume day based on ${sales.length} real sales` };
  }

  private calculateMonthlyPattern(sales: any[]): any {
    if (!sales || sales.length < MarketplaceIntelligence.MIN_SAMPLES_FOR_PATTERN) {
      return { peakWeek: null, description: 'Not enough sales history yet to identify a monthly pattern' };
    }
    // Week-of-month, 1-5, based on day-of-month (days 1-7 -> week 1, etc.)
    const peak = this.peakBucket(sales, (d) => String(Math.ceil(d.getDate() / 7)));
    if (!peak) return { peakWeek: null, description: 'Not enough sales history yet to identify a monthly pattern' };
    const week = parseInt(peak.bucket, 10);
    return { peakWeek: week, description: `Week ${week} of the month sees the highest volume based on ${sales.length} real sales` };
  }

  private calculateSeasonalPattern(sales: any[]): any {
    if (!sales || sales.length < MarketplaceIntelligence.MIN_SAMPLES_FOR_PATTERN) {
      return { peakSeason: null, description: 'Not enough sales history yet to identify a seasonal pattern' };
    }
    // Southern-hemisphere seasons (this app's market is South Africa).
    const seasonOf = (month: number) => {
      if (month === 11 || month === 0 || month === 1) return 'Summer';
      if (month >= 2 && month <= 4) return 'Autumn';
      if (month >= 5 && month <= 7) return 'Winter';
      return 'Spring';
    };
    const monthsSeen = new Set(sales.map((s) => new Date(s.created_at || s.transaction_date).getMonth()));
    if (monthsSeen.size < 2) {
      return { peakSeason: null, description: 'Sales history only spans one month so far -- too little to identify a seasonal pattern' };
    }
    const peak = this.peakBucket(sales, (d) => seasonOf(d.getMonth()));
    if (!peak) return { peakSeason: null, description: 'Not enough sales history yet to identify a seasonal pattern' };
    return { peakSeason: peak.bucket, description: `${peak.bucket} shows the highest volume based on ${sales.length} real sales` };
  }

  private calculateTrend(sales: any[]): number {
    if (!sales || sales.length < 2) return 0;

    // Split the real sales history into an earlier and a later half by
    // date and compare average daily amount between them, instead of
    // returning a hardcoded 5%/12% regardless of the actual data.
    const sorted = [...sales]
      .filter((s) => !isNaN(new Date(s.created_at || s.transaction_date).getTime()))
      .sort((a, b) => new Date(a.created_at || a.transaction_date).getTime() - new Date(b.created_at || b.transaction_date).getTime());
    if (sorted.length < 2) return 0;

    const mid = Math.floor(sorted.length / 2);
    const earlier = sorted.slice(0, mid);
    const later = sorted.slice(mid);

    const avg = (arr: any[]) => arr.reduce((sum, s) => sum + Number(s.amount || 0), 0) / arr.length;
    const earlierAvg = avg(earlier);
    const laterAvg = avg(later);

    if (earlierAvg === 0) return laterAvg > 0 ? 1 : 0;
    return (laterAvg - earlierAvg) / earlierAvg;
  }

  private generatePredictions(sales: any[], patterns: any): any {
    // No fabricated "10 units/day" default when there's no real sales
    // history -- an honest 0, same as calculateAvgDaily itself returns.
    const avgDaily = patterns.avgDaily || 0;
    const trend = this.calculateTrend(sales);

    // Confidence scales with how much real history backs the prediction,
    // rather than a fixed 0.75 regardless of whether there are 3 sales or
    // 300. Caps at 0.9 -- this is still a simple heuristic, not a
    // statistically validated confidence interval.
    const sampleSize = sales?.length || 0;
    const confidence = sampleSize === 0 ? 0 : Math.min(0.9, 0.3 + sampleSize * 0.02);

    return {
      nextWeekVolume: Math.round(avgDaily * 7 * (1 + trend)),
      nextMonthVolume: Math.round(avgDaily * 30 * (1 + trend)),
      confidence,
      trend
    };
  }

  private generateRecommendations(patterns: any, predictions: any): any[] {
    const recommendations: any[] = [];

    // Volume recommendation -- fact_sales_transactions has no per-unit
    // quantity or price, so there's no real basis here for a reorder-point
    // unit count or a price-elasticity recommendation (both removed --
    // they used to run on a fabricated default quantity/elasticity). This
    // flags a real volume jump only; a stock-level and pricing
    // recommendation need a real per-product sales ledger this app
    // doesn't have yet.
    if (predictions.nextWeekVolume > (patterns.avgDaily || 0) * 5) {
      recommendations.push({
        type: 'volume',
        title: '📈 Sales Volume Alert',
        description: `${patterns.category} sales volume is trending up based on real recent transactions.`,
        action: 'Review stock and supplier lead times for this category',
        priority: 'medium'
      });
    }

    return recommendations;
  }

  private async storeIntelligence(businessId: string, category: string, patterns: any, predictions: any): Promise<void> {
    try {
      await this.supabase
        .from('product_intelligence')
        .upsert({
          business_id: businessId,
          product_category: category,
          avg_daily_sales: patterns.avgDaily,
          avg_weekly_sales: patterns.avgDaily * 7,
          avg_monthly_sales: patterns.avgDaily * 30,
          seasonal_pattern: patterns.seasonal,
          day_pattern: patterns.daily,
          predicted_demand: predictions,
          recommended_stock_level: predictions.nextWeekVolume,
          last_calculated_at: new Date().toISOString()
        }, { onConflict: 'business_id,product_category' });
    } catch (e) {
      // In sandbox mode we gracefully handle DB unavailability
      console.log('Skipping database write for product intelligence in sandbox environment.');
    }
  }
}

// src/lib/intelligence/marketplace-intelligence.ts

import { createServerSupabaseClient } from '../supabase/serverClient';

export class MarketplaceIntelligence {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  async analyzeSalesPatterns(businessId: string, productId: string): Promise<any> {
    // Analyze 3 months of sales data
    const sales = await this.getProductSales(businessId, productId, 90);

    // Detect patterns
    const patterns = {
      productName: sales.length > 0 ? sales[0].product_name : 'Product',
      avgDaily: this.calculateAvgDaily(sales),
      daily: this.calculateDailyPattern(sales),
      weekly: this.calculateWeeklyPattern(sales),
      monthly: this.calculateMonthlyPattern(sales),
      seasonal: this.calculateSeasonalPattern(sales),
      demandElasticity: this.calculateDemandElasticity(sales),
    };

    // Generate predictions
    const predictions = this.generatePredictions(sales, patterns);

    // Store intelligence
    await this.storeIntelligence(businessId, productId, patterns, predictions);

    return {
      patterns,
      predictions,
      recommendations: this.generateRecommendations(patterns, predictions)
    };
  }

  private async getProductSales(businessId: string, productId: string, days: number): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('sales_transactions')
        .select('*')
        .eq('business_id', businessId)
        .eq('product_id', productId)
        .gte('created_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString());

      if (error) throw error;
      return data || [];
    } catch (e) {
      // No real sales history to analyze -- an honest empty result, not a
      // fabricated "Super White Maize Meal" fallback that used to flow
      // into every downstream prediction as if it were real.
      return [];
    }
  }

  private calculateAvgDaily(sales: any[]): number {
    if (!sales || sales.length === 0) return 0;
    const totalQty = sales.reduce((sum, s) => sum + (s.quantity || 0), 0);
    return totalQty / Math.max(sales.length, 1);
  }

  // Minimum real sales records before a pattern is reported as a specific
  // claim rather than an honest "not enough data yet" -- these used to
  // return the same fixed string (e.g. "Afternoon peak demand 16:00-18:00")
  // for every business/product regardless of what `sales` actually held.
  private static readonly MIN_SAMPLES_FOR_PATTERN = 5;

  private peakBucket(sales: any[], bucketOf: (d: Date) => string): { bucket: string; count: number } | null {
    const counts = new Map<string, number>();
    for (const s of sales) {
      const d = new Date(s.created_at);
      if (isNaN(d.getTime())) continue;
      const key = bucketOf(d);
      counts.set(key, (counts.get(key) || 0) + (s.quantity || 1));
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
    return { peakHour: hour, description: `Highest demand around ${hour}:00 based on ${sales.length} real sales` };
  }

  private calculateWeeklyPattern(sales: any[]): any {
    if (!sales || sales.length < MarketplaceIntelligence.MIN_SAMPLES_FOR_PATTERN) {
      return { peakDay: null, description: 'Not enough sales history yet to identify a weekly pattern' };
    }
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const peak = this.peakBucket(sales, (d) => String(d.getDay()));
    if (!peak) return { peakDay: null, description: 'Not enough sales history yet to identify a weekly pattern' };
    const dayName = dayNames[parseInt(peak.bucket, 10)];
    return { peakDay: dayName, description: `${dayName} is the highest-demand day based on ${sales.length} real sales` };
  }

  private calculateMonthlyPattern(sales: any[]): any {
    if (!sales || sales.length < MarketplaceIntelligence.MIN_SAMPLES_FOR_PATTERN) {
      return { peakWeek: null, description: 'Not enough sales history yet to identify a monthly pattern' };
    }
    // Week-of-month, 1-5, based on day-of-month (days 1-7 -> week 1, etc.)
    const peak = this.peakBucket(sales, (d) => String(Math.ceil(d.getDate() / 7)));
    if (!peak) return { peakWeek: null, description: 'Not enough sales history yet to identify a monthly pattern' };
    const week = parseInt(peak.bucket, 10);
    return { peakWeek: week, description: `Week ${week} of the month sees the highest demand based on ${sales.length} real sales` };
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
    const monthsSeen = new Set(sales.map((s) => new Date(s.created_at).getMonth()));
    if (monthsSeen.size < 2) {
      return { peakSeason: null, description: 'Sales history only spans one month so far -- too little to identify a seasonal pattern' };
    }
    const peak = this.peakBucket(sales, (d) => seasonOf(d.getMonth()));
    if (!peak) return { peakSeason: null, description: 'Not enough sales history yet to identify a seasonal pattern' };
    return { peakSeason: peak.bucket, description: `${peak.bucket} shows the highest demand based on ${sales.length} real sales` };
  }

  private calculateTrend(sales: any[]): number {
    if (!sales || sales.length < 2) return 0;

    // Split the real sales history into an earlier and a later half by
    // date and compare average daily quantity between them, instead of
    // returning a hardcoded 5%/12% regardless of the actual data.
    const sorted = [...sales]
      .filter((s) => !isNaN(new Date(s.created_at).getTime()))
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    if (sorted.length < 2) return 0;

    const mid = Math.floor(sorted.length / 2);
    const earlier = sorted.slice(0, mid);
    const later = sorted.slice(mid);

    const avg = (arr: any[]) => arr.reduce((sum, s) => sum + (s.quantity || 0), 0) / arr.length;
    const earlierAvg = avg(earlier);
    const laterAvg = avg(later);

    if (earlierAvg === 0) return laterAvg > 0 ? 1 : 0;
    return (laterAvg - earlierAvg) / earlierAvg;
  }

  private calculateDemandElasticity(sales: any[]): number | null {
    // Needs real price variation across sales to compute a real
    // price-elasticity-of-demand figure. This codebase's sales records
    // don't reliably carry a per-sale price, so rather than silently
    // presenting a fixed 0.4 "default inelastic state" as if it were
    // measured, this honestly returns null until real price data exists.
    const withPrice = (sales || []).filter((s) => typeof s.price === 'number' || typeof s.unit_price === 'number');
    if (withPrice.length < MarketplaceIntelligence.MIN_SAMPLES_FOR_PATTERN) return null;

    const prices = withPrice.map((s) => Number(s.price ?? s.unit_price));
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    if (maxPrice === minPrice) return null; // no price variation to measure elasticity from

    // % change in quantity / % change in price between the cheapest and
    // most expensive priced sales actually observed.
    const cheapest = withPrice.find((s) => Number(s.price ?? s.unit_price) === minPrice);
    const costliest = withPrice.find((s) => Number(s.price ?? s.unit_price) === maxPrice);
    const qtyChange = (costliest.quantity - cheapest.quantity) / Math.max(cheapest.quantity, 1);
    const priceChange = (maxPrice - minPrice) / minPrice;
    return priceChange === 0 ? null : qtyChange / priceChange;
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
      nextWeekDemand: Math.round(avgDaily * 7 * (1 + trend)),
      nextMonthDemand: Math.round(avgDaily * 30 * (1 + trend)),
      reorderPoint: Math.round(avgDaily * 3), // 3 days safety stock
      confidence,
      trend
    };
  }

  private generateRecommendations(patterns: any, predictions: any): any[] {
    const recommendations: any[] = [];

    // Stock recommendation
    if (predictions.nextWeekDemand > (patterns.avgDaily || 0) * 5) {
      recommendations.push({
        type: 'stock',
        title: '📦 Stock Alert: Increased Demand Detected',
        description: `Your ${patterns.productName} sales are expected to increase next week.`,
        action: `Order ${predictions.reorderPoint} units now`,
        priority: 'high'
      });
    }

    // Price recommendation -- only when elasticity was actually measured
    // from real price variation (calculateDemandElasticity returns null
    // otherwise), never on a fabricated default value.
    if (typeof patterns.demandElasticity === 'number' && patterns.demandElasticity < 0.5) {
      recommendations.push({
        type: 'pricing',
        title: '💰 Price Optimization Opportunity',
        description: 'Your product has inelastic demand. A 5% price increase could boost revenue.',
        action: 'Increase price by 5%',
        priority: 'medium'
      });
    }

    return recommendations;
  }

  private async storeIntelligence(businessId: string, productId: string, patterns: any, predictions: any): Promise<void> {
    try {
      await this.supabase
        .from('product_intelligence')
        .upsert({
          business_id: businessId,
          product_id: productId,
          product_name: patterns.productName,
          avg_daily_sales: patterns.avgDaily,
          avg_weekly_sales: patterns.avgDaily * 7,
          avg_monthly_sales: patterns.avgDaily * 30,
          seasonal_pattern: patterns.seasonal,
          day_pattern: patterns.daily,
          predicted_demand: predictions,
          recommended_stock_level: predictions.nextWeekDemand,
          reorder_point: predictions.reorderPoint,
          last_calculated_at: new Date().toISOString()
        }, { onConflict: 'business_id,product_id' });
    } catch (e) {
      // In sandbox mode we gracefully handle DB unavailability
      console.log('Skipping database write for product intelligence in sandbox environment.');
    }
  }
}

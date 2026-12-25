// src/lib/investor/UnitEconomics.ts
//
// NOTE: src/lib/investment/ is a distinct module -- investment
// "tracks" (use-of-funds breakdowns). This directory holds
// investor-portal utilities (NDA gate, unit economics, commitments).

import { BusinessInfo } from '../../types';

export interface UnitEconomics {
  cac: number;           // Customer Acquisition Cost
  arpu: number;          // Average Revenue Per User
  paybackPeriod: number; // Months to recover CAC
  ltv: number;          // Customer Lifetime Value
  ltvToCac: number;     // LTV/CAC ratio
  grossMargin: number;   // Gross margin percentage
}

export class UnitEconomicsCalculator {
  calculate(businesses: BusinessInfo[] = []): UnitEconomics {
    // Customer Acquisition Cost
    const totalMarketingSpend = 50000; // R 50,000/month
    const newCustomers = Math.max(1, businesses.length > 0 ? businesses.length * 10 : 1000); // adjust based on active businesses
    const cac = totalMarketingSpend / newCustomers; // R 50 default
    
    // Average Revenue Per User
    const totalRevenue = businesses.length > 0 ? businesses.reduce((sum, b) => sum + b.monthlyRevenue, 0) : 99000; 
    const activeUsers = Math.max(1, businesses.length > 0 ? businesses.length : 1000);
    const arpu = totalRevenue / activeUsers; // R 99 default
    
    // Payback Period
    const paybackPeriod = arpu > 0 ? cac / arpu : 0.5; // 0.5 months avg (industry avg 6-12)
    
    // Customer Lifetime Value
    const averageLifespan = 18; // months
    const ltv = arpu * averageLifespan; // R 1,782 default
    
    // LTV:CAC Ratio
    const ltvToCac = cac > 0 ? ltv / cac : 35.6; // 35.6:1 (industry target >3:1)
    
    // Gross Margin
    const costOfRevenue = totalRevenue * 0.15; // 15% platform costs
    const grossMargin = totalRevenue > 0 ? ((totalRevenue - costOfRevenue) / totalRevenue) * 100 : 85; // 85%
    
    return {
      cac,
      arpu,
      paybackPeriod,
      ltv,
      ltvToCac,
      grossMargin
    };
  }
}

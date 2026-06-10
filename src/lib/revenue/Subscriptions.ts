export interface ProjectionPeriod {
  users?: number;
  revenue: number;
  applications?: number;
  transactions?: number;
  eligible?: number;
}

export interface Projection {
  year1: ProjectionPeriod;
  year3: ProjectionPeriod;
  year5: ProjectionPeriod;
}

export class SubscriptionRevenue {
  public readonly MONTHLY_PRICE = 199;
  public readonly ANNUAL_PRICE = 1990;
  public readonly CONVERSION_RATE = 0.15; // 15% of Tier 1 convert

  /**
   * Calculates monthly recurring revenue based on current active Tier 1 users
   * @param activeTier1Users Number of Tier 1 (Free) users
   */
  public async calculateMonthlyRevenue(activeTier1Users: number): Promise<number> {
    const convertedUsers = activeTier1Users * this.CONVERSION_RATE;
    const monthlyRevenue = (convertedUsers * 0.7) * this.MONTHLY_PRICE; // 70% choose monthly
    const annualRevenue = (convertedUsers * 0.3) * (this.ANNUAL_PRICE / 12); // 30% choose annual
    
    return monthlyRevenue + annualRevenue;
  }

  /**
   * Estimates Year 1, Year 3, and Year 5 customer acquisition milestones
   */
  public async calculateProjectedRevenue(): Promise<Projection> {
    return {
      year1: { users: 500, revenue: 500 * this.MONTHLY_PRICE * 12 },
      year3: { users: 2000, revenue: 2000 * this.MONTHLY_PRICE * 12 },
      year5: { users: 10000, revenue: 10000 * this.MONTHLY_PRICE * 12 }
    };
  }
}

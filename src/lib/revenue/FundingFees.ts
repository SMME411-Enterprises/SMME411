import { Projection } from './Subscriptions';

export class FundingRevenue {
  public readonly COMMISSION_RATES = {
    small: { max: 50000, rate: 0.05 },
    medium: { max: 250000, rate: 0.03 },
    large: { max: Infinity, rate: 0.02 }
  };

  /**
   * Calculates monthly commission revenue based on active businesses
   * @param activeBusinesses Number of registered traders
   */
  public async calculateMonthlyRevenue(activeBusinesses: number): Promise<number> {
    // Assumptions:
    // - 10% of active businesses obtain funding monthly
    // - Average loan amount: R 75,000
    // - Average overall commission: 3.5% (approx average of small & medium)
    
    const applicants = activeBusinesses * 0.10;
    const averageLoan = 75000;
    const averageCommission = 0.035;
    
    return applicants * averageLoan * averageCommission;
  }

  /**
   * Projects loan faciliation volume and revenue
   */
  public async calculateProjectedRevenue(): Promise<Projection> {
    const averageLoan = 75000;
    const averageCommission = 0.035;
    return {
      year1: { applications: 500, revenue: 500 * averageLoan * averageCommission },
      year3: { applications: 2000, revenue: 2000 * averageLoan * averageCommission },
      year5: { applications: 10000, revenue: 10000 * averageLoan * averageCommission }
    };
  }
}

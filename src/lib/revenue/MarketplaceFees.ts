import { Projection } from './Subscriptions';

export class MarketplaceRevenue {
  public readonly COMMISSION_RATES = {
    new: 0.05,
    standard: 0.08,
    premium: 0.10
  };

  /**
   * Calculates monthly commission from bulk marketplace sales
   * @param activeBusinesses Number of active Spaza/SMME buyers
   */
  public async calculateMonthlyRevenue(activeBusinesses: number): Promise<number> {
    // Assumptions:
    // - 40% of active businesses make wholesale purchases on the marketplace monthly
    // - Average monthly purchase: R 2,500
    // - Average commission rate: 7%
    
    const purchasingBusinesses = activeBusinesses * 0.40;
    const averagePurchase = 2500;
    const averageCommission = 0.07;
    
    return purchasingBusinesses * averagePurchase * averageCommission;
  }

  /**
   * Projects transaction-based marketplace revenue
   */
  public async calculateProjectedRevenue(): Promise<Projection> {
    const averagePurchase = 2500;
    const averageCommission = 0.07;
    return {
      year1: { transactions: 5000, revenue: 5000 * averagePurchase * averageCommission },
      year3: { transactions: 25000, revenue: 25000 * averagePurchase * averageCommission },
      year5: { transactions: 125000, revenue: 125000 * averagePurchase * averageCommission }
    };
  }
}

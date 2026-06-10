import { Projection } from './Subscriptions';

export class CertificationRevenue {
  public readonly PRICE = 499;
  public readonly CONVERSION_RATE = 0.25; // 25% of eligible businesses purchase

  /**
   * Calculates annual certification issuance revenue
   * @param eligibleBusinesses Number of premium retailers with Trust Score > 600
   */
  public async calculateAnnualRevenue(eligibleBusinesses: number): Promise<number> {
    const purchasers = eligibleBusinesses * this.CONVERSION_RATE;
    return purchasers * this.PRICE;
  }

  /**
   * Projects annual certificate sales over 5 years
   */
  public async calculateProjectedRevenue(): Promise<Projection> {
    return {
      year1: { eligible: 500, revenue: 500 * this.CONVERSION_RATE * this.PRICE },
      year3: { eligible: 5000, revenue: 5000 * this.CONVERSION_RATE * this.PRICE },
      year5: { eligible: 25000, revenue: 25000 * this.CONVERSION_RATE * this.PRICE }
    };
  }
}

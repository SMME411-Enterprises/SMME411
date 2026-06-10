export class MunicipalityRevenue {
  public readonly PRICING = {
    small: 50000,
    medium: 100000,
    large: 200000
  };

  /**
   * Calculates overall annual business-to-government revenue
   * @param smallCount Number of small municipalities engaged
   * @param mediumCount Number of medium municipalities engaged
   * @param largeCount Number of large metropolitan councils engaged
   */
  public async calculateAnnualRevenue(
    smallCount: number = 25,
    mediumCount: number = 15,
    largeCount: number = 10
  ): Promise<number> {
    return (smallCount * this.PRICING.small) +
           (mediumCount * this.PRICING.medium) +
           (largeCount * this.PRICING.large);
  }
}

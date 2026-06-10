export class InvestorIntelligenceRevenue {
  public readonly MONTHLY_PRICE = 5000;
  public readonly ANNUAL_PRICE = 50000;

  /**
   * Calculates annual recurring B2B data licensing revenue
   * @param subscriberCount Estimated active institutional subscribers
   */
  public async calculateAnnualRevenue(subscriberCount: number = 40): Promise<number> {
    const annualSubscribers = subscriberCount * 0.7; // 70% select annual prepay
    const monthlySubscribers = subscriberCount * 0.3; // 30% pay monthly
    
    return (annualSubscribers * this.ANNUAL_PRICE) +
           (monthlySubscribers * this.MONTHLY_PRICE * 12);
  }
}

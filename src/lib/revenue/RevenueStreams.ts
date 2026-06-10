// src/lib/revenue/RevenueStreams.ts

export interface RevenueStream {
  name: string;
  type: 'subscription' | 'commission' | 'license' | 'certification' | 'data';
  pricing: {
    base: number;
    tiered?: { min: number; max: number; rate: number }[];
  };
  projection: {
    year1: number;
    year3: number;
    year5: number;
  };
}

export class RevenueStrategy {
  
  getRevenueLayers(): RevenueStream[] {
    return [
      {
        name: 'Business Subscription',
        type: 'subscription',
        pricing: { 
          base: 99, 
          tiered: [
            { min: 0, max: 100, rate: 99 },
            { min: 100, max: 500, rate: 79 },
            { min: 500, max: 1000, rate: 59 }
          ]
        },
        projection: { year1: 500000, year3: 2000000, year5: 5000000 }
      },
      {
        name: 'Funding Success Fee',
        type: 'commission',
        pricing: { base: 500 }, // R 500 per successful funding
        projection: { year1: 250000, year3: 1000000, year5: 2500000 }
      },
      {
        name: 'Supplier Marketplace Commission',
        type: 'commission',
        pricing: { 
          base: 0.05, 
          tiered: [ // 5% commission
            { min: 0, max: 10000, rate: 0.05 },
            { min: 10000, max: 100000, rate: 0.03 },
            { min: 100000, max: 1000000, rate: 0.02 }
          ]
        },
        projection: { year1: 100000, year3: 500000, year5: 2000000 }
      },
      {
        name: 'Municipality License',
        type: 'license',
        pricing: { base: 50000 }, // R 50k/year per municipality
        projection: { year1: 500000, year3: 2000000, year5: 5000000 }
      },
      {
        name: 'Investor Intelligence',
        type: 'data',
        pricing: { 
          base: 5000, 
          tiered: [ // R 5k/month
            { min: 0, max: 10, rate: 5000 },
            { min: 10, max: 50, rate: 3000 },
            { min: 50, max: 100, rate: 2000 }
          ]
        },
        projection: { year1: 300000, year3: 1000000, year5: 2000000 }
      },
      {
        name: 'Trust Certification',
        type: 'certification',
        pricing: { base: 499 }, // R 499/year
        projection: { year1: 100000, year3: 500000, year5: 1000000 }
      }
    ];
  }
  
  async calculateProjectedRevenue(year: number): Promise<number> {
    const layers = this.getRevenueLayers();
    const key = `year${year}` as 'year1' | 'year3' | 'year5';
    const total = layers.reduce((sum, layer) => {
      const val = layer.projection[key];
      return sum + (val || 0);
    }, 0);
    return total;
  }
}
export const revenueStrategy = new RevenueStrategy();

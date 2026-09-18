// src/lib/network/discovery-engine.ts

export interface BusinessConnection {
  name: string;
  match?: number;
  products?: string[];
  location?: string;
  trustScore?: number;
}

export interface Connections {
  suppliers: BusinessConnection[];
  customers: BusinessConnection[];
  partners: BusinessConnection[];
  mentors: BusinessConnection[];
  sameIndustry: BusinessConnection[];
  sameLocation: BusinessConnection[];
  recommended: BusinessConnection[];
}

export class BusinessDiscoveryEngine {
  async findConnections(businessId: string): Promise<Connections> {
    const business = await this.getBusiness(businessId);

    return {
      suppliers: await this.findSuppliers(business),
      customers: await this.findCustomers(business),
      partners: await this.findPartners(business),
      mentors: await this.findMentors(business),
      sameIndustry: await this.findSameIndustry(business),
      sameLocation: await this.findSameLocation(business),
      recommended: await this.findRecommended(business),
    };
  }

  async findSuppliers(_business: any): Promise<BusinessConnection[]> {
    return [
      { name: 'Acme Wholesale Supplies', match: 92, products: ['maize meal', 'cooking oil', 'sugar'], trustScore: 890 },
      { name: 'City FMCG Distributors', match: 85, products: ['rice', 'beverages', 'soaps'], trustScore: 840 },
    ];
  }

  async findCustomers(_business: any): Promise<BusinessConnection[]> {
    return [
      { name: 'Spaza Shop Zone 4', match: 75, location: 'Gugulethu (1.2km away)', trustScore: 720 },
      { name: 'Tuck Shop Express', match: 70, location: 'Nyanga (2.8km away)', trustScore: 680 },
    ];
  }

  async findPartners(_business: any): Promise<BusinessConnection[]> {
    return [
      { name: 'Cape Township Bulk Buying Co-op', match: 94, location: 'Cape Town Central', trustScore: 910 }
    ];
  }

  async findMentors(_business: any): Promise<BusinessConnection[]> {
    return [
      { name: 'Sipho Dube (Dube Grocery Mart)', match: 96, trustScore: 940, location: 'Soweto / Cape Town' }
    ];
  }

  async findSameIndustry(_business: any): Promise<BusinessConnection[]> {
    return [
      { name: 'Khayelitsha Fresh Produce', match: 88, trustScore: 760 }
    ];
  }

  async findSameLocation(_business: any): Promise<BusinessConnection[]> {
    return [
      { name: 'Gugulethu Bakery & Cafe', match: 90, trustScore: 810 }
    ];
  }

  async findRecommended(_business: any): Promise<BusinessConnection[]> {
    return [
      { name: 'Kazang Value Added Services', match: 98, products: ['airtime', 'electricity', 'bill payments'], trustScore: 950 }
    ];
  }

  private async getBusiness(businessId: string): Promise<any> {
    try {
      const res = await fetch(`/api/business/${businessId}`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return { id: businessId, name: 'Gugulethu Spaza Traders', sector: 'Retail' };
  }
}

export const businessDiscoveryEngine = new BusinessDiscoveryEngine();

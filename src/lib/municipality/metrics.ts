export class MunicipalityMetrics {
  // Simulate retrieving a list of businesses in the municipality
  private async getBusinesses(municipalityId: string): Promise<any[]> {
    // Return sample mock business records inside this municipality
    return [
      { id: '1', name: 'Zola Butchery & Shisanyama', employees: 8, cipc_verified: true, owner_age: 32, women_owned: false, funding_received: 120000, sars_active: true, procurement_ready: true },
      { id: '2', name: 'Dube Beauty Lounge', employees: 4, cipc_verified: true, owner_age: 28, women_owned: true, funding_received: 45000, sars_active: true, procurement_ready: false },
      { id: '3', name: 'Orlando Tech Café', employees: 5, cipc_verified: true, owner_age: 26, women_owned: false, funding_received: 85000, sars_active: false, procurement_ready: true },
      { id: '4', name: 'Pimville Fruit Stall', employees: 2, cipc_verified: false, owner_age: 49, women_owned: true, funding_received: 0, sars_active: false, procurement_ready: false },
      { id: '5', name: 'Chiawelo Logistics Hub', employees: 12, cipc_verified: true, owner_age: 38, women_owned: false, funding_received: 350000, sars_active: true, procurement_ready: true },
      { id: '6', name: 'Jabulani Spaza Market', employees: 3, cipc_verified: false, owner_age: 24, women_owned: true, funding_received: 15000, sars_active: true, procurement_ready: false },
    ];
  }

  async getMetrics(municipalityId: string): Promise<any> {
    const businesses = await this.getBusinesses(municipalityId);
    
    return {
      jobsCreated: this.calculateJobsCreated(businesses),
      businessesFormalised: this.calculateFormalised(businesses),
      youthBusinesses: this.calculateYouthOwned(businesses),
      womenOwned: this.calculateWomenOwned(businesses),
      fundingFacilitated: this.calculateFunding(businesses),
      taxCompliant: this.calculateTaxCompliant(businesses),
      procurementReady: this.calculateProcurementReady(businesses),
      sectors: this.calculateSectorGrowth(businesses),
      trends: this.calculateTrends(businesses),
    };
  }
  
  private calculateJobsCreated(businesses: any[]): number {
    return businesses.reduce((sum, b) => sum + (b.employees || 0), 0);
  }
  
  private calculateFormalised(businesses: any[]): number {
    return businesses.filter(b => b.cipc_verified).length;
  }
  
  private calculateYouthOwned(businesses: any[]): number {
    return businesses.filter(b => b.owner_age < 35).length;
  }
  
  private calculateWomenOwned(businesses: any[]): number {
    return businesses.filter(b => b.women_owned).length;
  }
  
  private calculateFunding(businesses: any[]): number {
    return businesses.reduce((sum, b) => sum + (b.funding_received || 0), 0);
  }
  
  private calculateTaxCompliant(businesses: any[]): number {
    if (businesses.length === 0) return 0;
    const compliant = businesses.filter(b => b.sars_active).length;
    return Math.round((compliant / businesses.length) * 100);
  }
  
  private calculateProcurementReady(businesses: any[]): number {
    if (businesses.length === 0) return 0;
    const ready = businesses.filter(b => b.procurement_ready).length;
    return Math.round((ready / businesses.length) * 100);
  }

  private calculateSectorGrowth(businesses: any[]): any[] {
    return [
      { name: 'Spaza Shops & Retail', growth: 78 },
      { name: 'Logistics & Delivery', growth: 62 },
      { name: 'Soweto Tourism & Food', growth: 45 },
      { name: 'Agri-processing', growth: 38 },
    ];
  }

  private calculateTrends(businesses: any[]): any[] {
    return [
      { month: 'Jan', formalized: 20, jobs: 90 },
      { month: 'Feb', formalized: 45, jobs: 180 },
      { month: 'Mar', formalized: 90, jobs: 320 },
      { month: 'Apr', formalized: 150, jobs: 580 },
      { month: 'May', formalized: 240, jobs: 890 },
      { month: 'Jun', formalized: 382, jobs: 1420 },
    ];
  }
}

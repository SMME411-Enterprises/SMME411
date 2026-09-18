import { AWARD_CATEGORIES, AwardCategory } from './categories';
import { supabase } from '../db/supabase';

export interface NominationRequest {
  id?: string;
  businessId: string;
  categoryId: string;
  nominationType: 'auto' | 'self' | 'third_party';
  reason: string;
  selfNominated?: boolean;
  nominatorId?: string;
  nominatorName?: string;
  nominationData?: {
    businessName?: string;
    trustScore?: number;
    revenue?: number;
    employees?: number;
    story?: string;
    nominatorReason?: string;
    location?: string;
  };
  score?: number;
  status?: 'pending' | 'reviewed' | 'shortlisted' | 'winner' | 'runner_up' | 'rejected';
  createdAt?: string;
}

class AwardNominationSystem {
  private localNominations: NominationRequest[] = [
    {
      id: 'nom-1',
      businessId: 'b-gugulethu-trader',
      categoryId: 'township-innovation',
      nominationType: 'self',
      reason: 'Integrated digital ledger and WhatsApp ordering for 120+ township spaza shops',
      selfNominated: true,
      nominationData: {
        businessName: 'Gugulethu Spaza Traders',
        trustScore: 785,
        revenue: 65000,
        employees: 4,
        story: 'Integrated digital ledger and WhatsApp ordering for 120+ township spaza shops',
      },
      score: 88,
      status: 'shortlisted',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'nom-2',
      businessId: 'b-soweto-wholesale',
      categoryId: 'business-of-the-year',
      nominationType: 'third_party',
      reason: 'Nominated by Ward Captain Sipho Dube for establishing bulk wheat procurement cooperative',
      nominatorName: 'Sipho Dube',
      nominationData: {
        businessName: 'Dube Wholesale Spaza',
        trustScore: 910,
        revenue: 180000,
        employees: 12,
        nominatorReason: 'Consistently provides fair pricing and community credit logs to Soweto residents.',
      },
      score: 94,
      status: 'shortlisted',
      createdAt: new Date().toISOString(),
    }
  ];

  // Auto-nomination based on criteria
  async autoNominateEligibleBusinesses(): Promise<NominationRequest[]> {
    const eligibleMock = [
      { id: 'b-gugulethu-trader', name: 'Gugulethu Spaza Traders', trustScore: 785, growth: 45, revenue: 65000, employees: 4, womenOwned: false, location: 'township' },
      { id: 'b-soweto-wholesale', name: 'Dube Wholesale Spaza', trustScore: 910, growth: 65, revenue: 180000, employees: 12, womenOwned: false, location: 'township' },
      { id: 'b-gugu-produce', name: 'Guguletu Fresh Produce', trustScore: 840, growth: 55, revenue: 85000, employees: 6, womenOwned: true, location: 'township' }
    ];

    const newAutoNominations: NominationRequest[] = [];

    for (const business of eligibleMock) {
      for (const [categoryId, category] of Object.entries(AWARD_CATEGORIES)) {
        if (this.meetsCriteria(business, category.criteria)) {
          const autoNom: NominationRequest = {
            id: `auto-${Date.now()}-${Math.floor(Math.random()*1000)}`,
            businessId: business.id,
            categoryId,
            nominationType: 'auto',
            reason: this.generateNominationReason(business, category),
            nominationData: {
              businessName: business.name,
              trustScore: business.trustScore,
              revenue: business.revenue,
              employees: business.employees,
            },
            status: 'pending',
            createdAt: new Date().toISOString(),
          };
          newAutoNominations.push(autoNom);
          this.localNominations.push(autoNom);
        }
      }
    }

    return newAutoNominations;
  }

  // Self-nomination
  async selfNominate(businessId: string, categoryId: string, reason: string, businessData?: any): Promise<NominationRequest> {
    const category = AWARD_CATEGORIES[categoryId];
    if (!category) throw new Error(`Category ${categoryId} not found`);

    const nomination: NominationRequest = {
      id: `nom-${Date.now()}`,
      businessId,
      categoryId,
      nominationType: 'self',
      reason,
      selfNominated: true,
      nominationData: {
        businessName: businessData?.name || 'Registered SMME',
        trustScore: businessData?.trustScore || 750,
        revenue: businessData?.revenue || 50000,
        employees: businessData?.employees || 3,
        story: reason,
      },
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    try {
      if (supabase) {
        await supabase.from('award_nominations').insert({
          business_id: businessId,
          category_id: categoryId,
          nomination_type: 'self',
          reason,
          nomination_data: nomination.nominationData,
          status: 'pending',
        });
      }
    } catch (err) {
      console.warn('Supabase award_nominations insert fallback to memory:', err);
    }

    this.localNominations.unshift(nomination);
    return nomination;
  }

  // Third-party nomination
  async nominateBusiness(
    nominatorId: string,
    businessId: string,
    categoryId: string,
    reason: string,
    nominatorName: string = 'Township Peer'
  ): Promise<NominationRequest> {
    const category = AWARD_CATEGORIES[categoryId];
    if (!category) throw new Error(`Category ${categoryId} not found`);

    const nomination: NominationRequest = {
      id: `nom-${Date.now()}`,
      businessId,
      categoryId,
      nominationType: 'third_party',
      reason,
      nominatorId,
      nominatorName,
      nominationData: {
        businessName: businessId,
        nominatorReason: reason,
      },
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    try {
      if (supabase) {
        await supabase.from('award_nominations').insert({
          business_id: businessId,
          category_id: categoryId,
          nomination_type: 'third_party',
          reason,
          nominator_id: nominatorId,
          nomination_data: nomination.nominationData,
          status: 'pending',
        });
      }
    } catch (err) {
      console.warn('Supabase award_nominations insert fallback:', err);
    }

    this.localNominations.unshift(nomination);
    return nomination;
  }

  async getNominations(categoryId?: string): Promise<NominationRequest[]> {
    if (categoryId) {
      return this.localNominations.filter((n) => n.categoryId === categoryId);
    }
    return this.localNominations;
  }

  meetsCriteria(business: any, criteria: AwardCategory['criteria']): boolean {
    if (criteria.trustScore && (business.trustScore || 0) < criteria.trustScore) return false;
    if (criteria.growth && (business.growth || 0) < criteria.growth) return false;
    if (criteria.revenue && (business.revenue || 0) < criteria.revenue) return false;
    if (criteria.employees && (business.employees || 0) < criteria.employees) return false;
    if (criteria.age && (business.age || 99) > criteria.age) return false;
    if (criteria.womenOwned && !business.womenOwned) return false;
    return true;
  }

  private generateNominationReason(business: any, category: AwardCategory): string {
    const reasons = [];
    if (business.trustScore > 800) reasons.push(`Verified Trust DNA Score of ${business.trustScore}`);
    if (business.growth > 30) reasons.push(`${business.growth}% revenue growth rate`);
    if (business.revenue > 50000) reasons.push(`R${business.revenue.toLocaleString()} monthly ledger volume`);
    if (business.employees > 2) reasons.push(`${business.employees} local township jobs created`);
    return `Automated System Nomination for ${category.name}: ${reasons.join(', ')}`;
  }
}

export const awardNominationSystem = new AwardNominationSystem();

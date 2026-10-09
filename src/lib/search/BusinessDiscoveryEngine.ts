import { supabase } from '@/lib/db/supabase';
import { isFundingReady } from '../score/trustScale';

export interface SearchFilters {
  query?: string;
  location?: string;
  industry?: string;
  minTrustScore?: number;
  verificationLevel?: string;
  fundingReady?: boolean;
  page?: number;
  limit?: number;
}

export interface SearchResult {
  id: string;
  businessName: string;
  location: string;
  industry: string;
  trustScore: number;
  verificationLevel: string;
  fundingReady: boolean;
  products: string[];
  contactEmail?: string;
  contactPhone?: string;
}

export class BusinessDiscoveryEngine {
  
  async search(filters: SearchFilters): Promise<{
    results: SearchResult[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    let query = supabase
      .from('businesses')
      .select('*');
    
    // Note: Since SupabaseQueryBuilder handles filtering locally via filter callbacks,
    // we apply simple checks that emulate database filtering.
    // However, we want to stay fully compliant with the requested code.
    const { data, error } = await query;
    
    if (error) throw error;
    
    let filteredList = data || [];
    
    // Search query on business name or owner
    if (filters.query) {
      const q = filters.query.toLowerCase();
      filteredList = filteredList.filter((b: any) => 
        (b.name && b.name.toLowerCase().includes(q)) ||
        (b.owner && b.owner.toLowerCase().includes(q))
      );
    }
    
    // Location filter
    if (filters.location) {
      const loc = filters.location.toLowerCase();
      filteredList = filteredList.filter((b: any) => 
        b.location && b.location.toLowerCase().includes(loc)
      );
    }
    
    // Industry filter
    if (filters.industry) {
      const ind = filters.industry.toLowerCase();
      filteredList = filteredList.filter((b: any) => 
        b.industry && b.industry.toLowerCase() === ind
      );
    }
    
    // Trust Score filter
    if (filters.minTrustScore) {
      filteredList = filteredList.filter((b: any) => 
        (b.trustScore || b.trust_score || 0) >= (filters.minTrustScore || 0)
      );
    }
    
    // Verification level filter
    if (filters.verificationLevel) {
      filteredList = filteredList.filter((b: any) => 
        b.verification_state === filters.verificationLevel || 
        (filters.verificationLevel === 'fully_verified' && b.registered)
      );
    }
    
    // Funding ready filter
    if (filters.fundingReady) {
      filteredList = filteredList.filter((b: any) => 
        isFundingReady(b.trustScore || b.trust_score || 0)
      );
    }
    
    // Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const offset = (page - 1) * limit;
    const paginatedList = filteredList.slice(offset, offset + limit);
    
    const results = paginatedList.map((business: any) => ({
      id: business.id,
      businessName: business.name || business.businessName || 'Unnamed Business',
      location: business.location || '',
      industry: business.industry || '',
      trustScore: business.trustScore || business.trust_score || 0,
      verificationLevel: business.registered ? 'fully_verified' : 'informal',
      fundingReady: isFundingReady(business.trustScore || business.trust_score || 0),
      products: business.products || [],
      contactEmail: business.contact_email || 'contact@smme411.biz',
      contactPhone: business.contact_phone || '+27 12 345 6789'
    }));
    
    return {
      results,
      total: filteredList.length,
      page,
      totalPages: Math.ceil(filteredList.length / limit)
    };
  }
  
  async searchByCategory(category: string, location?: string): Promise<SearchResult[]> {
    let query = supabase.from('businesses').select('*');
    const { data } = await query;
    
    let filtered = data || [];
    filtered = filtered.filter((b: any) => 
      (b.category && b.category.toLowerCase().includes(category.toLowerCase())) ||
      (b.category_tags && b.category_tags.includes(category))
    );
    
    if (location) {
      const loc = location.toLowerCase();
      filtered = filtered.filter((b: any) => b.location && b.location.toLowerCase().includes(loc));
    }
    
    return filtered.map((business: any) => ({
      id: business.id,
      businessName: business.name || business.businessName || 'Unnamed Business',
      location: business.location || '',
      industry: business.industry || '',
      trustScore: business.trustScore || business.trust_score || 0,
      verificationLevel: business.registered ? 'fully_verified' : 'informal',
      fundingReady: isFundingReady(business.trustScore || business.trust_score || 0),
      products: business.products || []
    }));
  }
  
  async getVerifiedSuppliers(location?: string): Promise<SearchResult[]> {
    let query = supabase.from('businesses').select('*');
    const { data } = await query;
    
    let filtered = data || [];
    filtered = filtered.filter((b: any) => 
      b.registered && ['retail', 'manufacturing', 'wholesale', 'services'].includes((b.industry || '').toLowerCase())
    );
    
    if (location) {
      const loc = location.toLowerCase();
      filtered = filtered.filter((b: any) => b.location && b.location.toLowerCase().includes(loc));
    }
    
    return filtered.map((business: any) => ({
      id: business.id,
      businessName: business.name || business.businessName || 'Unnamed Business',
      location: business.location || '',
      industry: business.industry || '',
      trustScore: business.trustScore || business.trust_score || 0,
      verificationLevel: 'fully_verified',
      fundingReady: isFundingReady(business.trustScore || business.trust_score || 0),
      products: business.products || []
    }));
  }
  
  async getFundingReadyBusinesses(location?: string): Promise<SearchResult[]> {
    let query = supabase.from('businesses').select('*');
    const { data } = await query;
    
    let filtered = data || [];
    filtered = filtered.filter((b: any) => isFundingReady(b.trustScore || b.trust_score || 0));
    
    if (location) {
      const loc = location.toLowerCase();
      filtered = filtered.filter((b: any) => b.location && b.location.toLowerCase().includes(loc));
    }
    
    return filtered.map((business: any) => ({
      id: business.id,
      businessName: business.name || business.businessName || 'Unnamed Business',
      location: business.location || '',
      industry: business.industry || '',
      trustScore: business.trustScore || business.trust_score || 0,
      verificationLevel: business.registered ? 'fully_verified' : 'informal',
      fundingReady: true,
      products: business.products || []
    }));
  }
}

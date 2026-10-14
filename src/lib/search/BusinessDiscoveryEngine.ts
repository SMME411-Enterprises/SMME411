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
    // ✅ FIX: Build query with server-side filters
    let query = supabase
      .from('businesses')
      .select('*');
    
    // Full-text search on business name (server-side)
    if (filters.query && filters.query.trim()) {
      query = query.ilike('business_name', `%${filters.query.trim()}%`);
    }
    
    // Location filter (server-side)
    if (filters.location && filters.location.trim()) {
      query = query.ilike('location', `%${filters.location.trim()}%`);
    }
    
    // Industry filter (server-side)
    if (filters.industry && filters.industry !== 'all') {
      query = query.eq('industry', filters.industry);
    }
    
    // Trust Score filter (server-side)
    if (filters.minTrustScore && filters.minTrustScore > 0) {
      query = query.gte('trust_score', filters.minTrustScore);
    }
    
    // Verification level filter (server-side)
    if (filters.verificationLevel && filters.verificationLevel !== 'all') {
      query = query.eq('verification_state', filters.verificationLevel);
    }
    
    // Funding ready filter (server-side)
    if (filters.fundingReady) {
      query = query.gte('trust_score', 600);
    }
    
    // Pagination (server-side)
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 20, 100); // Cap at 100 per page
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    
    query = query.range(from, to);
    
    // Execute query
    const { data, error, count } = await query;
    
    if (error) throw error;
    
    // Map results (minimal post-processing)
    const results = (data || []).map((business: any) => ({
      id: business.id,
      businessName: business.business_name || business.name || 'Unnamed Business',
      location: business.location || '',
      industry: business.industry || '',
      trustScore: business.trust_score || business.trustScore || 0,
      verificationLevel: business.verification_state || (business.registered ? 'fully_verified' : 'informal'),
      fundingReady: isFundingReady(business.trust_score || business.trustScore || 0),
      products: business.products || [],
      contactEmail: business.contact_email || 'contact@smme411.biz',
      contactPhone: business.contact_phone || '+27 12 345 6789'
    }));
    
    return {
      results,
      total: count || 0,
      page,
      totalPages: Math.ceil((count || 0) / limit)
    };
  }
  
  async searchByCategory(category: string, location?: string): Promise<SearchResult[]> {
    // ✅ FIX: Server-side filtering
    let query = supabase
      .from('businesses')
      .select('*')
      .contains('categories', [category]);
    
    if (location && location.trim()) {
      query = query.ilike('location', `%${location.trim()}%`);
    }
    
    const { data, error } = await query.limit(50);
    
    if (error) throw error;
    
    return (data || []).map((business: any) => ({
      id: business.id,
      businessName: business.business_name || business.name || 'Unnamed Business',
      location: business.location || '',
      industry: business.industry || '',
      trustScore: business.trust_score || business.trustScore || 0,
      verificationLevel: business.verification_state || (business.registered ? 'fully_verified' : 'informal'),
      fundingReady: isFundingReady(business.trust_score || business.trustScore || 0),
      products: business.products || []
    }));
  }
  
  async getVerifiedSuppliers(location?: string): Promise<SearchResult[]> {
    // ✅ FIX: Server-side filtering
    let query = supabase
      .from('businesses')
      .select('*')
      .eq('verification_state', 'fully_verified')
      .in('industry', ['retail', 'manufacturing', 'wholesale']);
    
    if (location && location.trim()) {
      query = query.ilike('location', `%${location.trim()}%`);
    }
    
    const { data, error } = await query.limit(50);
    
    if (error) throw error;
    
    return (data || []).map((business: any) => ({
      id: business.id,
      businessName: business.business_name || business.name || 'Unnamed Business',
      location: business.location || '',
      industry: business.industry || '',
      trustScore: business.trust_score || business.trustScore || 0,
      verificationLevel: 'fully_verified',
      fundingReady: isFundingReady(business.trust_score || business.trustScore || 0),
      products: business.products || []
    }));
  }
  
  async getFundingReadyBusinesses(location?: string): Promise<SearchResult[]> {
    // ✅ FIX: Server-side filtering
    let query = supabase
      .from('businesses')
      .select('*')
      .gte('trust_score', 600);
    
    if (location && location.trim()) {
      query = query.ilike('location', `%${location.trim()}%`);
    }
    
    const { data, error } = await query.limit(50);
    
    if (error) throw error;
    
    return (data || []).map((business: any) => ({
      id: business.id,
      businessName: business.business_name || business.name || 'Unnamed Business',
      location: business.location || '',
      industry: business.industry || '',
      trustScore: business.trust_score || business.trustScore || 0,
      verificationLevel: business.verification_state || (business.registered ? 'fully_verified' : 'informal'),
      fundingReady: true,
      products: business.products || []
    }));
  }
}

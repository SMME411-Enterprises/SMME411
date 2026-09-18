// src/lib/directory/directory-service.ts
import { supabase } from '../db/supabase';

export interface DirectoryListing {
  id: string;
  businessId: string;
  listingTitle: string;
  listingDescription: string;
  tagline: string;
  coverImageUrl: string;
  logoUrl: string;
  publicEmail: string;
  publicPhone: string;
  websiteUrl: string;
  socialLinks: Record<string, string>;
  industry: string;
  subIndustry: string;
  businessType: string;
  yearEstablished: number;
  employeeCount: number;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  coordinates: { lat: number; lng: number };
  trustScore: number;
  trustLevel: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
  isPublished: boolean;
  isFeatured: boolean;
  isVerified: boolean;
  visibility: 'PUBLIC' | 'REGISTERED_ONLY' | 'PRIVATE';
  viewCount: number;
  categories: string[];
  tags: string[];
  services: string[];
  operatingHours: Record<string, { open: string; close: string }>;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  slug: string;
}

export interface DirectorySearchFilters {
  query?: string;
  categories?: string[];
  province?: string;
  city?: string;
  trustLevel?: string;
  minTrustScore?: number;
  maxTrustScore?: number;
  isFeatured?: boolean;
  isVerified?: boolean;
  industries?: string[];
  tags?: string[];
  sortBy?: 'relevance' | 'trust_score' | 'recent' | 'view_count' | 'featured';
  limit?: number;
  offset?: number;
}

export interface DirectorySearchResult {
  listings: DirectoryListing[];
  total: number;
  hasMore: boolean;
  facets?: {
    categories: Array<{ name: string; count: number }>;
    provinces: Array<{ name: string; count: number }>;
    trustLevels: Array<{ level: string; count: number }>;
  };
}

export class DirectoryService {
  /**
   * Helper to ensure database table is seeded with demo listings.
   */
  private async ensureSeeded(): Promise<void> {
    const { data } = await supabase.from('business_directory').select('*');
    if (!data || data.length === 0) {
      // Seed default listings linked to active simulated businesses
      const { data: businesses } = await supabase.from('businesses').select('*');
      const seedListings: any[] = [];
      
      const defaultBiz = businesses || [
        { id: 'biz-1', business_name: 'Soweto Tech Solutions', owner: 'Thabo Khumalo', trustScore: 820, location: 'Soweto, GP' },
        { id: 'biz-2', business_name: 'Khayelitsha Organic Farms', owner: 'Naledi Ndlovu', trustScore: 780, location: 'Khayelitsha, WC' },
        { id: 'biz-3', business_name: 'Alexandra Fashion Hub', owner: 'Lerato Serobe', trustScore: 490, location: 'Alexandra, GP' },
        { id: 'biz-4', business_name: 'Thembisa Auto Mechanics', owner: 'Sipho Zulu', trustScore: 920, location: 'Thembisa, GP' },
      ];

      defaultBiz.forEach((biz: any, idx: number) => {
        const title = biz.name || biz.business_name || biz.businessName || `Business ${idx + 1}`;
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        
        seedListings.push({
          id: `listing-${idx + 1}`,
          business_id: biz.id,
          listing_title: title,
          listing_description: `Leading ${biz.industry || 'service provider'} proudly based in South Africa. Offering high-quality solutions, exceptional service, and certified local expertise. Conforming to full POPIA standards and fully verified in terms of local registration and operations.`,
          tagline: `Premium ${biz.industry || 'Business'} in South Africa`,
          cover_image_url: ``,
          logo_url: ``,
          public_email: `contact@${slug}.co.za`,
          public_phone: `+27 11 555 ${1000 + idx}`,
          website_url: `https://www.${slug}.co.za`,
          social_links: { linkedin: `https://linkedin.com/company/${slug}` },
          industry: biz.industry || 'Technology',
          sub_industry: 'Consulting',
          business_type: 'Private Company',
          year_established: biz.established ? parseInt(biz.established) : 2021,
          employee_count: 8,
          address: biz.address || '45 Vilakazi Street',
          city: biz.location?.split(',')[0] || 'Soweto',
          province: biz.location?.split(',')[1]?.trim() || 'Gauteng',
          postal_code: '1804',
          coordinates: { lat: -26.2583, lng: 27.8542 },
          trust_score: biz.trustScore || biz.trust_score || 750,
          trust_level: (biz.trustScore || 750) >= 850 ? 'GOLD' : (biz.trustScore || 750) >= 600 ? 'SILVER' : 'BRONZE',
          verification_status: 'VERIFIED',
          is_published: true,
          is_featured: idx % 2 === 0,
          is_verified: true,
          visibility: 'PUBLIC',
          view_count: 120 + (idx * 45),
          categories: idx % 2 === 0 ? ['Technology', 'Professional Services'] : ['Agriculture', 'Food & Beverage'],
          tags: ['black-owned', 'smme', 'funding-ready'],
          services: ['Consultancy', 'Custom Implementations', 'Delivery Logistics'],
          operating_hours: { mon_fri: { open: '08:00', close: '17:00' } },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          published_at: new Date().toISOString(),
          slug: slug
        });
      });

      for (const listing of seedListings) {
        await supabase.from('business_directory').insert(listing);
      }
    }
  }

  async getListing(businessId: string): Promise<DirectoryListing | null> {
    await this.ensureSeeded();
    const { data, error } = await supabase
      .from('business_directory')
      .select('*')
      .eq('business_id', businessId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    await this.incrementViewCount(data.id);
    return this.mapToDirectoryListing(data);
  }

  async getPublicListing(slug: string): Promise<DirectoryListing | null> {
    await this.ensureSeeded();
    const { data, error } = await supabase
      .from('business_directory')
      .select('*')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    await this.incrementViewCount(data.id);
    return this.mapToDirectoryListing(data);
  }

  async searchListings(filters: DirectorySearchFilters): Promise<DirectorySearchResult> {
    await this.ensureSeeded();
    let query = supabase
      .from('business_directory')
      .select('*')
      .eq('is_published', true);

    const { data, error } = await query;
    if (error || !data) {
      return { listings: [], total: 0, hasMore: false };
    }

    // Perform filter in simulator
    let filtered = [...data];

    if (filters.query) {
      const q = filters.query.toLowerCase();
      filtered = filtered.filter(item => 
        (item.listing_title || '').toLowerCase().includes(q) ||
        (item.listing_description || '').toLowerCase().includes(q) ||
        (item.tagline || '').toLowerCase().includes(q) ||
        (item.city || '').toLowerCase().includes(q) ||
        (item.province || '').toLowerCase().includes(q) ||
        (item.industry || '').toLowerCase().includes(q)
      );
    }

    if (filters.categories && filters.categories.length > 0) {
      filtered = filtered.filter(item => 
        item.categories?.some((cat: string) => filters.categories?.includes(cat))
      );
    }

    if (filters.industries && filters.industries.length > 0) {
      filtered = filtered.filter(item => 
        filters.industries?.includes(item.industry)
      );
    }

    if (filters.province) {
      filtered = filtered.filter(item => item.province === filters.province);
    }

    if (filters.city) {
      filtered = filtered.filter(item => item.city === filters.city);
    }

    if (filters.trustLevel) {
      filtered = filtered.filter(item => item.trust_level?.toLowerCase() === filters.trustLevel?.toLowerCase());
    }

    if (filters.minTrustScore) {
      filtered = filtered.filter(item => item.trust_score >= (filters.minTrustScore || 0));
    }

    if (filters.maxTrustScore) {
      filtered = filtered.filter(item => item.trust_score <= (filters.maxTrustScore || 1000));
    }

    if (filters.isFeatured !== undefined) {
      filtered = filtered.filter(item => item.is_featured === filters.isFeatured);
    }

    if (filters.isVerified !== undefined) {
      filtered = filtered.filter(item => item.is_verified === filters.isVerified);
    }

    // Sorting
    if (filters.sortBy === 'trust_score') {
      filtered.sort((a, b) => (b.trust_score || 0) - (a.trust_score || 0));
    } else if (filters.sortBy === 'recent') {
      filtered.sort((a, b) => new Date(b.published_at || b.created_at).getTime() - new Date(a.published_at || a.created_at).getTime());
    } else if (filters.sortBy === 'view_count') {
      filtered.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
    } else if (filters.sortBy === 'featured') {
      filtered.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
    }

    const total = filtered.length;
    const offset = filters.offset || 0;
    const limit = filters.limit || 20;
    const paginated = filtered.slice(offset, offset + limit);

    // Dynamic Facets
    const facetCategories: Record<string, number> = {};
    const facetProvinces: Record<string, number> = {};
    const facetTrustLevels: Record<string, number> = {};

    data.forEach((item: any) => {
      item.categories?.forEach((cat: string) => {
        facetCategories[cat] = (facetCategories[cat] || 0) + 1;
      });
      if (item.province) {
        facetProvinces[item.province] = (facetProvinces[item.province] || 0) + 1;
      }
      if (item.trust_level) {
        facetTrustLevels[item.trust_level] = (facetTrustLevels[item.trust_level] || 0) + 1;
      }
    });

    const facets = {
      categories: Object.entries(facetCategories).map(([name, count]) => ({ name, count })),
      provinces: Object.entries(facetProvinces).map(([name, count]) => ({ name, count })),
      trustLevels: Object.entries(facetTrustLevels).map(([level, count]) => ({ level, count }))
    };

    return {
      listings: paginated.map(this.mapToDirectoryListing),
      total,
      hasMore: total > offset + limit,
      facets
    };
  }

  async createListing(businessId: string, data: Partial<DirectoryListing>): Promise<DirectoryListing> {
    await this.ensureSeeded();
    
    const { data: businesses } = await supabase.from('businesses').select('*').eq('id', businessId);
    const business = businesses?.[0];
    if (!business) {
      throw new Error('Business profile must be established first.');
    }

    const slug = (data.listingTitle || business.name || business.business_name || 'unnamed').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const insertData = {
      id: `listing-${Date.now()}`,
      business_id: businessId,
      listing_title: data.listingTitle || business.name || business.business_name || 'Business Listing',
      listing_description: data.listingDescription || 'Official registered Business Profile on SMME411.',
      tagline: data.tagline || 'Sustaining quality operations',
      cover_image_url: data.coverImageUrl || '',
      logo_url: data.logoUrl || '',
      public_email: data.publicEmail || business.email || 'info@smme411.biz',
      public_phone: data.publicPhone || business.phone || '',
      website_url: data.websiteUrl || '',
      social_links: data.socialLinks || {},
      industry: data.industry || business.industry || 'Retail',
      sub_industry: data.subIndustry || 'General Trading',
      business_type: data.businessType || 'Private Company',
      year_established: data.yearEstablished || 2022,
      employee_count: data.employeeCount || 5,
      address: data.address || business.address || '',
      city: data.city || business.location?.split(',')[0] || 'Johannesburg',
      province: data.province || business.location?.split(',')[1] || 'Gauteng',
      postal_code: data.postalCode || '2001',
      coordinates: data.coordinates || { lat: -26.2041, lng: 28.0473 },
      trust_score: business.trustScore || business.trust_score || 45,
      trust_level: (business.trustScore || 45) >= 850 ? 'GOLD' : (business.trustScore || 45) >= 600 ? 'SILVER' : 'BRONZE',
      verification_status: 'PENDING',
      is_published: data.isPublished || false,
      is_featured: data.isFeatured || false,
      is_verified: data.isVerified || false,
      visibility: data.visibility || 'PUBLIC',
      view_count: 0,
      categories: data.categories || ['Retail'],
      tags: data.tags || ['smme'],
      services: data.services || [],
      operating_hours: data.operatingHours || {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      published_at: data.isPublished ? new Date().toISOString() : null,
      slug: slug
    };

    await supabase.from('business_directory').insert(insertData);

    // Call server to keep server in sync
    try {
      await fetch('/api/directory/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(insertData)
      });
    } catch (e) {}

    return this.mapToDirectoryListing(insertData);
  }

  async updateListing(businessId: string, data: Partial<DirectoryListing>): Promise<DirectoryListing> {
    await this.ensureSeeded();
    const existing = await this.getListing(businessId);
    if (!existing) {
      return this.createListing(businessId, data);
    }

    const updatedData = {
      ...existing,
      listing_title: data.listingTitle !== undefined ? data.listingTitle : existing.listingTitle,
      listing_description: data.listingDescription !== undefined ? data.listingDescription : existing.listingDescription,
      tagline: data.tagline !== undefined ? data.tagline : existing.tagline,
      cover_image_url: data.coverImageUrl !== undefined ? data.coverImageUrl : existing.coverImageUrl,
      logo_url: data.logoUrl !== undefined ? data.logoUrl : existing.logoUrl,
      public_email: data.publicEmail !== undefined ? data.publicEmail : existing.publicEmail,
      public_phone: data.publicPhone !== undefined ? data.publicPhone : existing.publicPhone,
      website_url: data.websiteUrl !== undefined ? data.websiteUrl : existing.websiteUrl,
      social_links: data.socialLinks !== undefined ? data.socialLinks : existing.socialLinks,
      sub_industry: data.subIndustry !== undefined ? data.subIndustry : existing.subIndustry,
      business_type: data.businessType !== undefined ? data.businessType : existing.businessType,
      year_established: data.yearEstablished !== undefined ? data.yearEstablished : existing.yearEstablished,
      employee_count: data.employeeCount !== undefined ? data.employeeCount : existing.employeeCount,
      postal_code: data.postalCode !== undefined ? data.postalCode : existing.postalCode,
      operating_hours: data.operatingHours !== undefined ? data.operatingHours : existing.operatingHours,
      is_published: data.isPublished !== undefined ? data.isPublished : existing.isPublished,
      is_featured: data.isFeatured !== undefined ? data.isFeatured : existing.isFeatured,
      is_verified: data.isVerified !== undefined ? data.isVerified : existing.isVerified,
      updated_at: new Date().toISOString()
    };

    // Update in simulator
    await supabase.from('business_directory').update(updatedData).eq('business_id', businessId);

    // Call server to keep server in sync
    try {
      await fetch('/api/directory/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
    } catch (e) {}

    return this.mapToDirectoryListing(updatedData);
  }

  async incrementViewCount(listingId: string): Promise<void> {
    const { data } = await supabase.from('business_directory').select('*').eq('id', listingId).maybeSingle();
    if (data) {
      await supabase.from('business_directory').update({
        view_count: (data.view_count || 0) + 1
      }).eq('id', listingId);
    }
  }

  async getFeaturedListings(limit: number = 10): Promise<DirectoryListing[]> {
    await this.ensureSeeded();
    const { data } = await supabase
      .from('business_directory')
      .select('*')
      .eq('is_published', true)
      .eq('is_featured', true)
      .order('trust_score', { ascending: false });
    
    if (!data) return [];
    return data.slice(0, limit).map(this.mapToDirectoryListing);
  }

  async getRecentListings(limit: number = 10): Promise<DirectoryListing[]> {
    await this.ensureSeeded();
    const { data } = await supabase
      .from('business_directory')
      .select('*')
      .eq('is_published', true);
    
    if (!data) return [];
    const sorted = [...data].sort((a, b) => new Date(b.published_at || b.created_at).getTime() - new Date(a.published_at || a.created_at).getTime());
    return sorted.slice(0, limit).map(this.mapToDirectoryListing);
  }

  async getListingsByCategory(category: string, limit: number = 20): Promise<DirectoryListing[]> {
    await this.ensureSeeded();
    const { data } = await supabase
      .from('business_directory')
      .select('*')
      .eq('is_published', true);
    
    if (!data) return [];
    const filtered = data.filter((item: any) => item.categories?.includes(category));
    filtered.sort((a: any, b: any) => (b.trust_score || 0) - (a.trust_score || 0));
    return filtered.slice(0, limit).map(this.mapToDirectoryListing);
  }

  private mapToDirectoryListing(data: any): DirectoryListing {
    return {
      id: data.id,
      businessId: data.business_id || data.businessId,
      listingTitle: data.listing_title || data.listingTitle,
      listingDescription: data.listing_description || data.listingDescription,
      tagline: data.tagline,
      coverImageUrl: data.cover_image_url || data.coverImageUrl,
      logoUrl: data.logo_url || data.logoUrl,
      publicEmail: data.public_email || data.publicEmail,
      publicPhone: data.public_phone || data.publicPhone,
      websiteUrl: data.website_url || data.websiteUrl,
      socialLinks: data.social_links || data.socialLinks || {},
      industry: data.industry,
      subIndustry: data.sub_industry || data.subIndustry,
      businessType: data.business_type || data.businessType,
      yearEstablished: data.year_established || data.yearEstablished,
      employeeCount: data.employee_count || data.employeeCount,
      address: data.address,
      city: data.city,
      province: data.province,
      postalCode: data.postal_code || data.postalCode,
      coordinates: data.coordinates,
      trustScore: data.trust_score || data.trustScore || 45,
      trustLevel: data.trust_level || data.trustLevel || 'BRONZE',
      verificationStatus: data.verification_status || data.verificationStatus || 'PENDING',
      isPublished: data.is_published !== undefined ? data.is_published : data.isPublished,
      isFeatured: data.is_featured !== undefined ? data.is_featured : data.isFeatured,
      isVerified: data.is_verified !== undefined ? data.is_verified : data.isVerified,
      visibility: data.visibility || 'PUBLIC',
      viewCount: data.view_count || data.viewCount || 0,
      categories: data.categories || [],
      tags: data.tags || [],
      services: data.services || [],
      operatingHours: data.operating_hours || data.operatingHours || {},
      createdAt: data.created_at || data.createdAt,
      updatedAt: data.updated_at || data.updatedAt,
      publishedAt: data.published_at || data.publishedAt,
      slug: data.slug || 'business-listing'
    };
  }
}

let directoryInstance: DirectoryService | null = null;

export function getDirectoryService(): DirectoryService {
  if (!directoryInstance) {
    directoryInstance = new DirectoryService();
  }
  return directoryInstance;
}

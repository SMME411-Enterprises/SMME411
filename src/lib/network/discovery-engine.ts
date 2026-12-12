// src/lib/network/discovery-engine.ts
//
// This used to return a hardcoded BusinessConnection array from every
// find*() method (suppliers/customers/partners/mentors/sameIndustry/
// sameLocation/recommended) regardless of which business was passed in --
// literally the same fake companies and "match %" scores for every caller.
// No supplier/customer/partner/mentor relationship or recommendation
// algorithm exists anywhere in this codebase, so those categories are
// dropped rather than faked. "Same industry" and "same area" ARE real,
// answerable queries against the public business_directory table (the
// same one public-site's own directory search already uses, via
// GET /api/public/directory) -- this now answers only those two.

export interface BusinessConnection {
  id: string;
  name: string;
  location?: string;
  trustScore?: number;
  trustLevel?: string;
  services?: string[];
}

export interface DiscoveredConnections {
  sameIndustry: BusinessConnection[];
  sameLocation: BusinessConnection[];
}

export interface DiscoveryProfile {
  id?: string;
  industry?: string;
  location?: string;
}

function mapListingToConnection(listing: any): BusinessConnection {
  return {
    id: listing.businessId || listing.id,
    name: listing.title || listing.businessId || 'Business',
    location: [listing.city, listing.province].filter(Boolean).join(', ') || undefined,
    trustScore: typeof listing.trustScore === 'number' ? listing.trustScore : undefined,
    trustLevel: listing.trustLevel || undefined,
    services: Array.isArray(listing.services) && listing.services.length > 0 ? listing.services : undefined
  };
}

export class BusinessDiscoveryEngine {
  async findConnections(profile: DiscoveryProfile): Promise<DiscoveredConnections> {
    const [sameIndustry, sameLocation] = await Promise.all([
      this.findSameIndustry(profile),
      this.findSameLocation(profile)
    ]);
    return { sameIndustry, sameLocation };
  }

  async findSameIndustry(profile: DiscoveryProfile): Promise<BusinessConnection[]> {
    if (!profile.industry) return [];
    const listings = await this.queryDirectory({ industry: profile.industry });
    return listings.filter(l => l.businessId !== profile.id).map(mapListingToConnection);
  }

  async findSameLocation(profile: DiscoveryProfile): Promise<BusinessConnection[]> {
    if (!profile.location) return [];
    const listings = await this.queryDirectory({ q: profile.location });
    return listings.filter(l => l.businessId !== profile.id).map(mapListingToConnection);
  }

  private async queryDirectory(params: Record<string, string>): Promise<any[]> {
    try {
      const qs = new URLSearchParams({ ...params, limit: '12' }).toString();
      const res = await fetch(`/api/public/directory?${qs}`);
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json.listings) ? json.listings : [];
    } catch {
      return [];
    }
  }
}

export const businessDiscoveryEngine = new BusinessDiscoveryEngine();

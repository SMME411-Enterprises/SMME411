// public-site/lib/api.ts
//
// Thin server-side client for the real backend/routes/public.js endpoints.
// Every function here fails soft (returns null/empty rather than throwing)
// so a page renders an honest "nothing here yet" state instead of crashing
// the whole route when the API is briefly unreachable during a build.

const API_URL = process.env.API_URL || 'http://localhost:3001';

export interface PublicStats {
  total_businesses: number;
  new_businesses_30d: number;
  total_funding_unlocked: number;
  businesses_funded: number;
  jobs_created: number;
  compliance_achieved: number;
  snapshot_date: string;
}

export interface DirectoryListing {
  id: string;
  businessId: string;
  slug: string;
  title: string;
  description: string;
  tagline: string;
  logoUrl: string;
  coverImageUrl: string;
  publicEmail: string;
  publicPhone: string;
  websiteUrl: string;
  industry: string;
  subIndustry: string;
  yearEstablished: number;
  employeeCount: number;
  city: string;
  province: string;
  trustScore: number;
  trustLevel: string;
  isVerified: boolean;
  isFeatured: boolean;
  categories: string[];
  services: string[];
  updatedAt: string;
  publishedAt: string | null;
}

export interface VerificationResult {
  valid: boolean;
  message?: string;
  businessName?: string;
  level?: string;
  trustScore?: number;
  issueDate?: string;
  expiryDate?: string;
  badge?: string;
}

async function safeFetchJson<T>(path: string, fallback: T, revalidateSeconds = 300): Promise<T> {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate: revalidateSeconds } });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export async function getPublicStats(): Promise<PublicStats | null> {
  const data = await safeFetchJson<{ success: boolean } & Partial<PublicStats>>('/api/public/stats', { success: false });
  if (!data.success) return null;
  return data as PublicStats & { success: true };
}

export async function getDirectoryListings(params?: {
  q?: string;
  province?: string;
  industry?: string;
  trustLevel?: string;
  limit?: number;
  offset?: number;
}): Promise<{ listings: DirectoryListing[]; total: number; hasMore: boolean }> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.province) query.set('province', params.province);
  if (params?.industry) query.set('industry', params.industry);
  if (params?.trustLevel) query.set('trustLevel', params.trustLevel);
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.offset) query.set('offset', String(params.offset));
  const qs = query.toString();

  const data = await safeFetchJson<{ success: boolean; listings?: DirectoryListing[]; total?: number; hasMore?: boolean }>(
    `/api/public/directory${qs ? `?${qs}` : ''}`,
    { success: false }
  );
  return {
    listings: data.listings || [],
    total: data.total || 0,
    hasMore: data.hasMore || false
  };
}

export async function getDirectoryListing(slug: string): Promise<DirectoryListing | null> {
  const data = await safeFetchJson<{ success: boolean; listing?: DirectoryListing }>(
    `/api/public/directory/${encodeURIComponent(slug)}`,
    { success: false }
  );
  return data.success ? data.listing || null : null;
}

export async function verifyCertificate(hash: string): Promise<VerificationResult | null> {
  const data = await safeFetchJson<{ success: boolean; valid?: boolean } & Partial<VerificationResult>>(
    `/api/public/verify/${encodeURIComponent(hash)}`,
    { success: false }
  );
  if (!data.success) return null;
  return data as VerificationResult;
}

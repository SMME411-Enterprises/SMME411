import { MetadataRoute } from 'next';
import { getDirectoryListings } from '../lib/api';

const SITE_URL = 'https://www.smme411.co.za';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/directory`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/blog`, changeFrequency: 'weekly', priority: 0.5 },
  ];

  // Real published listings only -- up to 1000 per sitemap file, which is
  // far beyond what a single <urlset> needs to stay well under the
  // (50,000 URL) sitemap spec limit for this platform's current scale.
  const { listings } = await getDirectoryListings({ limit: 1000 });
  const businessRoutes: MetadataRoute.Sitemap = listings.map((listing) => ({
    url: `${SITE_URL}/business/${listing.slug}`,
    lastModified: listing.updatedAt ? new Date(listing.updatedAt) : undefined,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...businessRoutes];
}

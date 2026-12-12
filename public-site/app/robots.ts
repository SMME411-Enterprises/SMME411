import { MetadataRoute } from 'next';

const SITE_URL = 'https://www.smme411.co.za';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/api/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

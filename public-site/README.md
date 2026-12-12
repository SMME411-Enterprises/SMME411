# SMME411 Public Landing Site (Next.js SSR)

This folder contains the Next.js public routes for **SMME411** (`/verify`, `/knowledge-hub`, and `/spaza`).

## Architecture Integration
- **Next.js (Public)** acts as the lightweight web frontend optimized for search engine indexing, social meta tags, and high-performance server-side rendering (SSR).
- **Vite/React SPA (Applications)** acts as the primary high-interaction dashboard environment for merchants and partners, proxied transparently under `/dashboard/*`.
- **Supabase** is utilized as the unified shared database layer ensuring absolute single-source-of-truth consistencies.

## Proxy Rules (`next.config.js`)
All user traffic hitting `/dashboard/*` or API coordinates on `/api/*` are reverse-proxied transparently to the rapid-rendering client-side Vite node and Express gateway:
```js
async rewrites() {
  return [
    {
      source: '/dashboard/:path*',
      destination: 'http://localhost:5173/dashboard/:path*',
    },
    {
      source: '/api/:path*',
      destination: 'http://localhost:3001/api/:path*',
    },
  ]
}
```

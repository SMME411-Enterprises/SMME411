# SMME411 Public Landing Site (Next.js SSR)

This folder contains the public-facing Next.js app for **SMME411**: the
marketing/directory/verification site, separate from the main Vite/React
dashboard in the repo root (`src/`). Real routes: `/`, `/about`, `/blog`,
`/business/[slug]`, `/directory`, `/verify/[id]`.

## Architecture Integration
- **Next.js (this app)** is the public, SEO-indexable site -- homepage
  stats, the business directory, public business profiles, and the
  certificate-verification page. Everything here is server-rendered and
  reads real data via `lib/api.ts` from the main backend's
  `backend/routes/public.js` endpoints.
- **Vite/React SPA** (`src/` in the repo root) is the authenticated
  trader/agent/admin dashboard, reverse-proxied under `/dashboard/*`.
- **Supabase** is the shared database both apps read from (this app only
  ever reaches it indirectly, through the main backend's public API).

## Running locally
```bash
npm install
npm run dev   # next dev -p 3002
```

## Required environment variables (production)
Set these to the real backend and dashboard hosts when deploying --
without them this app falls back to `http://localhost:3001`/
`http://localhost:5173`, which won't resolve on a separate production
host, and every page will render its honest "temporarily unavailable" /
empty-state fallback instead of real data. See
`../docs/deployment.md`'s "Deploying public-site" section.

- `API_URL` -- the main backend's base URL (read server-side only, see
  `lib/api.ts` and `next.config.js`'s `rewrites()`).
- `DASHBOARD_URL` -- the Vite dashboard's base URL, for the
  `/dashboard/*` reverse-proxy rule in `next.config.js`.

## Proxy Rules (`next.config.js`)
`/dashboard/*` and `/api/*` are reverse-proxied to the real dashboard and
backend hosts (from `DASHBOARD_URL`/`API_URL` above, not hardcoded):
```js
async rewrites() {
  const dashboardUrl = process.env.DASHBOARD_URL || 'http://localhost:5173'
  const apiUrl = process.env.API_URL || 'http://localhost:3001'
  return [
    { source: '/dashboard/:path*', destination: `${dashboardUrl}/dashboard/:path*` },
    { source: '/api/:path*', destination: `${apiUrl}/api/:path*` },
    { source: '/health', destination: `${apiUrl}/health` },
  ]
}
```

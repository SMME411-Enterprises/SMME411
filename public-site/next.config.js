/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // This app lives inside the SMME411 monorepo, which has its own
  // lockfile one level up -- without this Next.js guesses the workspace
  // root and warns on every build.
  turbopack: {
    root: __dirname,
  },

  // Image Optimization
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
    minimumCacheTTL: 60 * 60 * 24, // 24 hours
  },
  
  // Bundle Optimization
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // Performance (swcMinify removed -- SWC minification is the Next.js default since v15)
  compress: true,
  poweredByHeader: false,
  
  // Caching
  onDemandEntries: {
    maxInactiveAge: 60 * 60 * 1000,
    pagesBufferLength: 5,
  },
  
  // Experimental Features
  experimental: {
    scrollRestoration: true,
    // Set by the Next.js 16.4.4 -> 16.5.2 security upgrade (2026-12) so
    // Next.js's own tooling tracks that this app was upgraded for a
    // security advisory specifically.
    agentUpgrade: 'security',
  },

  async rewrites() {
    const dashboardUrl = process.env.DASHBOARD_URL || 'http://localhost:5173'
    const apiUrl = process.env.API_URL || 'http://localhost:3001'

    return [
      {
        source: '/dashboard/:path*',
        destination: `${dashboardUrl}/dashboard/:path*`,
      },
      {
        source: '/api/:path*',
        destination: `${apiUrl}/api/:path*`,
      },
      // Health check for monitoring
      {
        source: '/health',
        destination: `${apiUrl}/health`,
      }
    ]
  },
  
  // No `env` block here on purpose: DASHBOARD_URL/API_URL are only ever
  // read server-side (rewrites() above, lib/api.ts -- neither is imported
  // by a 'use client' component), and Next's `env` config key exists
  // specifically to inline values into the CLIENT bundle. Declaring them
  // there risked a future developer importing lib/api.ts (or API_URL
  // directly) from client code and silently shipping the internal
  // backend URL into the public JS bundle with no lint catching it.
  // Server components can read process.env.API_URL directly without this.

  // Headers for Security & Caching
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
        ],
      },
      {
        source: '/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // /_next/static/:path* is deliberately NOT overridden here --
      // Next.js already applies immutable caching to its own build
      // output, and a custom header for that path can interfere with
      // dev-mode behavior (Next.js warns on this during build).
    ];
  },
};

module.exports = nextConfig;

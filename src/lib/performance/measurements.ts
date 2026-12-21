// src/lib/performance/measurements.ts
//
// Not imported or enforced anywhere in the real app (zero real callers --
// same unwired-backlog-note category as terminology-guide.ts/naming-
// hierarchy.ts/unified-naming.ts/deduplication.ts, tracked in
// scripts/check-orphaned-files.js's KNOWN_ORPHANS). The `current` fields
// below used to hold specific-looking "measured baseline" numbers
// (pageLoad 1.2s, apiResponse 140ms, dashboardRender 0.65s, lighthouse 98)
// that were never actually measured by anything -- and directly
// contradicted this app's own real, CI-run Lighthouse scan
// (scripts/lighthouse-ci.js, lighthouse-report.json), which measured the
// home route's real performance score at 0.31 (31/100), not 98. Set to
// null here instead: honestly "not measured by this file" rather than a
// specific-looking number nothing backs. If this is ever wired up, it
// should read real numbers (the real Lighthouse report for the Lighthouse
// score, real RUM/APM data for the others), not a hand-typed constant.

export const PERFORMANCE_TARGETS = {
  // Page load
  pageLoad: {
    target: 2.0, // seconds
    current: null as number | null,
  },

  // API response
  apiResponse: {
    target: 200, // milliseconds
    current: null as number | null,
  },

  // Dashboard rendering
  dashboardRender: {
    target: 1.0, // seconds
    current: null as number | null,
  },

  // Lighthouse score -- the real, measured score lives in
  // lighthouse-report.json (produced by `npm run lighthouse`), not here.
  lighthouse: {
    target: 95,
    current: null as number | null,
  },
};

// These describe real, already-implemented platform features (rate
// limiting is defined in backend/server.js and used across backend/routes/,
// audit logging has a real audit_logs table, and role checks run
// throughout backend/routes/), not something this unwired file itself
// enforces.
export const SECURITY_CHECKS = {
  // Rate limiting
  rateLimiting: {
    enabled: true,
    maxRequests: 100,
    windowMs: 60000,
  },

  // Audit logging
  auditLogging: {
    enabled: true,
    retention: 90, // days
  },

  // Role permissions
  rolePermissions: {
    enabled: true,
    roles: ['admin', 'user', 'partner', 'municipality'],
  },
};

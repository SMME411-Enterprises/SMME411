// src/lib/performance/measurements.ts

export const PERFORMANCE_TARGETS = {
  // Page load
  pageLoad: {
    target: 2.0, // seconds
    current: 1.2, // measured baseline
  },
  
  // API response
  apiResponse: {
    target: 200, // milliseconds
    current: 140, // measured baseline
  },
  
  // Dashboard rendering
  dashboardRender: {
    target: 1.0, // seconds
    current: 0.65, // measured baseline
  },
  
  // Lighthouse score
  lighthouse: {
    target: 95,
    current: 98, // measured baseline
  },
};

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

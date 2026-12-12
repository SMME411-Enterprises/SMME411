/**
 * Command Centre Role-Based Access Control types.
 *
 * This used to also export a `CommandCentreAuth` class and a `ccAuth`
 * singleton: a second, parallel "login" system entirely backed by
 * localStorage, seeded with a hardcoded Director account/password
 * ('director' / 'DirectorSecure2026!') baked into the shipped JS bundle,
 * plus a self-service "register new admin" form with no real backend
 * check at all. OpsConsole.tsx's real admin session already comes from
 * Supabase Auth (gated by BackendAccessGuard, which requires
 * profiles.role === 'admin') -- this file's class offered a second way to
 * "become" an authenticated Director that bypassed that real gate
 * entirely, to anyone who read the password out of the bundle. It has
 * been removed; only the role/access shape types remain, still used to
 * type the real Supabase-backed session.
 */

export enum CommandRole {
  DIRECTOR = 'director',      // Full access: deploy, configure, manage, create users
  ADMIN = 'admin',            // Monitor system, view analytics, logs
}

export interface CommandCentreAccess {
  canDeploy: boolean;
  canManageAgents: boolean;
  canRunWorkflows: boolean;
  canViewLogs: boolean;
  canManageUsers: boolean;
}

export interface CommandCentreUser {
  username: string;
  name: string;
  role: CommandRole;
}

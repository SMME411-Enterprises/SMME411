import { supabase } from '../db/supabase';

export type FeatureFlag =
  | 'municipality_dashboard'
  | 'agency_portal'
  | 'public_directory'
  | 'funding_marketplace'
  | 'ai_coach'
  | 'offline_mode'
  | 'benchmarking'
  | 'success_stories';

export interface FeatureConfig {
  enabled: boolean;
  percentage?: number; // Gradual rollout (0-100)
  allowedUsers?: string[]; // Beta users
  allowedBusinesses?: string[]; // Pilot businesses
}

// Set default flags for active development -- available immediately so
// isEnabled() never has to wait on a network round-trip. Real, persisted
// values (supabase/migrations/483_create_feature_flags_table.sql) then
// overwrite these once loadFlags()'s DB read resolves.
const DEFAULTS: Record<FeatureFlag, FeatureConfig> = {
  municipality_dashboard: { enabled: true },
  agency_portal: { enabled: true },
  public_directory: { enabled: true },
  funding_marketplace: { enabled: true },
  ai_coach: { enabled: true },
  offline_mode: { enabled: true },
  benchmarking: { enabled: true },
  success_stories: { enabled: true }
};

class FeatureFlagService {
  private flags: Map<FeatureFlag, FeatureConfig> = new Map();

  constructor() {
    Object.entries(DEFAULTS).forEach(([key, val]) => {
      this.flags.set(key as FeatureFlag, val);
    });
    // Fire-and-forget: isEnabled() callers never awaited this before and
    // still don't have to -- they just keep reading whatever's in the map,
    // which these DB-loaded values overwrite once available.
    this.loadFlags();
  }

  // This used to set only the hardcoded defaults above with no real
  // persistence underneath -- every flag reset on every page
  // load/server restart, and setFlag() below only console.log'd instead
  // of ever actually saving anything. Now reads real, durable rows from
  // Supabase (falling back to the defaults already in the map, set in
  // the constructor above, if the table isn't reachable).
  private async loadFlags(): Promise<void> {
    try {
      const { data, error } = await supabase.from('feature_flags').select('*');
      if (error) throw error;
      for (const row of data || []) {
        this.flags.set(row.flag_key as FeatureFlag, {
          enabled: row.enabled,
          percentage: row.percentage ?? undefined,
          allowedUsers: row.allowed_users ?? undefined,
          allowedBusinesses: row.allowed_businesses ?? undefined
        });
      }
    } catch (e) {
      console.warn('[FeatureFlags] Could not load persisted flags from Supabase, using in-memory defaults', e);
    }
  }

  isEnabled(flag: FeatureFlag, userId?: string, businessId?: string): boolean {
    const config = this.flags.get(flag);
    if (!config) return false;
    if (!config.enabled) return false;

    // Percentage rollout
    if (config.percentage !== undefined && config.percentage < 100) {
      const hash = this.hashString(userId || businessId || '');
      if (hash > config.percentage) return false;
    }

    // User whitelist
    if (config.allowedUsers && userId && !config.allowedUsers.includes(userId)) {
      return false;
    }

    // Business whitelist
    if (config.allowedBusinesses && businessId && !config.allowedBusinesses.includes(businessId)) {
      return false;
    }

    return true;
  }

  async setFlag(flag: FeatureFlag, config: Partial<FeatureConfig>): Promise<void> {
    const current = this.flags.get(flag) || { enabled: false };
    const updated = { ...current, ...config };
    this.flags.set(flag, updated);
    await this.saveFlag(flag, updated);
  }

  private async saveFlag(flag: FeatureFlag, config: FeatureConfig): Promise<void> {
    const { error } = await supabase.from('feature_flags').upsert({
      flag_key: flag,
      enabled: config.enabled,
      percentage: config.percentage ?? null,
      allowed_users: config.allowedUsers ?? null,
      allowed_businesses: config.allowedBusinesses ?? null,
      updated_at: new Date().toISOString()
    });
    if (error) {
      console.error(`[FeatureFlags] Failed to persist flag "${flag}"`, error);
      throw error;
    }
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) % 100;
  }
}

export const featureFlags = new FeatureFlagService();

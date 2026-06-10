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

class FeatureFlagService {
  private flags: Map<FeatureFlag, FeatureConfig> = new Map();
  
  constructor() {
    this.loadFlags();
  }
  
  private loadFlags(): void {
    // Set default flags for active development
    const defaults: Record<FeatureFlag, FeatureConfig> = {
      municipality_dashboard: { enabled: true },
      agency_portal: { enabled: true },
      public_directory: { enabled: true },
      funding_marketplace: { enabled: true },
      ai_coach: { enabled: true },
      offline_mode: { enabled: true },
      benchmarking: { enabled: true },
      success_stories: { enabled: true }
    };

    Object.entries(defaults).forEach(([key, val]) => {
      this.flags.set(key as FeatureFlag, val);
    });
  }
  
  isEnabled(flag: FeatureFlag, userId?: string, businessId?: string): boolean {
    const config = this.flags.get(flag);
    if (!config) return false;
    if (!config.enabled) return false;
    
    // Percentage rollout
    if (config.percentage && config.percentage < 100) {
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
    this.flags.set(flag, { ...current, ...config });
    await this.saveFlag(flag, this.flags.get(flag)!);
  }
  
  private async saveFlag(flag: FeatureFlag, config: FeatureConfig): Promise<void> {
    // Simulated persistence logic
    console.log(`[Feature Flag] Saved flag: "${flag}" to runtime storage:`, config);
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

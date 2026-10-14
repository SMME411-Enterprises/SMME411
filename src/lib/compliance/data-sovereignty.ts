// src/lib/compliance/data-sovereignty.ts

import { supabase } from '../db/supabase';

export interface RegionStatus {
  compliant: boolean;
  currentRegion: string;
  recommendedRegion?: string;
  action?: string;
}

export class DataSovereignty {
  private async getSupabaseRegion(): Promise<string> {
    try {
      // Parse region from Supabase URL if possible
      const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
      if (supabaseUrl.includes('af-south-1')) {
        return 'af-south-1';
      }
    } catch (e) {
      // Ignore
    }
    return 'us-east-1'; // Default non-compliant fallback to trigger warning
  }
  
  async verifyRegion(): Promise<RegionStatus> {
    // Check Supabase region
    const region = await this.getSupabaseRegion();
    
    if (region !== 'af-south-1') {
      console.warn('⚠️ Data is hosted outside South Africa');
      console.warn('   Current region:', region);
      console.warn('   Recommended: af-south-1 (Cape Town)');
      
      return {
        compliant: false,
        currentRegion: region,
        recommendedRegion: 'af-south-1',
        action: 'Migrate to af-south-1 or update cross-border agreements'
      };
    }
    
    return { compliant: true, currentRegion: region };
  }
}

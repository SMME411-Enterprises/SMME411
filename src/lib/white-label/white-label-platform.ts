// src/lib/white-label/white-label-platform.ts
//
// createInstance() used to do zero real work -- it returned an in-memory
// object with a Date.now()-based id and a hardcoded placeholder domain,
// discarded the moment the caller was done with it. getInstance() was
// worse: it ignored the instanceId argument entirely and always returned
// the same hardcoded object naming a real bank ("Nedbank SMME Portal"),
// which meant every "Provision White-Label Tenant" click in
// ObsidianAdminHub.tsx claimed to have set up a live Nedbank enterprise
// portal that never existed.
//
// This now persists to a real white_label_instances table (see
// supabase/migrations/416_white_label_instances.sql) via the service-role
// client, the same pattern used by src/lib/agents/morning-operations.ts --
// so it can only run server-side (backend/routes/command-centre.js), not
// from the browser bundle.

import { createServerSupabaseClient } from '../supabase/serverClient';

export interface WhiteLabelConfig {
  name: string;
  brand: string;
  brandColor?: string;
  logo?: string;
  domain?: string;
  features?: string[];
  pricing?: { tier: string };
  fonts?: string[];
  createdBy?: string;
}

export interface Instance {
  id: string;
  name: string;
  brand: string;
  logo?: string;
  domain?: string;
  features?: string[];
  pricing?: { tier: string };
  createdAt: Date;
}

export interface Theme {
  colors: Record<string, string>;
  logo?: string;
  fonts: string[];
}

function rowToInstance(row: any): Instance {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    logo: row.logo_url || undefined,
    domain: row.domain || undefined,
    features: row.features || [],
    pricing: { tier: row.pricing_tier },
    createdAt: new Date(row.created_at),
  };
}

export class WhiteLabelPlatform {
  async createInstance(config: WhiteLabelConfig): Promise<Instance> {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('white_label_instances')
      .insert({
        name: config.name,
        brand: config.brand,
        brand_color: config.brandColor || null,
        logo_url: config.logo || null,
        domain: config.domain || null,
        features: config.features || ['trust_score', 'verification', 'ledger', 'funding'],
        pricing_tier: config.pricing?.tier || 'ENTERPRISE',
        created_by: config.createdBy || null,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to provision white-label instance: ${error.message}`);
    return rowToInstance(data);
  }

  async getInstance(instanceId: string): Promise<Instance | null> {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('white_label_instances')
      .select('*')
      .eq('id', instanceId)
      .maybeSingle();

    if (error) throw new Error(`Failed to load white-label instance: ${error.message}`);
    return data ? rowToInstance(data) : null;
  }

  async listInstances(): Promise<Instance[]> {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('white_label_instances')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to list white-label instances: ${error.message}`);
    return (data || []).map(rowToInstance);
  }

  async generateTheme(config: WhiteLabelConfig): Promise<Theme> {
    return {
      colors: {
        primary: config.brandColor || '#4F46E5',
        secondary: '#10B981',
        background: '#0F172A'
      },
      logo: config.logo || '/logo.png',
      fonts: config.fonts || ['Inter', 'system-ui'],
    };
  }
}

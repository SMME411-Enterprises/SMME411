// src/lib/tenant/TenantManager.ts (FIXED)

import { supabase } from '../db/supabase';

export interface Tenant {
  id: string;
  name: string;
  region: string;
  tier: 'INFORMAL' | 'GROWING_SMME' | 'ENTERPRISE';
  status: 'active' | 'inactive';
  created_at: Date;
  updated_at: Date;
}

export class TenantManager {
  
  // ✅ FIX: Use Supabase instead of localStorage
  
  async getAllTenants(): Promise<Tenant[]> {
    const { data, error } = await supabase
      .from('tenants')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }
  
  async getTenant(tenantId: string): Promise<Tenant | null> {
    const { data, error } = await supabase
      .from('tenants')
      .select('*')
      .eq('id', tenantId)
      .single();
    
    if (error) return null;
    return data;
  }
  
  async createTenant(tenantData: Omit<Tenant, 'id' | 'created_at' | 'updated_at'>): Promise<Tenant> {
    const { data, error } = await supabase
      .from('tenants')
      .insert({
        name: tenantData.name,
        region: tenantData.region,
        tier: tenantData.tier,
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
  
  async updateTenant(tenantId: string, updates: Partial<Tenant>): Promise<Tenant> {
    const { data, error } = await supabase
      .from('tenants')
      .update({
        ...updates,
        updated_at: new Date()
      })
      .eq('id', tenantId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
  
  async deleteTenant(tenantId: string): Promise<void> {
    // Soft delete
    const { error } = await supabase
      .from('tenants')
      .update({
        status: 'inactive',
        updated_at: new Date()
      })
      .eq('id', tenantId);
    
    if (error) throw error;
  }
}

export const tenantManager = new TenantManager();

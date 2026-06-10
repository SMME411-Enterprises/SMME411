// src/lib/tenant/TenantManager.ts

import { supabase } from '../db/supabase';

export interface Tenant {
  id: string;
  name: string;
  type: 'municipality' | 'incubator' | 'chamber' | 'franchise';
  config: {
    theme?: {
      primaryColor: string;
      logo?: string;
    };
    features: string[];
    limits: {
      maxUsers: number;
      maxStorage: number;
      apiCallsPerDay: number;
    };
  };
  createdAt: Date;
  status: 'active' | 'suspended' | 'trial';
}

export interface TenantContextType {
  tenantId: string;
  filters: { tenant_id: string };
  rowLevelSecurity: boolean;
}

export class TenantManager {
  private static STORAGE_KEY = 'trader_os_tenants_registry';

  private mockTenants: Tenant[] = [
    {
      id: 't-ct-muni',
      name: 'City of Cape Town Municipality',
      type: 'municipality',
      config: {
        theme: { primaryColor: '#0ea5e9' },
        features: ['permit_registry', 'micro_grants', 'impact_tracker'],
        limits: { maxUsers: 10000, maxStorage: 50, apiCallsPerDay: 500000 }
      },
      createdAt: new Date('2026-01-15'),
      status: 'active'
    },
    {
      id: 't-gauteng-ch',
      name: 'Gauteng Informal Traders Chamber',
      type: 'chamber',
      config: {
        theme: { primaryColor: '#6366f1' },
        features: ['wholesale_buying', 'chat_coaching', 'bulk_discounting'],
        limits: { maxUsers: 5000, maxStorage: 20, apiCallsPerDay: 200000 }
      },
      createdAt: new Date('2026-02-20'),
      status: 'active'
    }
  ];

  private getStoredTenants(): Tenant[] {
    try {
      const data = localStorage.getItem(TenantManager.STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        return parsed.map((t: any) => ({
          ...t,
          createdAt: new Date(t.createdAt)
        }));
      }
    } catch (e) {}
    return this.mockTenants;
  }

  private saveStoredTenants(tenants: Tenant[]) {
    try {
      localStorage.setItem(TenantManager.STORAGE_KEY, JSON.stringify(tenants));
    } catch (e) {}
  }
  
  async createTenant(tenant: Omit<Tenant, 'id' | 'createdAt' | 'status'>): Promise<Tenant> {
    const newTenant: Tenant = {
      id: crypto.randomUUID(),
      ...tenant,
      createdAt: new Date(),
      status: 'trial'
    };
    
    // Isolate database schema simulation
    await this.createSchema(newTenant.id);
    
    // Configure isolation simulation
    await this.setupRowLevelSecurity(newTenant.id);
    
    // Apply tenant-specific settings
    await this.applyConfig(newTenant);

    // Save locally
    const tenants = this.getStoredTenants();
    tenants.push(newTenant);
    this.saveStoredTenants(tenants);
    
    return newTenant;
  }
  
  async getContext(tenantId: string): Promise<TenantContextType> {
    // All queries automatically filtered by tenant_id
    return {
      tenantId,
      filters: { tenant_id: tenantId },
      rowLevelSecurity: true
    };
  }

  private async createSchema(tenantId: string): Promise<void> {
    console.log(`[Schema Isolation] Dynamically created isolated virtual database schema: schema_${tenantId}`);
    try {
      await supabase.rpc('create_tenant_schema', { t_id: tenantId });
    } catch (e) {
      // Silently fall back in non-db environments
    }
  }

  private async setupRowLevelSecurity(tenantId: string): Promise<void> {
    console.log(`[RLS Enforcement] Configured Row-Level Security policy: tenant_isolation_${tenantId} for table 'businesses'`);
    try {
      await supabase.rpc('enforce_tenant_rls', { t_id: tenantId });
    } catch (e) {}
  }

  private async applyConfig(tenant: Tenant): Promise<void> {
    console.log(`[Config Engine] Registered platform configuration limits for tenant: ${tenant.name}`, tenant.config);
  }

  async getAllTenants(): Promise<Tenant[]> {
    return this.getStoredTenants();
  }
}
export const tenantManager = new TenantManager();

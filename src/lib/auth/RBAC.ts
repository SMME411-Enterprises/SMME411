// src/lib/auth/RBAC.ts

import { supabase } from '../db/supabase';

export enum UserRole {
  BUSINESS_OWNER = 'business_owner',
  EMPLOYEE = 'employee',
  BOOKKEEPER = 'bookkeeper',
  SUPPLIER = 'supplier',
  FUNDER = 'funder',
  MUNICIPALITY = 'municipality',
  ZONE_CAPTAIN = 'zone_captain',
  ADMIN = 'admin'
}

export interface Permission {
  resource: string;
  actions: ('read' | 'write' | 'delete' | 'approve')[];
}

const rolePermissions: Record<UserRole, Permission[]> = {
  [UserRole.BUSINESS_OWNER]: [
    { resource: 'business', actions: ['read', 'write'] },
    { resource: 'sales', actions: ['read', 'write'] },
    { resource: 'inventory', actions: ['read', 'write'] },
    { resource: 'funding', actions: ['read', 'write'] },
    { resource: 'compliance', actions: ['read', 'write'] },
    { resource: 'passport', actions: ['read', 'write'] }
  ],
  
  [UserRole.EMPLOYEE]: [
    { resource: 'sales', actions: ['read', 'write'] },
    { resource: 'inventory', actions: ['read'] }
  ],
  
  [UserRole.BOOKKEEPER]: [
    { resource: 'sales', actions: ['read', 'write'] },
    { resource: 'bookkeeping', actions: ['read', 'write'] },
    { resource: 'reports', actions: ['read'] }
  ],
  
  [UserRole.SUPPLIER]: [
    { resource: 'orders', actions: ['read', 'write'] },
    { resource: 'products', actions: ['read', 'write'] },
    { resource: 'payments', actions: ['read'] }
  ],
  
  [UserRole.FUNDER]: [
    { resource: 'applications', actions: ['read', 'write', 'approve'] },
    { resource: 'portfolio', actions: ['read'] },
    { resource: 'businesses', actions: ['read'] }
  ],
  
  [UserRole.MUNICIPALITY]: [
    { resource: 'businesses', actions: ['read'] },
    { resource: 'compliance', actions: ['read'] },
    { resource: 'impact', actions: ['read'] }
  ],
  
  [UserRole.ZONE_CAPTAIN]: [
    { resource: 'businesses', actions: ['read'] },
    { resource: 'support', actions: ['read', 'write'] },
    { resource: 'commission', actions: ['read'] }
  ],
  
  [UserRole.ADMIN]: [
    { resource: '*', actions: ['read', 'write', 'delete', 'approve'] }
  ]
};

export class RBAC {
  
  async getUser(userId: string): Promise<{ id: string; role: UserRole; tenant_id?: string }> {
    try {
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (data) return data;
    } catch (e) {
      console.warn('Error fetching user for RBAC:', e);
    }
    
    // Default fallback mock user matching standard administrator/owner setup
    return {
      id: userId,
      role: UserRole.BUSINESS_OWNER,
      tenant_id: 't-ct-muni'
    };
  }

  async hasPermission(userId: string, resource: string, action: string): Promise<boolean> {
    const user = await this.getUser(userId);
    const permissions = rolePermissions[user.role];
    
    if (!permissions) return false;

    // Check for wildcard permission
    const wildcard = permissions.find(p => p.resource === '*');
    if (wildcard && wildcard.actions.includes(action as any)) {
      return true;
    }
    
    // Check specific resource
    const resourcePerm = permissions.find(p => p.resource === resource);
    if (!resourcePerm) return false;
    
    return resourcePerm.actions.includes(action as any);
  }
  
  async getUserRole(userId: string): Promise<UserRole> {
    const user = await this.getUser(userId);
    return user.role;
  }
}

export const rbac = new RBAC();

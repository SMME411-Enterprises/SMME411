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

  // Returns null -- never a synthesized identity -- when the lookup fails
  // (network/DB error) or simply finds no row for userId. This used to fall
  // back to a hardcoded mock user (role: BUSINESS_OWNER, tenant_id:
  // 't-ct-muni') on EITHER case, which meant any userId -- including one
  // that doesn't exist at all -- was silently treated as an authorized
  // BUSINESS_OWNER rather than denied. Callers (hasPermission/getUserRole
  // below) must treat null as "deny", not "default to some role".
  async getUser(userId: string): Promise<{ id: string; role: UserRole; tenant_id?: string } | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.warn('RBAC.getUser: lookup failed, denying access:', error.message);
        return null;
      }
      if (!data) {
        console.warn('RBAC.getUser: no user row found for id, denying access:', userId);
        return null;
      }
      return data;
    } catch (e) {
      console.warn('RBAC.getUser: lookup threw, denying access:', e);
      return null;
    }
  }

  async hasPermission(userId: string, resource: string, action: string): Promise<boolean> {
    const user = await this.getUser(userId);
    if (!user) return false;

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

  // Returns null (deny) rather than a role when the user can't be resolved
  // -- see getUser's comment above. Previously this returned
  // getUser()'s role unconditionally, which meant it inherited the same
  // fail-open mock-user bug for any unresolvable userId.
  async getUserRole(userId: string): Promise<UserRole | null> {
    const user = await this.getUser(userId);
    return user ? user.role : null;
  }
}

export const rbac = new RBAC();

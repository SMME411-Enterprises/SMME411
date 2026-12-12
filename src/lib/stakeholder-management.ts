import { supabase } from './db/supabase';

export type StakeholderCategory =
  | 'smme_owner'
  | 'field_agent'
  | 'corporate_sponsor'
  | 'municipal_officer'
  | 'investor_funder'
  | 'ecosystem_partner'
  | 'system_admin'
  | 'wholesaler_supplier';

export type StakeholderStatus = 'active' | 'pending_verification' | 'suspended' | 'archived' | 'under_review';

export interface Stakeholder {
  id: string;
  name: string;
  category: StakeholderCategory;
  organization: string;
  email: string;
  phone: string;
  region: string;
  roleTitle: string;
  status: StakeholderStatus;
  trustScore: number;
  kycTier: 'tier1' | 'tier2' | 'tier3' | 'tier4';
  cipcNumber?: string;
  sarsTaxPin?: string;
  assignedDistrict?: string;
  creditAllocationZar?: number;
  apiQuotaMonthly?: number;
  permissions: string[];
  notes?: string;
  onboardedAt: string;
  lastActiveAt: string;
  removedAt?: string;
  removalReason?: string;
}

export interface GovernanceAuditLog {
  id: string;
  timestamp: string;
  action: 'ONBOARD' | 'UPDATE' | 'REMOVE' | 'RESTORE' | 'SYSTEM_CONFIG_CHANGE' | 'PERMISSIONS_OVERRIDE';
  targetType: 'STAKEHOLDER' | 'SYSTEM_RULE' | 'FEATURE_FLAG';
  targetId: string;
  targetName: string;
  details: string;
  executedBy: string;
  severity: 'info' | 'warning' | 'critical';
}

// Row shape in public.governance_stakeholders
// (supabase/migrations/484_create_governance_tables.sql) -> Stakeholder
function rowToStakeholder(row: any): Stakeholder {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    organization: row.organization,
    email: row.email,
    phone: row.phone || '',
    region: row.region || '',
    roleTitle: row.role_title || '',
    status: row.status,
    trustScore: row.trust_score,
    kycTier: row.kyc_tier,
    cipcNumber: row.cipc_number || undefined,
    sarsTaxPin: row.sars_tax_pin || undefined,
    assignedDistrict: row.assigned_district || undefined,
    creditAllocationZar: row.credit_allocation_zar ?? undefined,
    apiQuotaMonthly: row.api_quota_monthly ?? undefined,
    permissions: row.permissions || [],
    notes: row.notes || undefined,
    onboardedAt: row.onboarded_at,
    lastActiveAt: row.last_active_at,
    removedAt: row.removed_at || undefined,
    removalReason: row.removal_reason || undefined
  };
}

function rowToAuditLog(row: any): GovernanceAuditLog {
  return {
    id: row.id,
    timestamp: row.created_at,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    targetName: row.target_name,
    details: row.details,
    executedBy: row.executed_by,
    severity: row.severity
  };
}

// This whole module used to be pure localStorage (safeStorage) -- every
// onboard/update/remove/restore/logAudit call was per-browser only, with
// no real effect on any other session, user, or device (OwnerGovernanceHub.tsx
// disclosed exactly that). Now backed by real, admin-RLS-protected Supabase
// tables (governance_stakeholders, governance_audit_logs). Every method is
// now async -- callers (OwnerGovernanceHub.tsx) already await them.
export const stakeholderStore = {
  getAll: async (): Promise<Stakeholder[]> => {
    const { data, error } = await supabase
      .from('governance_stakeholders')
      .select('*')
      .order('onboarded_at', { ascending: false });
    if (error) {
      console.warn('[stakeholderStore] Failed to read stakeholders', error);
      return [];
    }
    return (data || []).map(rowToStakeholder);
  },

  getById: async (id: string): Promise<Stakeholder | undefined> => {
    const { data, error } = await supabase
      .from('governance_stakeholders')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) return undefined;
    return rowToStakeholder(data);
  },

  onboard: async (
    data: Omit<Stakeholder, 'id' | 'onboardedAt' | 'lastActiveAt'>,
    operator: string = 'Executive Owner'
  ): Promise<Stakeholder> => {
    const now = new Date().toISOString();
    const { data: inserted, error } = await supabase
      .from('governance_stakeholders')
      .insert({
        name: data.name,
        category: data.category,
        organization: data.organization,
        email: data.email,
        phone: data.phone,
        region: data.region,
        role_title: data.roleTitle,
        status: data.status || 'active',
        trust_score: data.trustScore,
        kyc_tier: data.kycTier,
        cipc_number: data.cipcNumber ?? null,
        sars_tax_pin: data.sarsTaxPin ?? null,
        assigned_district: data.assignedDistrict ?? null,
        credit_allocation_zar: data.creditAllocationZar ?? null,
        api_quota_monthly: data.apiQuotaMonthly ?? null,
        permissions: data.permissions,
        notes: data.notes ?? null,
        onboarded_at: now,
        last_active_at: now
      })
      .select()
      .single();
    if (error || !inserted) {
      throw new Error(error?.message || 'Failed to onboard stakeholder');
    }

    const newStakeholder = rowToStakeholder(inserted);

    await stakeholderStore.logAudit({
      action: 'ONBOARD',
      targetType: 'STAKEHOLDER',
      targetId: newStakeholder.id,
      targetName: `${newStakeholder.name} (${newStakeholder.organization})`,
      details: `Onboarded new ${newStakeholder.category.replace('_', ' ')} with role "${newStakeholder.roleTitle}" in ${newStakeholder.region}. Assigned KYC Tier: ${newStakeholder.kycTier.toUpperCase()}.`,
      executedBy: operator,
      severity: 'info'
    });

    return newStakeholder;
  },

  update: async (
    id: string,
    partial: Partial<Stakeholder>,
    operator: string = 'Executive Owner'
  ): Promise<Stakeholder | null> => {
    const patch: Record<string, any> = { last_active_at: new Date().toISOString() };
    if (partial.name !== undefined) patch.name = partial.name;
    if (partial.category !== undefined) patch.category = partial.category;
    if (partial.organization !== undefined) patch.organization = partial.organization;
    if (partial.email !== undefined) patch.email = partial.email;
    if (partial.phone !== undefined) patch.phone = partial.phone;
    if (partial.region !== undefined) patch.region = partial.region;
    if (partial.roleTitle !== undefined) patch.role_title = partial.roleTitle;
    if (partial.status !== undefined) patch.status = partial.status;
    if (partial.trustScore !== undefined) patch.trust_score = partial.trustScore;
    if (partial.kycTier !== undefined) patch.kyc_tier = partial.kycTier;
    if (partial.cipcNumber !== undefined) patch.cipc_number = partial.cipcNumber ?? null;
    if (partial.sarsTaxPin !== undefined) patch.sars_tax_pin = partial.sarsTaxPin ?? null;
    if (partial.assignedDistrict !== undefined) patch.assigned_district = partial.assignedDistrict ?? null;
    if (partial.creditAllocationZar !== undefined) patch.credit_allocation_zar = partial.creditAllocationZar ?? null;
    if (partial.apiQuotaMonthly !== undefined) patch.api_quota_monthly = partial.apiQuotaMonthly ?? null;
    if (partial.permissions !== undefined) patch.permissions = partial.permissions;
    if (partial.notes !== undefined) patch.notes = partial.notes ?? null;

    const { data: updatedRow, error } = await supabase
      .from('governance_stakeholders')
      .update(patch)
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error || !updatedRow) return null;

    const updated = rowToStakeholder(updatedRow);

    await stakeholderStore.logAudit({
      action: 'UPDATE',
      targetType: 'STAKEHOLDER',
      targetId: updated.id,
      targetName: `${updated.name} (${updated.organization})`,
      details: `Modified stakeholder profile & permissions. Fields updated: ${Object.keys(partial).join(', ')}.`,
      executedBy: operator,
      severity: 'info'
    });

    return updated;
  },

  remove: async (
    id: string,
    reason: string = 'Administrative removal by Executive Owner',
    operator: string = 'Executive Owner'
  ): Promise<boolean> => {
    const existing = await stakeholderStore.getById(id);
    if (!existing) return false;

    // Root owner account can never be removed from this UI.
    if (existing.email === 'thokozaninkwanyana113@gmail.com' && existing.category === 'system_admin') {
      console.warn('Cannot remove the root platform owner account.');
      return false;
    }

    const { error } = await supabase
      .from('governance_stakeholders')
      .update({
        status: 'archived',
        removed_at: new Date().toISOString(),
        removal_reason: reason
      })
      .eq('id', id);
    if (error) {
      console.warn('[stakeholderStore] Failed to remove stakeholder', error);
      return false;
    }

    await stakeholderStore.logAudit({
      action: 'REMOVE',
      targetType: 'STAKEHOLDER',
      targetId: existing.id,
      targetName: `${existing.name} (${existing.organization})`,
      details: `Offboarded & removed stakeholder from system access. Reason: "${reason}". Access revoked immediately.`,
      executedBy: operator,
      severity: 'critical'
    });

    return true;
  },

  restore: async (
    id: string,
    operator: string = 'Executive Owner'
  ): Promise<boolean> => {
    const existing = await stakeholderStore.getById(id);
    if (!existing) return false;

    const { error } = await supabase
      .from('governance_stakeholders')
      .update({
        status: 'active',
        removed_at: null,
        removal_reason: null,
        last_active_at: new Date().toISOString()
      })
      .eq('id', id);
    if (error) {
      console.warn('[stakeholderStore] Failed to restore stakeholder', error);
      return false;
    }

    await stakeholderStore.logAudit({
      action: 'RESTORE',
      targetType: 'STAKEHOLDER',
      targetId: existing.id,
      targetName: `${existing.name} (${existing.organization})`,
      details: `Restored stakeholder system access and privileges to Active status.`,
      executedBy: operator,
      severity: 'warning'
    });

    return true;
  },

  // Audit Logs
  getAuditLogs: async (): Promise<GovernanceAuditLog[]> => {
    const { data, error } = await supabase
      .from('governance_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) {
      console.warn('[stakeholderStore] Failed to read audit logs', error);
      return [];
    }
    return (data || []).map(rowToAuditLog);
  },

  logAudit: async (log: Omit<GovernanceAuditLog, 'id' | 'timestamp'>): Promise<void> => {
    const { error } = await supabase.from('governance_audit_logs').insert({
      action: log.action,
      target_type: log.targetType,
      target_id: log.targetId,
      target_name: log.targetName,
      details: log.details,
      executed_by: log.executedBy,
      severity: log.severity
    });
    if (error) {
      console.warn('[stakeholderStore] Failed to persist audit log', error);
    }
  },

  exportCsv: async (): Promise<string> => {
    const list = await stakeholderStore.getAll();
    const headers = [
      'Stakeholder ID',
      'Full Name',
      'Category',
      'Organization',
      'Role Title',
      'Email',
      'Phone',
      'Region',
      'Status',
      'Trust Score',
      'KYC Tier',
      'CIPC Number',
      'SARS Pin',
      'Credit Allocation (ZAR)',
      'Onboarded Date',
      'Last Active'
    ];

    const rows = list.map(s => [
      `"${s.id}"`,
      `"${s.name}"`,
      `"${s.category}"`,
      `"${s.organization}"`,
      `"${s.roleTitle}"`,
      `"${s.email}"`,
      `"${s.phone}"`,
      `"${s.region}"`,
      `"${s.status}"`,
      s.trustScore,
      `"${s.kycTier}"`,
      `"${s.cipcNumber || ''}"`,
      `"${s.sarsTaxPin || ''}"`,
      s.creditAllocationZar || 0,
      `"${s.onboardedAt}"`,
      `"${s.lastActiveAt}"`
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }
};

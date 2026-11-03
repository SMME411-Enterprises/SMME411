import { safeStorage } from './safeStorage';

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

const STORAGE_KEY_STAKEHOLDERS = 'smme411_governance_stakeholders_v1';
const STORAGE_KEY_AUDIT_LOGS = 'smme411_governance_audit_logs_v1';

// Used to seed 7 additional entirely fabricated stakeholder records
// (invented names, emails, SA ID-shaped tax pins, CIPC numbers) alongside
// the real owner's own record below -- every stat this module's consumers
// render (stakeholder counts, "% verified rate", category breakdowns) was
// inflated by that fake roster, with no disclosure that most of the
// directory was invented. Seeds with just the real owner's own record now;
// real stakeholders are added via stakeholderStore.onboard() as they're
// actually onboarded.
const INITIAL_STAKEHOLDERS: Stakeholder[] = [
  {
    id: 'stk-001',
    name: 'Thokozani Nkwanyana',
    category: 'system_admin',
    organization: 'SMME411 National Core',
    email: 'thokozaninkwanyana113@gmail.com',
    phone: '+27 82 555 0199',
    region: 'National / All Provinces',
    roleTitle: 'Master System Owner & Executive Director',
    status: 'active',
    trustScore: 1000,
    kycTier: 'tier4',
    cipcNumber: 'K2023/910244/07',
    permissions: ['*'],
    notes: 'Platform Owner & Executive Authority. Unrestricted system-wide governance access.',
    onboardedAt: '2026-01-01T08:00:00.000Z',
    lastActiveAt: new Date().toISOString()
  }
];

export const stakeholderStore = {
  getAll: (): Stakeholder[] => {
    try {
      const raw = safeStorage.getItem(STORAGE_KEY_STAKEHOLDERS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('[stakeholderStore] Failed to read stakeholders', e);
    }
    // Pre-seed
    safeStorage.setItem(STORAGE_KEY_STAKEHOLDERS, JSON.stringify(INITIAL_STAKEHOLDERS));
    return INITIAL_STAKEHOLDERS;
  },

  getById: (id: string): Stakeholder | undefined => {
    const list = stakeholderStore.getAll();
    return list.find(s => s.id === id);
  },

  onboard: (
    data: Omit<Stakeholder, 'id' | 'onboardedAt' | 'lastActiveAt'>,
    operator: string = 'Executive Owner'
  ): Stakeholder => {
    const list = stakeholderStore.getAll();
    const newStakeholder: Stakeholder = {
      ...data,
      id: `stk-${Math.floor(100 + Math.random() * 900)}-${Date.now().toString().slice(-4)}`,
      onboardedAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      status: data.status || 'active'
    };

    const updated = [newStakeholder, ...list];
    safeStorage.setItem(STORAGE_KEY_STAKEHOLDERS, JSON.stringify(updated));

    // Log Audit
    stakeholderStore.logAudit({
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

  update: (
    id: string,
    partial: Partial<Stakeholder>,
    operator: string = 'Executive Owner'
  ): Stakeholder | null => {
    const list = stakeholderStore.getAll();
    const index = list.findIndex(s => s.id === id);
    if (index === -1) return null;

    const existing = list[index];
    const updated: Stakeholder = {
      ...existing,
      ...partial,
      lastActiveAt: new Date().toISOString()
    };

    list[index] = updated;
    safeStorage.setItem(STORAGE_KEY_STAKEHOLDERS, JSON.stringify(list));

    // Log Audit
    stakeholderStore.logAudit({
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

  remove: (
    id: string,
    reason: string = 'Administrative removal by Executive Owner',
    operator: string = 'Executive Owner'
  ): boolean => {
    const list = stakeholderStore.getAll();
    const index = list.findIndex(s => s.id === id);
    if (index === -1) return false;

    const existing = list[index];
    
    // Check if this is the root owner
    if (existing.email === 'thokozaninkwanyana113@gmail.com' && existing.category === 'system_admin') {
      console.warn('Cannot remove the root platform owner account.');
      return false;
    }

    // Mark as archived / removed
    existing.status = 'archived';
    existing.removedAt = new Date().toISOString();
    existing.removalReason = reason;

    safeStorage.setItem(STORAGE_KEY_STAKEHOLDERS, JSON.stringify(list));

    // Log Audit
    stakeholderStore.logAudit({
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

  restore: (
    id: string,
    operator: string = 'Executive Owner'
  ): boolean => {
    const list = stakeholderStore.getAll();
    const index = list.findIndex(s => s.id === id);
    if (index === -1) return false;

    const existing = list[index];
    existing.status = 'active';
    delete existing.removedAt;
    delete existing.removalReason;
    existing.lastActiveAt = new Date().toISOString();

    safeStorage.setItem(STORAGE_KEY_STAKEHOLDERS, JSON.stringify(list));

    stakeholderStore.logAudit({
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
  getAuditLogs: (): GovernanceAuditLog[] => {
    try {
      const raw = safeStorage.getItem(STORAGE_KEY_AUDIT_LOGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('[stakeholderStore] Failed to read audit logs', e);
    }
    // Used to seed 2 fake historical governance actions that never
    // happened (one referencing a stakeholder that no longer exists,
    // see INITIAL_STAKEHOLDERS above) -- honest empty until a real
    // governance action is logged via logAudit().
    return [];
  },

  logAudit: (log: Omit<GovernanceAuditLog, 'id' | 'timestamp'>): void => {
    const logs = stakeholderStore.getAuditLogs();
    const newLog: GovernanceAuditLog = {
      ...log,
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString()
    };
    const updated = [newLog, ...logs].slice(0, 200); // Keep last 200 logs
    safeStorage.setItem(STORAGE_KEY_AUDIT_LOGS, JSON.stringify(updated));
  },

  exportCsv: (): string => {
    const list = stakeholderStore.getAll();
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

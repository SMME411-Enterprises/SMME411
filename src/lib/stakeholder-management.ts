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
  },
  {
    id: 'stk-002',
    name: 'Sipho Zulu',
    category: 'smme_owner',
    organization: 'Zulu Kasi Spaza Enterprises',
    email: 'sipho@zulukasi.co.za',
    phone: '+27 71 892 4101',
    region: 'Gauteng (Soweto)',
    roleTitle: 'Spaza Shop Owner & General Dealer',
    status: 'active',
    trustScore: 785,
    kycTier: 'tier2',
    cipcNumber: 'K2023912831',
    sarsTaxPin: '9928104882',
    assignedDistrict: 'Ward 44, Soweto',
    creditAllocationZar: 25000,
    permissions: ['pos_access', 'ledger_write', 'funder_view', 'procure_pool'],
    notes: 'Active informal trader transitioning to banked compliance stage.',
    onboardedAt: '2026-02-10T09:30:00.000Z',
    lastActiveAt: '2026-08-28T14:15:00.000Z'
  },
  {
    id: 'stk-003',
    name: 'Nomusa Khumalo',
    category: 'field_agent',
    organization: 'SMME411 Field Verification Squad',
    email: 'nomusa.agent@smme411.co.za',
    phone: '+27 83 401 9923',
    region: 'Gauteng (Johannesburg South)',
    roleTitle: 'Senior Field Compliance Agent',
    status: 'active',
    trustScore: 920,
    kycTier: 'tier3',
    assignedDistrict: 'Johannesburg South & Soweto',
    permissions: ['field_scan', 'nfc_audit', 'merchant_onboard', 'sync_verify'],
    notes: 'Certified field auditor for township business biometric & NFC verifications.',
    onboardedAt: '2026-03-01T11:00:00.000Z',
    lastActiveAt: '2026-08-30T10:45:00.000Z'
  },
  {
    id: 'stk-004',
    name: 'Lwazi Mkhize',
    category: 'municipal_officer',
    organization: 'City of Cape Town - Economic Growth Directorate',
    email: 'lwazi.mkhize@capetown.gov.za',
    phone: '+27 21 400 1111',
    region: 'Western Cape (Cape Town Metro)',
    roleTitle: 'Director of Informal Trade & Urban Licencing',
    status: 'active',
    trustScore: 950,
    kycTier: 'tier4',
    assignedDistrict: 'Sub-council 11 & Mitchells Plain',
    permissions: ['permit_issue', 'zoning_audit', 'municipal_reports', 'bay_allocation'],
    notes: 'Municipal portal administrator integrating informal trader permit clearances.',
    onboardedAt: '2026-02-18T14:20:00.000Z',
    lastActiveAt: '2026-08-29T16:00:00.000Z'
  },
  {
    id: 'stk-005',
    name: 'Sarah Mendelson',
    category: 'investor_funder',
    organization: 'Ubuntu Growth SMME Debt Fund',
    email: 'sarah.m@ubuntugrowth.co.za',
    phone: '+27 11 280 4000',
    region: 'National / SADC',
    roleTitle: 'Principal Investment Officer',
    status: 'active',
    trustScore: 980,
    kycTier: 'tier4',
    creditAllocationZar: 15000000,
    permissions: ['funder_due_diligence', 'cohort_analytics', 'deal_room', 'capital_disburse'],
    notes: 'Institutional capital partner underwritten by SMME411 DNA trust score ledger.',
    onboardedAt: '2026-01-20T10:00:00.000Z',
    lastActiveAt: '2026-08-31T09:12:00.000Z'
  },
  {
    id: 'stk-006',
    name: 'Kagiso Modise',
    category: 'corporate_sponsor',
    organization: 'Standard Bank Township Enterprise Dev',
    email: 'kagiso.modise@standardbank.co.za',
    phone: '+27 11 636 9111',
    region: 'National',
    roleTitle: 'Head of Inclusive SME Banking & Sponsorships',
    status: 'active',
    trustScore: 990,
    kycTier: 'tier4',
    permissions: ['sponsor_dashboard', 'co_branding', 'bank_link_monitor', 'csr_grant_admin'],
    notes: 'Corporate sponsor supporting 5,000 subsidized trader POS terminals.',
    onboardedAt: '2026-02-01T08:30:00.000Z',
    lastActiveAt: '2026-08-28T11:20:00.000Z'
  },
  {
    id: 'stk-007',
    name: 'Deon van der Merwe',
    category: 'wholesaler_supplier',
    organization: 'Kasi Bulk FMCG Distro Hub',
    email: 'deon@kasibulk.co.za',
    phone: '+27 11 888 2300',
    region: 'Gauteng & Free State',
    roleTitle: 'Chief Logistics & Supply Chain Director',
    status: 'active',
    trustScore: 880,
    kycTier: 'tier3',
    cipcNumber: 'K2018/342109/07',
    permissions: ['procure_publish', 'order_fulfillment', 'pallet_pricing', 'rebate_management'],
    notes: 'Primary bulk goods wholesaler supplying pooled orders to spaza clusters.',
    onboardedAt: '2026-03-15T09:00:00.000Z',
    lastActiveAt: '2026-08-27T17:30:00.000Z'
  },
  {
    id: 'stk-008',
    name: 'Zanele Dlamini',
    category: 'ecosystem_partner',
    organization: 'SEDA / DSBD SMME Incubation Hub',
    email: 'zdlamini@seda.org.za',
    phone: '+27 12 441 1000',
    region: 'KwaZulu-Natal (Durban / eThekwini)',
    roleTitle: 'Regional Program Manager',
    status: 'active',
    trustScore: 940,
    kycTier: 'tier4',
    permissions: ['academy_publish', 'grant_recommend', 'compliance_verify'],
    notes: 'Government enterprise development partner managing grant incubators.',
    onboardedAt: '2026-02-25T13:00:00.000Z',
    lastActiveAt: '2026-08-25T15:40:00.000Z'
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
    return [
      {
        id: 'log-seed-1',
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
        action: 'SYSTEM_CONFIG_CHANGE',
        targetType: 'SYSTEM_RULE',
        targetId: 'sys-rule-kyc',
        targetName: 'Auto KYC Trust Threshold',
        details: 'Owner calibrated automated micro-capital grant threshold to 750 points.',
        executedBy: 'Thokozani Nkwanyana (Owner)',
        severity: 'info'
      },
      {
        id: 'log-seed-2',
        timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
        action: 'ONBOARD',
        targetType: 'STAKEHOLDER',
        targetId: 'stk-005',
        targetName: 'Sarah Mendelson (Ubuntu Growth Fund)',
        details: 'Approved institutional debt fund portal credentials with R15M allocation.',
        executedBy: 'Thokozani Nkwanyana (Owner)',
        severity: 'info'
      }
    ];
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

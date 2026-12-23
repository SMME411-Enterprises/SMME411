import React, { useState, useEffect, useMemo } from 'react';
import {
  Crown,
  ShieldCheck,
  Users,
  UserPlus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Lock,
  Unlock,
  Building2,
  Coins,
  MapPin,
  Download,
  Sliders,
  Sparkles,
  Zap,
  Radio,
  Layers,
  FileText
} from 'lucide-react';
import {
  Stakeholder,
  StakeholderCategory,
  StakeholderStatus,
  GovernanceAuditLog,
  stakeholderStore
} from '../../lib/stakeholder-management';
import {
  SystemGovernanceConfig,
  SystemOperatingMode,
  systemGovernanceStore,
  DEFAULT_CONFIG as DEFAULT_SYSTEM_CONFIG
} from '../../lib/system-governance';
import { StakeholdersTab, CategoryLabelInfo, StatusLabelInfo } from './governance/StakeholdersTab';
import { SystemConfigTab } from './governance/SystemConfigTab';
import { FeatureFlagsTab } from './governance/FeatureFlagsTab';
import { AuditLogsTab } from './governance/AuditLogsTab';
import { OnboardStakeholderModal, StakeholderFormData } from './governance/OnboardStakeholderModal';
import { EditStakeholderModal } from './governance/EditStakeholderModal';
import { RemoveStakeholderModal } from './governance/RemoveStakeholderModal';

interface OwnerGovernanceHubProps {
  onTriggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateTab?: (tab: string) => void;
}

// This component used to be ~1700 lines with all four tabs and three
// modals inlined -- flagged in the duplication/size audit as too large
// to navigate or review safely. Split into src/components/admin/governance/*
// (one file per tab + one per modal), all pure presentation; every real
// stakeholderStore/systemGovernanceStore call and all shared state stays
// here, the only place that talks to those stores.
export const OwnerGovernanceHub: React.FC<OwnerGovernanceHubProps> = ({
  onTriggerNotification,
  onNavigateTab: _onNavigateTab
}) => {
  // Navigation Subtabs
  const [activeTab, setActiveTab] = useState<'stakeholders' | 'system_config' | 'feature_flags' | 'audit_logs'>('stakeholders');

  // State Stores. systemConfig starts at DEFAULT_SYSTEM_CONFIG (not a
  // sync call into the now-async systemGovernanceStore) and is replaced
  // by the real persisted row once refreshData()'s load resolves below.
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>([]);
  const [systemConfig, setSystemConfig] = useState<SystemGovernanceConfig>(DEFAULT_SYSTEM_CONFIG);
  const [auditLogs, setAuditLogs] = useState<GovernanceAuditLog[]>([]);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'trust_high' | 'name_asc' | 'org_asc'>('newest');

  // Modals & Drawers
  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false);
  const [editingStakeholder, setEditingStakeholder] = useState<Stakeholder | null>(null);
  const [removingStakeholder, setRemovingStakeholder] = useState<Stakeholder | null>(null);
  const [removalReason, setRemovalReason] = useState('Administrative offboarding by Executive Owner');
  const [isConfigSaving, setIsConfigSaving] = useState(false);

  // Form State for Onboard / Edit
  const [formData, setFormData] = useState<StakeholderFormData>({
    name: '',
    category: 'smme_owner',
    organization: '',
    email: '',
    phone: '',
    region: 'Gauteng (Soweto)',
    roleTitle: '',
    status: 'active',
    trustScore: 750,
    kycTier: 'tier2',
    cipcNumber: '',
    sarsTaxPin: '',
    assignedDistrict: '',
    creditAllocationZar: 10000,
    permissions: ['pos_access', 'ledger_write'],
    notes: ''
  });

  // Load state on mount
  const refreshData = async () => {
    const [stakeholderList, config, logs] = await Promise.all([
      stakeholderStore.getAll(),
      systemGovernanceStore.getConfig(),
      stakeholderStore.getAuditLogs()
    ]);
    setStakeholders(stakeholderList);
    setSystemConfig(config);
    setAuditLogs(logs);
  };

  useEffect(() => {
    refreshData();
  }, []);

  const notify = (title: string, desc: string, type: 'success' | 'alert' | 'info' = 'info') => {
    if (onTriggerNotification) {
      onTriggerNotification(title, desc, type);
    }
  };

  // Filtered & Sorted Stakeholders
  const filteredStakeholders = useMemo(() => {
    return stakeholders.filter(s => {
      // Category filter
      if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;
      // Status filter
      if (selectedStatus !== 'all' && s.status !== selectedStatus) return false;
      // Region filter
      if (selectedRegion !== 'all' && !s.region.toLowerCase().includes(selectedRegion.toLowerCase())) return false;
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = s.name.toLowerCase().includes(q);
        const matchOrg = s.organization.toLowerCase().includes(q);
        const matchEmail = s.email.toLowerCase().includes(q);
        const matchPhone = s.phone.includes(q);
        const matchCipc = s.cipcNumber?.toLowerCase().includes(q);
        const matchId = s.id.toLowerCase().includes(q);
        const matchRole = s.roleTitle.toLowerCase().includes(q);
        if (!matchName && !matchOrg && !matchEmail && !matchPhone && !matchCipc && !matchId && !matchRole) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.onboardedAt).getTime() - new Date(a.onboardedAt).getTime();
      if (sortBy === 'trust_high') return b.trustScore - a.trustScore;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'org_asc') return a.organization.localeCompare(b.organization);
      return 0;
    });
  }, [stakeholders, selectedCategory, selectedStatus, selectedRegion, searchQuery, sortBy]);

  // Statistics Summary
  const stats = useMemo(() => {
    const total = stakeholders.length;
    const active = stakeholders.filter(s => s.status === 'active').length;
    const pending = stakeholders.filter(s => s.status === 'pending_verification' || s.status === 'under_review').length;
    const suspended = stakeholders.filter(s => s.status === 'suspended' || s.status === 'archived').length;
    const categoriesCount = {
      smme_owner: stakeholders.filter(s => s.category === 'smme_owner').length,
      field_agent: stakeholders.filter(s => s.category === 'field_agent').length,
      corporate_sponsor: stakeholders.filter(s => s.category === 'corporate_sponsor').length,
      municipal_officer: stakeholders.filter(s => s.category === 'municipal_officer').length,
      investor_funder: stakeholders.filter(s => s.category === 'investor_funder').length,
      wholesaler_supplier: stakeholders.filter(s => s.category === 'wholesaler_supplier').length,
      system_admin: stakeholders.filter(s => s.category === 'system_admin').length
    };
    return { total, active, pending, suspended, categoriesCount };
  }, [stakeholders]);

  // Handlers for Onboarding
  const handleOpenOnboard = () => {
    setFormData({
      name: '',
      category: 'smme_owner',
      organization: '',
      email: '',
      phone: '',
      region: 'Gauteng (Soweto)',
      roleTitle: '',
      status: 'active',
      trustScore: 750,
      kycTier: 'tier2',
      cipcNumber: '',
      sarsTaxPin: '',
      assignedDistrict: '',
      creditAllocationZar: 10000,
      permissions: ['pos_access', 'ledger_write', 'funder_view'],
      notes: ''
    });
    setIsOnboardModalOpen(true);
  };

  const handleSaveOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.organization.trim() || !formData.email.trim()) {
      notify('Missing Fields', 'Please specify stakeholder name, organization, and email.', 'alert');
      return;
    }

    try {
      const created = await stakeholderStore.onboard({
        name: formData.name.trim(),
        category: formData.category,
        organization: formData.organization.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        region: formData.region,
        roleTitle: formData.roleTitle.trim() || getDefaultRoleTitle(formData.category),
        status: formData.status,
        trustScore: Number(formData.trustScore) || 750,
        kycTier: formData.kycTier,
        cipcNumber: formData.cipcNumber.trim() || undefined,
        sarsTaxPin: formData.sarsTaxPin.trim() || undefined,
        assignedDistrict: formData.assignedDistrict.trim() || undefined,
        creditAllocationZar: Number(formData.creditAllocationZar) || 0,
        permissions: formData.permissions,
        notes: formData.notes.trim() || undefined
      });

      setIsOnboardModalOpen(false);
      refreshData();
      notify(
        'Stakeholder Onboarded Successfully 👑',
        `Registered ${created.name} (${created.organization}) with role "${created.roleTitle}" in the real governance registry -- note this is a governance record only, not a login-capable account (no Supabase Auth user is created).`,
        'success'
      );
    } catch (err: any) {
      notify('Onboarding Error', err?.message || 'Failed to onboard stakeholder.', 'alert');
    }
  };

  // Handlers for Editing
  const handleOpenEdit = (s: Stakeholder) => {
    setEditingStakeholder(s);
    setFormData({
      name: s.name,
      category: s.category,
      organization: s.organization,
      email: s.email,
      phone: s.phone,
      region: s.region,
      roleTitle: s.roleTitle,
      status: s.status,
      trustScore: s.trustScore,
      kycTier: s.kycTier,
      cipcNumber: s.cipcNumber || '',
      sarsTaxPin: s.sarsTaxPin || '',
      assignedDistrict: s.assignedDistrict || '',
      creditAllocationZar: s.creditAllocationZar || 0,
      permissions: s.permissions || [],
      notes: s.notes || ''
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStakeholder) return;

    try {
      const updated = await stakeholderStore.update(editingStakeholder.id, {
        name: formData.name.trim(),
        category: formData.category,
        organization: formData.organization.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        region: formData.region,
        roleTitle: formData.roleTitle.trim(),
        status: formData.status,
        trustScore: Number(formData.trustScore),
        kycTier: formData.kycTier,
        cipcNumber: formData.cipcNumber.trim() || undefined,
        sarsTaxPin: formData.sarsTaxPin.trim() || undefined,
        assignedDistrict: formData.assignedDistrict.trim() || undefined,
        creditAllocationZar: Number(formData.creditAllocationZar) || 0,
        permissions: formData.permissions,
        notes: formData.notes.trim() || undefined
      });

      setEditingStakeholder(null);
      refreshData();
      notify(
        'Stakeholder Updated ✏️',
        `Successfully updated record and privileges for ${updated?.name}.`,
        'success'
      );
    } catch (err: any) {
      notify('Update Error', err?.message || 'Failed to update stakeholder.', 'alert');
    }
  };

  // Handlers for Removing
  const handleConfirmRemove = async () => {
    if (!removingStakeholder) return;
    const success = await stakeholderStore.remove(removingStakeholder.id, removalReason);
    if (success) {
      notify(
        'Stakeholder Access Revoked 🚫',
        `Removed ${removingStakeholder.name} (${removingStakeholder.organization}) from the real governance registry -- note this is a governance record only; no real login/auth account exists here to revoke.`,
        'alert'
      );
    } else {
      notify('Action Blocked', 'Cannot remove root master system owner account.', 'alert');
    }
    setRemovingStakeholder(null);
    setRemovalReason('Administrative offboarding by Executive Owner');
    await refreshData();
  };

  const handleRestore = async (id: string) => {
    const success = await stakeholderStore.restore(id);
    if (success) {
      notify('Stakeholder Restored ✓', 'Restored access and privileges to Active status.', 'success');
      await refreshData();
    }
  };

  // Toggle Stakeholder Status (Quick Action)
  const handleToggleStatus = async (s: Stakeholder) => {
    const newStatus: StakeholderStatus = s.status === 'active' ? 'suspended' : 'active';
    await stakeholderStore.update(s.id, { status: newStatus });
    notify(
      `Stakeholder ${newStatus === 'active' ? 'Activated' : 'Suspended'}`,
      `Updated status for ${s.name} to ${newStatus.toUpperCase()}.`,
      newStatus === 'active' ? 'success' : 'alert'
    );
    await refreshData();
  };

  // System Config Updates
  const handleSaveSystemConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsConfigSaving(true);
    try {
      await systemGovernanceStore.updateConfig(systemConfig);
      notify(
        'System Governance Saved ⚡',
        `Platform operating mode updated to: ${systemConfig.systemMode.toUpperCase()}. All rules and fee parameters committed to the real governance config -- note no other backend route reads or enforces these values yet, so this records the platform's intended policy rather than actively changing live transaction behavior.`,
        'success'
      );
      await refreshData();
    } catch (err: any) {
      notify('Save Failed', err?.message || 'Failed to save system config.', 'alert');
    } finally {
      setIsConfigSaving(false);
    }
  };

  const handleResetSystemDefaults = async () => {
    const res = await systemGovernanceStore.resetToDefaults();
    setSystemConfig(res);
    notify('Reset Completed', 'Restored system parameters to factory baseline.', 'info');
  };

  // Feature Flag Toggle. These module-level flags (pointOfSaleLedger,
  // kazangVasTerminals, etc.) are a separate system from the real
  // src/lib/features/FeatureFlags.ts that MunicipalityOS.tsx actually
  // gates rendering on -- nothing in the real POS/Kazang/etc. routes
  // reads these specific keys, so persisting them for real (which this
  // now does) is not the same as them actually controlling anything yet.
  const handleToggleFlag = async (key: keyof SystemGovernanceConfig['featureFlags'], enabled: boolean) => {
    await systemGovernanceStore.toggleFeatureFlag(key, enabled);
    await refreshData();
    notify(
      'Feature Flag Updated 🎛️',
      `Module "${key}" is now ${enabled ? 'ENABLED' : 'DISABLED'} and saved to the real governance config -- no real route currently reads this specific flag, so this records intent rather than actively gating that module's behavior yet.`,
      'info'
    );
  };

  // Export CSV
  const handleExportCsv = async () => {
    const csvContent = await stakeholderStore.exportCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `SMME411_Stakeholders_Roster_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('CSV Export Generated 📥', 'Downloaded full system stakeholder roster to CSV format.', 'success');
  };

  // Permission toggles helper for forms
  const togglePermission = (perm: string) => {
    setFormData(prev => {
      const exists = prev.permissions.includes(perm);
      return {
        ...prev,
        permissions: exists ? prev.permissions.filter(p => p !== perm) : [...prev.permissions, perm]
      };
    });
  };

  function getDefaultRoleTitle(cat: StakeholderCategory): string {
    switch (cat) {
      case 'smme_owner': return 'Spaza Shop Trader';
      case 'field_agent': return 'Field Compliance Verification Agent';
      case 'corporate_sponsor': return 'Corporate Enterprise Partner Lead';
      case 'municipal_officer': return 'Informal Trade Directorate Inspector';
      case 'investor_funder': return 'Managing Partner / Investment Officer';
      case 'ecosystem_partner': return 'SMME Incubation Program Director';
      case 'wholesaler_supplier': return 'FMCG Wholesaler Hub Manager';
      case 'system_admin': return 'Executive Platform Administrator';
      default: return 'Stakeholder Member';
    }
  }

  const categoryLabels: Record<StakeholderCategory, CategoryLabelInfo> = {
    smme_owner: { label: 'SMME Trader', badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', icon: <Building2 className="w-3.5 h-3.5" /> },
    field_agent: { label: 'Field Agent', badgeClass: 'bg-blue-500/10 text-blue-400 border-blue-500/30', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    corporate_sponsor: { label: 'Corporate Sponsor', badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/30', icon: <Coins className="w-3.5 h-3.5" /> },
    municipal_officer: { label: 'Municipal Officer', badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/30', icon: <MapPin className="w-3.5 h-3.5" /> },
    investor_funder: { label: 'Investor / DFI', badgeClass: 'bg-purple-500/10 text-purple-400 border-purple-500/30', icon: <Sparkles className="w-3.5 h-3.5" /> },
    ecosystem_partner: { label: 'Ecosystem Partner', badgeClass: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30', icon: <Layers className="w-3.5 h-3.5" /> },
    wholesaler_supplier: { label: 'Wholesale Supplier', badgeClass: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30', icon: <Building2 className="w-3.5 h-3.5" /> },
    system_admin: { label: 'System Admin / Owner', badgeClass: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30', icon: <Crown className="w-3.5 h-3.5" /> }
  };

  const statusLabels: Record<StakeholderStatus, StatusLabelInfo> = {
    active: { label: 'Active', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', icon: <CheckCircle2 className="w-3 h-3 text-emerald-400" /> },
    pending_verification: { label: 'Pending KYC', badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40', icon: <Clock className="w-3 h-3 text-amber-400" /> },
    under_review: { label: 'Under Review', badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/40', icon: <RefreshCw className="w-3 h-3 text-blue-400" /> },
    suspended: { label: 'Suspended', badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40', icon: <AlertTriangle className="w-3 h-3 text-rose-400" /> },
    archived: { label: 'Archived / Removed', badgeClass: 'bg-slate-700/40 text-slate-400 border-slate-700', icon: <XCircle className="w-3 h-3 text-slate-400" /> }
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans" id="owner-governance-hub-root">
      {/* EXECUTIVE MASTER CONTROL BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/80 border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Glow ambient background accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="bg-gradient-to-r from-amber-500/20 to-amber-600/20 text-amber-300 border border-amber-500/40 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                Executive Owner Authority
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider border flex items-center gap-1.5 ${
                systemConfig.systemMode === 'production' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                systemConfig.systemMode === 'maintenance' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                systemConfig.systemMode === 'emergency_lock' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' :
                'bg-blue-500/20 text-blue-300 border-blue-500/40'
              }`}>
                <Radio className={`w-3.5 h-3.5 ${systemConfig.systemMode === 'production' ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
                Mode: {systemConfig.systemMode.toUpperCase()}
              </span>
              <span className="bg-slate-800/80 text-slate-300 border border-slate-700 px-3 py-1 rounded-full text-xs font-mono">
                {systemConfig.systemVersion}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight font-display flex items-center gap-3">
              Platform Stakeholder Governance & System Control
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Executive suite for the Owner to onboard, configure, audit, or remove any stakeholder across the ecosystem, and calibrate platform fees, KYC engines and feature flags.
            </p>
            <p className="text-[10.5px] text-amber-300/90 bg-amber-950/30 border border-amber-500/20 rounded-lg px-3 py-2 max-w-3xl leading-relaxed flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>Stakeholder records, system settings, feature flags and audit logs here are now saved to the real, admin-only governance tables (not just this browser), so they're visible across sessions and devices for any admin. Note two things this still doesn't do: onboarding/removing a stakeholder here creates no real login/auth account, and the module feature flags and system mode below record intended policy only -- no other backend route currently reads or enforces them, so toggling one doesn't yet change live transaction behavior elsewhere in the app.</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenOnboard}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-amber-500/20 hover:scale-102 active:scale-98 transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Onboard Stakeholder</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2.5 bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>Export Roster</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const newMode: SystemOperatingMode = systemConfig.systemMode === 'emergency_lock' ? 'production' : 'emergency_lock';
                await systemGovernanceStore.updateConfig({ systemMode: newMode });
                await refreshData();
                notify(
                  newMode === 'emergency_lock' ? '🚨 Emergency System Lock Engaged' : 'System Production Mode Resumed ✓',
                  newMode === 'emergency_lock' ? 'Saved to the real governance config, but no backend route checks system_mode yet, so transactions elsewhere are NOT actually blocked.' : 'Saved to the real governance config; production mode restored.',
                  newMode === 'emergency_lock' ? 'alert' : 'success'
                );
              }}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                systemConfig.systemMode === 'emergency_lock'
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400 shadow-lg shadow-rose-600/30'
                  : 'bg-slate-800 hover:bg-slate-800 text-rose-400 border-rose-500/30'
              }`}
            >
              {systemConfig.systemMode === 'emergency_lock' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{systemConfig.systemMode === 'emergency_lock' ? 'Unlock System' : 'Emergency Lock'}</span>
            </button>
          </div>
        </div>

        {/* METRICS SUMMARY STRIP */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <div className="bg-slate-950/60 border border-slate-800/60 p-3 rounded-2xl">
            <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">Total Stakeholders</span>
            <span className="text-xl font-black text-slate-100 font-mono">{stats.total}</span>
            <span className="text-[9px] text-slate-400 block">Registered entities</span>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/60 p-3 rounded-2xl">
            <span className="text-[10px] font-mono uppercase text-emerald-400 block font-bold">Active Operators</span>
            <span className="text-xl font-black text-emerald-300 font-mono">{stats.active}</span>
            <span className="text-[9px] text-emerald-400/80 block">{Math.round((stats.active / Math.max(1, stats.total)) * 100)}% active</span>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/60 p-3 rounded-2xl">
            <span className="text-[10px] font-mono uppercase text-amber-400 block font-bold">Pending Review</span>
            <span className="text-xl font-black text-amber-300 font-mono">{stats.pending}</span>
            <span className="text-[9px] text-amber-400/80 block">Awaiting KYC</span>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/60 p-3 rounded-2xl">
            <span className="text-[10px] font-mono uppercase text-rose-400 block font-bold">Suspended / Removed</span>
            <span className="text-xl font-black text-rose-300 font-mono">{stats.suspended}</span>
            <span className="text-[9px] text-rose-400/80 block">Access restricted</span>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/60 p-3 rounded-2xl">
            <span className="text-[10px] font-mono uppercase text-indigo-400 block font-bold">Platform Fee</span>
            <span className="text-xl font-black text-indigo-300 font-mono">{systemConfig.platformCommissionRatePct}%</span>
            <span className="text-[9px] text-indigo-400/80 block">R0 Free Advantage</span>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/60 p-3 rounded-2xl">
            <span className="text-[10px] font-mono uppercase text-yellow-400 block font-bold">Grant Min Trust</span>
            <span className="text-xl font-black text-yellow-300 font-mono">{systemConfig.minimumTrustScoreForGrants}</span>
            <span className="text-[9px] text-yellow-400/80 block">Auto-match score</span>
          </div>
        </div>
      </div>

      {/* TOP NAVIGATION SUBTABS */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('stakeholders')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'stakeholders'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black'
              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Stakeholders Directory ({stats.total})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('system_config')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'system_config'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black'
              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>System-Wide Rules & Overrides</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('feature_flags')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'feature_flags'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black'
              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Module Feature Flags (8)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit_logs')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'audit_logs'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black'
              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Executive Audit Trail ({auditLogs.length})</span>
        </button>
      </div>

      {activeTab === 'stakeholders' && (
        <StakeholdersTab
          filteredStakeholders={filteredStakeholders}
          categoryLabels={categoryLabels}
          statusLabels={statusLabels}
          categoriesCount={stats.categoriesCount}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onEdit={handleOpenEdit}
          onToggleStatus={handleToggleStatus}
          onRestore={handleRestore}
          onRequestRemove={setRemovingStakeholder}
        />
      )}

      {activeTab === 'system_config' && (
        <SystemConfigTab
          systemConfig={systemConfig}
          setSystemConfig={setSystemConfig}
          isConfigSaving={isConfigSaving}
          onSubmit={handleSaveSystemConfig}
          onResetDefaults={handleResetSystemDefaults}
        />
      )}

      {activeTab === 'feature_flags' && (
        <FeatureFlagsTab featureFlags={systemConfig.featureFlags} onToggleFlag={handleToggleFlag} />
      )}

      {activeTab === 'audit_logs' && (
        <AuditLogsTab auditLogs={auditLogs} onRefresh={refreshData} />
      )}

      {isOnboardModalOpen && (
        <OnboardStakeholderModal
          isOpen={isOnboardModalOpen}
          onClose={() => setIsOnboardModalOpen(false)}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleSaveOnboard}
          togglePermission={togglePermission}
          getDefaultRoleTitle={getDefaultRoleTitle}
        />
      )}

      {editingStakeholder && (
        <EditStakeholderModal
          editingStakeholder={editingStakeholder}
          onClose={() => setEditingStakeholder(null)}
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleSaveEdit}
        />
      )}

      {removingStakeholder && (
        <RemoveStakeholderModal
          removingStakeholder={removingStakeholder}
          removalReason={removalReason}
          setRemovalReason={setRemovalReason}
          onCancel={() => setRemovingStakeholder(null)}
          onConfirm={handleConfirmRemove}
        />
      )}
    </div>
  );
};

export default OwnerGovernanceHub;

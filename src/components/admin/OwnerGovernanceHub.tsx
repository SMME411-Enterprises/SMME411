import React, { useState, useEffect, useMemo } from 'react';
import { ModalShell } from '../ui/ModalShell';
import {
  Crown,
  ShieldCheck,
  Users,
  UserPlus,
  Trash2,
  Edit3,
  Search,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Settings,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Lock,
  Unlock,
  Building2,
  Coins,
  MapPin,
  Mail,
  Phone,
  ArrowUpRight,
  FileText,
  Sliders,
  Check,
  X,
  Sparkles,
  Zap,
  Save,
  Radio,
  Eye,
  RotateCcw,
  Layers,
  HelpCircle,
  ExternalLink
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

interface OwnerGovernanceHubProps {
  onTriggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  onNavigateTab?: (tab: string) => void;
}

export const OwnerGovernanceHub: React.FC<OwnerGovernanceHubProps> = ({
  onTriggerNotification,
  onNavigateTab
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
  const [formData, setFormData] = useState({
    name: '',
    category: 'smme_owner' as StakeholderCategory,
    organization: '',
    email: '',
    phone: '',
    region: 'Gauteng (Soweto)',
    roleTitle: '',
    status: 'active' as StakeholderStatus,
    trustScore: 750,
    kycTier: 'tier2' as 'tier1' | 'tier2' | 'tier3' | 'tier4',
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

  const categoryLabels: Record<StakeholderCategory, { label: string; badgeClass: string; icon: React.ReactNode }> = {
    smme_owner: { label: 'SMME Trader', badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', icon: <Building2 className="w-3.5 h-3.5" /> },
    field_agent: { label: 'Field Agent', badgeClass: 'bg-blue-500/10 text-blue-400 border-blue-500/30', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    corporate_sponsor: { label: 'Corporate Sponsor', badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/30', icon: <Coins className="w-3.5 h-3.5" /> },
    municipal_officer: { label: 'Municipal Officer', badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/30', icon: <MapPin className="w-3.5 h-3.5" /> },
    investor_funder: { label: 'Investor / DFI', badgeClass: 'bg-purple-500/10 text-purple-400 border-purple-500/30', icon: <Sparkles className="w-3.5 h-3.5" /> },
    ecosystem_partner: { label: 'Ecosystem Partner', badgeClass: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30', icon: <Layers className="w-3.5 h-3.5" /> },
    wholesaler_supplier: { label: 'Wholesale Supplier', badgeClass: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30', icon: <Building2 className="w-3.5 h-3.5" /> },
    system_admin: { label: 'System Admin / Owner', badgeClass: 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30', icon: <Crown className="w-3.5 h-3.5" /> }
  };

  const statusLabels: Record<StakeholderStatus, { label: string; badgeClass: string; icon: React.ReactNode }> = {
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

      {/* TAB 1: STAKEHOLDER DIRECTORY & ROSTER */}
      {activeTab === 'stakeholders' && (
        <div className="space-y-4">
          {/* Filter and Search Bar */}
          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search stakeholders by Name, Org, Email, Phone, CIPC, or District..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/50 pl-10 pr-4 py-2 rounded-xl text-xs text-slate-100 placeholder-slate-500 outline-none font-sans"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Category selector */}
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 outline-none font-sans"
              >
                <option value="all">All Stakeholder Categories</option>
                <option value="smme_owner">SMME Traders / Spazas ({stats.categoriesCount.smme_owner})</option>
                <option value="field_agent">Field Verification Agents ({stats.categoriesCount.field_agent})</option>
                <option value="corporate_sponsor">Corporate Sponsors ({stats.categoriesCount.corporate_sponsor})</option>
                <option value="municipal_officer">Municipal Officers ({stats.categoriesCount.municipal_officer})</option>
                <option value="investor_funder">Investors / DFIs ({stats.categoriesCount.investor_funder})</option>
                <option value="wholesaler_supplier">Wholesale Suppliers ({stats.categoriesCount.wholesaler_supplier})</option>
                <option value="system_admin">System Admins ({stats.categoriesCount.system_admin})</option>
              </select>

              {/* Status selector */}
              <select
                value={selectedStatus}
                onChange={e => setSelectedStatus(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 outline-none font-sans"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="pending_verification">Pending KYC</option>
                <option value="under_review">Under Review</option>
                <option value="suspended">Suspended</option>
                <option value="archived">Archived / Removed</option>
              </select>

              {/* Sort selector */}
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 outline-none font-sans"
              >
                <option value="newest">Sort: Newest Onboarded</option>
                <option value="trust_high">Sort: Trust Score (High-Low)</option>
                <option value="name_asc">Sort: Name (A-Z)</option>
                <option value="org_asc">Sort: Organization (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Stakeholder Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStakeholders.map(stakeholder => {
              const catInfo = categoryLabels[stakeholder.category] || categoryLabels.smme_owner;
              const statusInfo = statusLabels[stakeholder.status] || statusLabels.active;
              const isRootOwner = stakeholder.email === 'thokozaninkwanyana113@gmail.com';

              return (
                <div
                  key={stakeholder.id}
                  className={`bg-slate-900/90 border rounded-2xl p-5 shadow-xl transition-all flex flex-col justify-between gap-4 relative group ${
                    stakeholder.status === 'archived'
                      ? 'border-slate-800 opacity-60 bg-slate-950/40'
                      : stakeholder.status === 'suspended'
                      ? 'border-rose-500/40 bg-rose-950/10'
                      : isRootOwner
                      ? 'border-amber-500/50 bg-gradient-to-b from-slate-900 to-amber-950/20'
                      : 'border-slate-800 hover:border-slate-700 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Header line: category & status */}
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border flex items-center gap-1 ${catInfo.badgeClass}`}>
                        {catInfo.icon}
                        <span>{catInfo.label}</span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider border flex items-center gap-1 ${statusInfo.badgeClass}`}>
                          {statusInfo.icon}
                          <span>{statusInfo.label}</span>
                        </span>
                        {isRootOwner && (
                          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 p-1 rounded-md" title="Root Master Owner">
                            <Crown className="w-3 h-3 text-amber-400" />
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Name and Organization */}
                    <div>
                      <h3 className="text-base font-extrabold text-slate-100 flex items-center gap-1.5 group-hover:text-amber-300 transition-colors">
                        {stakeholder.name}
                      </h3>
                      <p className="text-xs font-semibold text-slate-300 font-sans">{stakeholder.organization}</p>
                      <p className="text-[11px] text-amber-400/90 font-mono mt-0.5">{stakeholder.roleTitle}</p>
                    </div>

                    {/* Location, Contacts & IDs */}
                    <div className="space-y-1.5 text-xs text-slate-400 border-t border-slate-800/80 pt-2.5 font-sans">
                      <div className="flex items-center gap-2 text-[11px]">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{stakeholder.region} {stakeholder.assignedDistrict ? `• ${stakeholder.assignedDistrict}` : ''}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <a href={`mailto:${stakeholder.email}`} className="text-indigo-400 hover:underline truncate">
                          {stakeholder.email}
                        </a>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <a href={`https://wa.me/${stakeholder.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">
                          {stakeholder.phone}
                        </a>
                      </div>
                      {stakeholder.cipcNumber && (
                        <div className="flex items-center justify-between text-[10px] font-mono bg-slate-950/60 px-2 py-1 rounded border border-slate-800/80">
                          <span className="text-slate-500">CIPC Reg:</span>
                          <span className="text-slate-300 font-bold">{stakeholder.cipcNumber}</span>
                        </div>
                      )}
                    </div>

                    {/* Trust Score & KYC Tier */}
                    <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-xs font-mono">
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase block">Trust Score</span>
                        <span className="text-sm font-black text-amber-400">{stakeholder.trustScore} / 1000</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] text-slate-500 uppercase block">KYC Tier</span>
                        <span className="text-xs font-bold text-emerald-400 uppercase bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          {stakeholder.kycTier}
                        </span>
                      </div>
                    </div>

                    {/* Removal reason notice if archived */}
                    {stakeholder.removalReason && stakeholder.status === 'archived' && (
                      <div className="p-2 bg-rose-950/30 border border-rose-800/40 rounded-xl text-[10px] text-rose-300 font-sans">
                        <span className="font-bold font-mono uppercase block text-rose-400">Offboard Reason:</span>
                        {stakeholder.removalReason}
                      </div>
                    )}
                  </div>

                  {/* Action Controls for Owner */}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(stakeholder)}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Edit Stakeholder"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                        <span>Edit</span>
                      </button>

                      {stakeholder.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(stakeholder)}
                          disabled={isRootOwner}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                            stakeholder.status === 'active'
                              ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          } ${isRootOwner ? 'opacity-40 cursor-not-allowed' : ''}`}
                          title={stakeholder.status === 'active' ? 'Suspend Stakeholder' : 'Activate Stakeholder'}
                        >
                          {stakeholder.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>{stakeholder.status === 'active' ? 'Suspend' : 'Activate'}</span>
                        </button>
                      )}
                    </div>

                    <div>
                      {stakeholder.status === 'archived' ? (
                        <button
                          type="button"
                          onClick={() => handleRestore(stakeholder.id)}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Restore</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isRootOwner}
                          onClick={() => setRemovingStakeholder(stakeholder)}
                          className={`p-1.5 text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600 rounded-lg transition-all cursor-pointer border border-rose-500/20 ${
                            isRootOwner ? 'opacity-30 cursor-not-allowed hover:bg-transparent' : ''
                          }`}
                          title={isRootOwner ? 'Cannot remove platform owner' : 'Offboard & Remove Stakeholder'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredStakeholders.length === 0 && (
              <div className="col-span-full py-12 text-center bg-slate-900/40 border border-slate-800 rounded-2xl space-y-3">
                <Users className="w-8 h-8 text-slate-500 mx-auto" />
                <h4 className="text-sm font-bold text-slate-300">No stakeholders match active filters</h4>
                <p className="text-xs text-slate-500">Try broadening your search query or reset category filters.</p>
                <button
                  type="button"
                  onClick={() => { setSearchQuery(''); setSelectedCategory('all'); setSelectedStatus('all'); }}
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SYSTEM-WIDE RULES & OVERRIDES */}
      {activeTab === 'system_config' && (
        <form onSubmit={handleSaveSystemConfig} className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-amber-400" />
                  System Operations & Platform Governance Rules
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Adjust global thresholds, fee schedules, KYC engines, and compliance pipelines across South Africa.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await systemGovernanceStore.resetToDefaults();
                    setSystemConfig(res);
                    notify('Reset Completed', 'Restored system parameters to factory baseline.', 'info');
                  }}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold transition-colors cursor-pointer"
                >
                  Reset Defaults
                </button>
                <button
                  type="submit"
                  disabled={isConfigSaving}
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isConfigSaving ? 'Saving...' : 'Save System Changes'}</span>
                </button>
              </div>
            </div>

            {/* SECTION 1: SYSTEM OPERATING MODE */}
            <div className="space-y-3">
              <label className="text-xs font-mono font-bold uppercase text-slate-300 tracking-wider block">
                1. System Operational Status Mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    mode: 'production' as SystemOperatingMode,
                    title: 'Live Production',
                    desc: 'Full operational status across all POS, verification and funding rails.',
                    badgeClass: 'text-emerald-400 border-emerald-500/40 bg-emerald-950/20'
                  },
                  {
                    mode: 'maintenance' as SystemOperatingMode,
                    title: 'Scheduled Maintenance',
                    desc: 'Restricts public updates and displays maintenance banner to non-owners.',
                    badgeClass: 'text-amber-400 border-amber-500/40 bg-amber-950/20'
                  },
                  {
                    mode: 'emergency_lock' as SystemOperatingMode,
                    title: 'Emergency Lock',
                    desc: 'Freezes financial dispatches and sensitive database sync immediately.',
                    badgeClass: 'text-rose-400 border-rose-500/40 bg-rose-950/20'
                  },
                  {
                    mode: 'training_sandbox' as SystemOperatingMode,
                    title: 'Training Sandbox',
                    desc: 'Simulates financial ledger rails & test CIPC verification without live SARS calls.',
                    badgeClass: 'text-blue-400 border-blue-500/40 bg-blue-950/20'
                  }
                ].map(m => {
                  const isSelected = systemConfig.systemMode === m.mode;
                  return (
                    <div
                      key={m.mode}
                      onClick={() => setSystemConfig(prev => ({ ...prev, systemMode: m.mode }))}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                        isSelected
                          ? 'border-amber-500 bg-amber-950/30 ring-2 ring-amber-500/30'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${m.badgeClass}`}>
                          {m.title}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
                      </div>
                      <p className="text-xs text-slate-300 font-sans">{m.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION 2: FINANCIAL & TRADING PARAMETERS */}
            <div className="space-y-4 border-t border-slate-800/80 pt-6">
              <label className="text-xs font-mono font-bold uppercase text-slate-300 tracking-wider block">
                2. Financial & Institutional Capital Parameters
              </label>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl space-y-2">
                  <span className="text-xs font-bold text-slate-200">Platform Transaction Fee (%)</span>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0"
                      max="5"
                      step="0.1"
                      value={systemConfig.platformCommissionRatePct}
                      onChange={e => setSystemConfig(prev => ({ ...prev, platformCommissionRatePct: Number(e.target.value) }))}
                      className="flex-1 accent-amber-500"
                    />
                    <span className="text-sm font-mono font-black text-amber-400 w-12 text-right">
                      {systemConfig.platformCommissionRatePct}%
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block">Set to 0.0% to preserve the R0 SMME Free Advantage.</span>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl space-y-2">
                  <span className="text-xs font-bold text-slate-200">Grant Match Min Score</span>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="500"
                      max="900"
                      step="10"
                      value={systemConfig.minimumTrustScoreForGrants}
                      onChange={e => setSystemConfig(prev => ({ ...prev, minimumTrustScoreForGrants: Number(e.target.value) }))}
                      className="flex-1 accent-amber-500"
                    />
                    <span className="text-sm font-mono font-black text-amber-400 w-12 text-right">
                      {systemConfig.minimumTrustScoreForGrants}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block">Minimum Trust Score to unlock SEFA / DSBD equipment grant matching.</span>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl space-y-2">
                  <span className="text-xs font-bold text-slate-200">Max Wholesale Credit (ZAR)</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 font-mono text-xs">R</span>
                    <input
                      type="number"
                      value={systemConfig.maxWholesaleCreditZar}
                      onChange={e => setSystemConfig(prev => ({ ...prev, maxWholesaleCreditZar: Number(e.target.value) }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono"
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 block">Maximum 30-day stock float line per registered spaza node.</span>
                </div>
              </div>
            </div>

            {/* SECTION 3: VERIFICATION & FIELD ENGINES */}
            <div className="space-y-4 border-t border-slate-800/80 pt-6">
              <label className="text-xs font-mono font-bold uppercase text-slate-300 tracking-wider block">
                3. Verification, KYC & Field Operations
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">Auto-KYC Verification</span>
                    <span className="text-[10px] text-slate-400">Instantly verifies businesses exceeding threshold</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSystemConfig(prev => ({ ...prev, autoKycVerificationEnabled: !prev.autoKycVerificationEnabled }))}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                      systemConfig.autoKycVerificationEnabled ? 'bg-amber-500' : 'bg-slate-800'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      systemConfig.autoKycVerificationEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">CIPC / SARS Live Gateway</span>
                    <span className="text-[10px] text-slate-400">Direct real-time company tax pin validation</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSystemConfig(prev => ({ ...prev, cipcSarsLiveGatewayEnabled: !prev.cipcSarsLiveGatewayEnabled }))}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                      systemConfig.cipcSarsLiveGatewayEnabled ? 'bg-emerald-500' : 'bg-slate-800'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      systemConfig.cipcSarsLiveGatewayEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                <div className="bg-slate-950/70 border border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">WhatsApp Auto-Responder</span>
                    <span className="text-[10px] text-slate-400">Instant bot support on +27 dispatch channels</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSystemConfig(prev => ({ ...prev, whatsAppBotAutoResponder: !prev.whatsAppBotAutoResponder }))}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 ${
                      systemConfig.whatsAppBotAutoResponder ? 'bg-emerald-500' : 'bg-slate-800'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      systemConfig.whatsAppBotAutoResponder ? 'translate-x-6' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              </div>
            </div>

            {/* Save Action Bar */}
            <div className="border-t border-slate-800/80 pt-6 flex justify-end">
              <button
                type="submit"
                disabled={isConfigSaving}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-2 shadow-xl shadow-amber-500/20 cursor-pointer transition-all hover:scale-102"
              >
                <Save className="w-4 h-4" />
                <span>{isConfigSaving ? 'Saving System Changes...' : 'Commit System Configuration'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: MODULE FEATURE FLAGS */}
      {activeTab === 'feature_flags' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-400" />
              Platform Module Feature Flags
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Instantly enable or disable individual functional modules across SMME411 for maintenance or phased rollouts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                key: 'pointOfSaleLedger' as const,
                title: 'Point of Sale Ledger & Cashbook',
                desc: 'Double-entry bookkeeping, daily sales recordings, and POS thermal printer export.',
                icon: <Coins className="w-4 h-4 text-emerald-400" />
              },
              {
                key: 'collectiveWholesalePooling' as const,
                title: 'Collective Bulk Wholesale Pooling',
                desc: 'Township bulk goods procurement pools and direct pallet price discounts.',
                icon: <Building2 className="w-4 h-4 text-indigo-400" />
              },
              {
                key: 'investorPitchCohortHub' as const,
                title: 'Investor & Funder Cohort Deal Room',
                desc: 'Institutional due diligence rooms, cohort analytics, and capital disbursement.',
                icon: <Sparkles className="w-4 h-4 text-purple-400" />
              },
              {
                key: 'municipalityPermitsOS' as const,
                title: 'Municipality OS & Informal Trading Bays',
                desc: 'Civic permits, municipal zoning maps, health inspections, and bylaws.',
                icon: <MapPin className="w-4 h-4 text-rose-400" />
              },
              {
                key: 'fieldAgentPttComms' as const,
                title: 'Field Agent PTT Push-to-Talk Comms',
                desc: 'Voice dispatch channels and geo-fenced field auditor verification squad.',
                icon: <ShieldCheck className="w-4 h-4 text-cyan-400" />
              },
              {
                key: 'digitalCertificatesLocker' as const,
                title: 'Cryptographic Certificates & QR Badges',
                desc: 'Digital trust badges, offline tamper-evident certificates, and social share cards.',
                icon: <CheckCircle2 className="w-4 h-4 text-amber-400" />
              },
              {
                key: 'kazangVasTerminals' as const,
                title: 'Lesaka VAS Operating Terminal',
                desc: 'Prepaid airtime, electricity, DSTV, and bill payments for spaza merchants.',
                icon: <Zap className="w-4 h-4 text-yellow-400" />
              },
              {
                key: 'aiBusinessCoach' as const,
                title: 'Gemini AI Business Advisor & Co-Pilot',
                desc: 'Real-time proactive intelligence, sales forecast models, and advisory drawers.',
                icon: <Sparkles className="w-4 h-4 text-blue-400" />
              }
            ].map(flag => {
              const isEnabled = systemConfig.featureFlags[flag.key];
              return (
                <div
                  key={flag.key}
                  className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                    isEnabled
                      ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      : 'bg-slate-950/30 border-rose-900/30 opacity-70'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-slate-900 rounded-lg border border-slate-800">
                        {flag.icon}
                      </div>
                      <h4 className="text-xs font-bold text-slate-100">{flag.title}</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed max-w-sm">{flag.desc}</p>
                    <span className={`text-[9px] font-mono font-bold uppercase inline-block mt-1 ${
                      isEnabled ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      Status: {isEnabled ? 'ENABLED ✓' : 'DISABLED ✖'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleFlag(flag.key, !isEnabled)}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer p-0.5 shrink-0 ${
                      isEnabled ? 'bg-amber-500' : 'bg-slate-800'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      isEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: EXECUTIVE AUDIT TRAIL */}
      {activeTab === 'audit_logs' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-black text-slate-100 flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                System Governance Audit Trail & Operations Log
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Immutable chronological ledger of every stakeholder onboarding, removal, and system-wide parameter adjustment.
              </p>
            </div>
            <button
              type="button"
              onClick={refreshData}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Log</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300 font-sans border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-500">
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Target Entity</th>
                  <th className="py-2.5 px-3">Change Details</th>
                  <th className="py-2.5 px-3">Executed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {auditLogs.map(log => {
                  const severityBadge =
                    log.severity === 'critical' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' :
                    log.severity === 'warning' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                    'bg-blue-500/20 text-blue-300 border-blue-500/40';

                  return (
                    <tr key={log.id} className="hover:bg-slate-950/40 transition-colors">
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('en-ZA', { dateStyle: 'short', timeStyle: 'medium' })}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${severityBadge}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-100 whitespace-nowrap">
                        {log.targetName}
                      </td>
                      <td className="py-3 px-3 text-slate-300 text-xs max-w-md">
                        {log.details}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-amber-400/90 whitespace-nowrap">
                        {log.executedBy}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ONBOARD NEW STAKEHOLDER */}
      {isOnboardModalOpen && (
        <ModalShell
          isOpen={isOnboardModalOpen}
          onClose={() => setIsOnboardModalOpen(false)}
          closeOnBackdropClick={false}
          maxWidth="3xl"
          zIndex={200}
          panelClassName="relative p-6 sm:p-8 space-y-6 text-left font-sans"
        >
            <button
              type="button"
              onClick={() => setIsOnboardModalOpen(false)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-100 bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-slate-800 pb-4">
              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1 mb-1">
                <Crown className="w-3 h-3" />
                Executive Onboarding Portal
              </span>
              <h2 className="text-xl font-black text-slate-100">Onboard New Platform Stakeholder</h2>
              <p className="text-xs text-slate-400">
                Grant credentials, assign regional district, set KYC compliance tier, and configure system permissions.
              </p>
            </div>

            <form onSubmit={handleSaveOnboard} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sindiwe Magona"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Organization / Entity Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gugu Fresh Produce / City Council"
                    value={formData.organization}
                    onChange={e => setFormData({ ...formData, organization: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Stakeholder Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={e => {
                      const cat = e.target.value as StakeholderCategory;
                      setFormData({
                        ...formData,
                        category: cat,
                        roleTitle: getDefaultRoleTitle(cat)
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  >
                    <option value="smme_owner">SMME Trader / Spaza Owner</option>
                    <option value="field_agent">Field Verification Compliance Agent</option>
                    <option value="corporate_sponsor">Corporate Sponsor / Bank Partner</option>
                    <option value="municipal_officer">Municipal Officer / Urban Licencing</option>
                    <option value="investor_funder">Investor / DFI / SMME Debt Fund</option>
                    <option value="wholesaler_supplier">Wholesale Goods Supplier</option>
                    <option value="ecosystem_partner">Ecosystem Incubation Partner</option>
                    <option value="system_admin">System Administrator</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Role Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Lead Field Inspector"
                    value={formData.roleTitle}
                    onChange={e => setFormData({ ...formData, roleTitle: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@domain.co.za"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Phone / WhatsApp (+27) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+27 82 000 0000"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Region / Province
                  </label>
                  <select
                    value={formData.region}
                    onChange={e => setFormData({ ...formData, region: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  >
                    <option value="Gauteng (Johannesburg / Soweto)">Gauteng (Johannesburg / Soweto)</option>
                    <option value="Gauteng (Tshwane / Pretoria)">Gauteng (Tshwane / Pretoria)</option>
                    <option value="Western Cape (Cape Town Metro)">Western Cape (Cape Town Metro)</option>
                    <option value="KwaZulu-Natal (Durban / eThekwini)">KwaZulu-Natal (Durban / eThekwini)</option>
                    <option value="Eastern Cape (Gqeberha / Buffalo City)">Eastern Cape (Gqeberha / Buffalo City)</option>
                    <option value="Limpopo (Polokwane)">Limpopo (Polokwane)</option>
                    <option value="Mpumalanga (Mbombela)">Mpumalanga (Mbombela)</option>
                    <option value="Free State (Mangaung)">Free State (Mangaung)</option>
                    <option value="National / All Provinces">National / All Provinces</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Assigned Ward / District
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ward 44 / Zone 7"
                    value={formData.assignedDistrict}
                    onChange={e => setFormData({ ...formData, assignedDistrict: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Initial Trust Score (0-1000)
                  </label>
                  <input
                    type="number"
                    min="100"
                    max="1000"
                    value={formData.trustScore}
                    onChange={e => setFormData({ ...formData, trustScore: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    KYC Compliance Tier
                  </label>
                  <select
                    value={formData.kycTier}
                    onChange={e => setFormData({ ...formData, kycTier: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  >
                    <option value="tier1">Tier 1: Informal / Hustler (Cashbook)</option>
                    <option value="tier2">Tier 2: Registered / Verified CIPC</option>
                    <option value="tier3">Tier 3: Growth Scale / SARS Compliant</option>
                    <option value="tier4">Tier 4: Enterprise / Funder Ready</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    CIPC Registration No (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. K2023/123456/07"
                    value={formData.cipcNumber}
                    onChange={e => setFormData({ ...formData, cipcNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">
                    Credit Line Allocation (ZAR)
                  </label>
                  <input
                    type="number"
                    value={formData.creditAllocationZar}
                    onChange={e => setFormData({ ...formData, creditAllocationZar: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none font-mono"
                  />
                </div>
              </div>

              {/* Permissions Checklist */}
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block">
                  Allocated System Permissions
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'pos_access', label: 'POS & Ledger Access' },
                    { id: 'field_scan', label: 'Field QR/NFC Scanner' },
                    { id: 'permit_issue', label: 'Municipal Permit Issuance' },
                    { id: 'funder_view', label: 'Funder Due Diligence' },
                    { id: 'procure_pool', label: 'Wholesale Order Pooling' },
                    { id: 'system_admin', label: 'Administrative Controls' }
                  ].map(p => {
                    const isChecked = formData.permissions.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        onClick={() => togglePermission(p.id)}
                        className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                          isChecked
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                          isChecked ? 'bg-amber-500 border-amber-400 text-slate-950' : 'border-slate-700'
                        }`}>
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span className="truncate font-semibold">{p.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOnboardModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
                >
                  <Check className="w-4 h-4" />
                  <span>Authorize & Onboard Stakeholder</span>
                </button>
              </div>
            </form>
        </ModalShell>
      )}

      {/* MODAL: EDIT STAKEHOLDER */}
      {editingStakeholder && (
        <ModalShell
          isOpen={!!editingStakeholder}
          onClose={() => setEditingStakeholder(null)}
          closeOnBackdropClick={false}
          maxWidth="2xl"
          zIndex={200}
          panelClassName="relative p-6 sm:p-8 space-y-6 text-left font-sans"
        >
            <button
              type="button"
              onClick={() => setEditingStakeholder(null)}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-100 bg-slate-800/80 hover:bg-slate-700 rounded-xl transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-slate-800 pb-4">
              <span className="bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1 mb-1">
                <Edit3 className="w-3 h-3" />
                Modify Record & Privileges
              </span>
              <h2 className="text-xl font-black text-slate-100">Edit {editingStakeholder.name}</h2>
              <p className="text-xs text-slate-400">ID: {editingStakeholder.id} • {editingStakeholder.organization}</p>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">Organization</label>
                  <input
                    type="text"
                    required
                    value={formData.organization}
                    onChange={e => setFormData({ ...formData, organization: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">Role Title</label>
                  <input
                    type="text"
                    value={formData.roleTitle}
                    onChange={e => setFormData({ ...formData, roleTitle: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="pending_verification">Pending KYC</option>
                    <option value="under_review">Under Review</option>
                    <option value="suspended">Suspended</option>
                    <option value="archived">Archived / Removed</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">Trust Score</label>
                  <input
                    type="number"
                    min="100"
                    max="1000"
                    value={formData.trustScore}
                    onChange={e => setFormData({ ...formData, trustScore: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-mono uppercase text-slate-300 font-bold block mb-1">KYC Tier</label>
                  <select
                    value={formData.kycTier}
                    onChange={e => setFormData({ ...formData, kycTier: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500/60 px-3 py-2 rounded-xl text-xs text-slate-100 outline-none"
                  >
                    <option value="tier1">Tier 1</option>
                    <option value="tier2">Tier 2</option>
                    <option value="tier3">Tier 3</option>
                    <option value="tier4">Tier 4</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingStakeholder(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Record Changes</span>
                </button>
              </div>
            </form>
        </ModalShell>
      )}

      {/* MODAL: CONFIRM REMOVE STAKEHOLDER */}
      {removingStakeholder && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-slate-900 border border-rose-500/40 rounded-3xl p-6 shadow-2xl space-y-4 text-left font-sans">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-100">Remove Stakeholder?</h3>
              <p className="text-xs text-slate-300 mt-1">
                You are about to remove <strong className="text-slate-100">{removingStakeholder.name}</strong> from{' '}
                <strong className="text-slate-100">{removingStakeholder.organization}</strong>. This updates the stakeholder's status in the real governance registry -- note it is still a governance record only; no real login/auth account exists here to revoke.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase text-slate-400 font-bold block">
                Offboarding Reason (For Audit Log):
              </label>
              <textarea
                rows={2}
                value={removalReason}
                onChange={e => setRemovalReason(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 outline-none focus:border-rose-500/60"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRemovingStakeholder(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemove}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-rose-600/30 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Confirm Removal</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Simple inline helper icon
function Play(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg fill="currentColor" viewBox="0 0 24 24" {...props}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function Pause(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg fill="currentColor" viewBox="0 0 24 24" {...props}>
      <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
    </svg>
  );
}

export default OwnerGovernanceHub;

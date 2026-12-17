// src/components/admin/governance/StakeholdersTab.tsx
//
// Extracted from OwnerGovernanceHub.tsx (one of 9 components flagged in
// the duplication/size audit as too large to navigate safely -- this
// was previously ~250 lines inlined into a single 1723-line file).
// Pure presentation: all state and mutations stay in the parent, which
// is the only place that talks to stakeholderStore.
import React from 'react';
import {
  Search,
  X,
  Users,
  MapPin,
  Mail,
  Phone,
  Edit3,
  RotateCcw,
  Trash2,
  Crown
} from 'lucide-react';
import { Stakeholder, StakeholderCategory, StakeholderStatus } from '../../../lib/stakeholder-management';
import { Play, Pause } from './icons';

export interface CategoryLabelInfo {
  label: string;
  badgeClass: string;
  icon: React.ReactNode;
}

export interface StatusLabelInfo {
  label: string;
  badgeClass: string;
  icon: React.ReactNode;
}

interface StakeholdersTabProps {
  filteredStakeholders: Stakeholder[];
  categoryLabels: Record<StakeholderCategory, CategoryLabelInfo>;
  statusLabels: Record<StakeholderStatus, StatusLabelInfo>;
  categoriesCount: Record<string, number>;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  selectedCategory: string;
  setSelectedCategory: (value: string) => void;
  selectedStatus: string;
  setSelectedStatus: (value: string) => void;
  sortBy: 'newest' | 'trust_high' | 'name_asc' | 'org_asc';
  setSortBy: (value: 'newest' | 'trust_high' | 'name_asc' | 'org_asc') => void;
  onEdit: (stakeholder: Stakeholder) => void;
  onToggleStatus: (stakeholder: Stakeholder) => void;
  onRestore: (id: string) => void;
  onRequestRemove: (stakeholder: Stakeholder) => void;
}

export function StakeholdersTab({
  filteredStakeholders,
  categoryLabels,
  statusLabels,
  categoriesCount,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedStatus,
  setSelectedStatus,
  sortBy,
  setSortBy,
  onEdit,
  onToggleStatus,
  onRestore,
  onRequestRemove
}: StakeholdersTabProps) {
  return (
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
            <option value="smme_owner">SMME Traders / Spazas ({categoriesCount.smme_owner})</option>
            <option value="field_agent">Field Verification Agents ({categoriesCount.field_agent})</option>
            <option value="corporate_sponsor">Corporate Sponsors ({categoriesCount.corporate_sponsor})</option>
            <option value="municipal_officer">Municipal Officers ({categoriesCount.municipal_officer})</option>
            <option value="investor_funder">Investors / DFIs ({categoriesCount.investor_funder})</option>
            <option value="wholesaler_supplier">Wholesale Suppliers ({categoriesCount.wholesaler_supplier})</option>
            <option value="system_admin">System Admins ({categoriesCount.system_admin})</option>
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
                    onClick={() => onEdit(stakeholder)}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Edit Stakeholder"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Edit</span>
                  </button>

                  {stakeholder.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => onToggleStatus(stakeholder)}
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
                      onClick={() => onRestore(stakeholder.id)}
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isRootOwner}
                      onClick={() => onRequestRemove(stakeholder)}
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
  );
}

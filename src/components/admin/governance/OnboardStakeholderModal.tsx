// src/components/admin/governance/OnboardStakeholderModal.tsx
//
// Extracted from OwnerGovernanceHub.tsx -- see StakeholdersTab.tsx for
// context. The actual onboard (stakeholderStore.onboard) stays in the
// parent; this owns only the form fields.
import React from 'react';
import { Crown, X, Check } from 'lucide-react';
import { ModalShell } from '../../ui/ModalShell';
import { StakeholderCategory, StakeholderStatus } from '../../../lib/stakeholder-management';

export interface StakeholderFormData {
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
  cipcNumber: string;
  sarsTaxPin: string;
  assignedDistrict: string;
  creditAllocationZar: number;
  permissions: string[];
  notes: string;
}

interface OnboardStakeholderModalProps {
  isOpen: boolean;
  onClose: () => void;
  formData: StakeholderFormData;
  setFormData: React.Dispatch<React.SetStateAction<StakeholderFormData>>;
  onSubmit: (e: React.FormEvent) => void;
  togglePermission: (perm: string) => void;
  getDefaultRoleTitle: (category: StakeholderCategory) => string;
}

const PERMISSION_OPTIONS = [
  { id: 'pos_access', label: 'POS & Ledger Access' },
  { id: 'field_scan', label: 'Field QR/NFC Scanner' },
  { id: 'permit_issue', label: 'Municipal Permit Issuance' },
  { id: 'funder_view', label: 'Funder Due Diligence' },
  { id: 'procure_pool', label: 'Wholesale Order Pooling' },
  { id: 'system_admin', label: 'Administrative Controls' }
];

export function OnboardStakeholderModal({
  isOpen,
  onClose,
  formData,
  setFormData,
  onSubmit,
  togglePermission,
  getDefaultRoleTitle
}: OnboardStakeholderModalProps) {
  if (!isOpen) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdropClick={false}
      maxWidth="3xl"
      zIndex={200}
      panelClassName="relative p-6 sm:p-8 space-y-6 text-left font-sans"
    >
      <button
        type="button"
        onClick={onClose}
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

      <form onSubmit={onSubmit} className="space-y-4">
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
            {PERMISSION_OPTIONS.map(p => {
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
            onClick={onClose}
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
  );
}

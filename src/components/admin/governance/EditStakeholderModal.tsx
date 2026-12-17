// src/components/admin/governance/EditStakeholderModal.tsx
//
// Extracted from OwnerGovernanceHub.tsx -- see StakeholdersTab.tsx for
// context. The actual update (stakeholderStore.update) stays in the
// parent; this owns only the form fields.
import React from 'react';
import { Edit3, X, Save } from 'lucide-react';
import { ModalShell } from '../../ui/ModalShell';
import { Stakeholder } from '../../../lib/stakeholder-management';
import { StakeholderFormData } from './OnboardStakeholderModal';

interface EditStakeholderModalProps {
  editingStakeholder: Stakeholder;
  onClose: () => void;
  formData: StakeholderFormData;
  setFormData: React.Dispatch<React.SetStateAction<StakeholderFormData>>;
  onSubmit: (e: React.FormEvent) => void;
}

export function EditStakeholderModal({ editingStakeholder, onClose, formData, setFormData, onSubmit }: EditStakeholderModalProps) {
  return (
    <ModalShell
      isOpen={!!editingStakeholder}
      onClose={onClose}
      closeOnBackdropClick={false}
      maxWidth="2xl"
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
        <span className="bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1 mb-1">
          <Edit3 className="w-3 h-3" />
          Modify Record & Privileges
        </span>
        <h2 className="text-xl font-black text-slate-100">Edit {editingStakeholder.name}</h2>
        <p className="text-xs text-slate-400">ID: {editingStakeholder.id} • {editingStakeholder.organization}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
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
            onClick={onClose}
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
  );
}

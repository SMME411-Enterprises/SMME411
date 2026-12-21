// src/components/admin/governance/RemoveStakeholderModal.tsx
//
// Extracted from OwnerGovernanceHub.tsx -- see StakeholdersTab.tsx for
// context. The actual removal (stakeholderStore.remove) stays in the
// parent's onConfirm handler.
import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Stakeholder } from '../../../lib/stakeholder-management';

interface RemoveStakeholderModalProps {
  removingStakeholder: Stakeholder;
  removalReason: string;
  setRemovalReason: (reason: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function RemoveStakeholderModal({ removingStakeholder, removalReason, setRemovalReason, onCancel, onConfirm }: RemoveStakeholderModalProps) {
  return (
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
            onClick={onCancel}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-rose-600/30 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Confirm Removal</span>
          </button>
        </div>
      </div>
    </div>
  );
}

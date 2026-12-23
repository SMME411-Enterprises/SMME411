// src/components/compliance/tracker/SlaTab.tsx
//
// Extracted from ComplianceTracker.tsx -- see pdfGenerators.ts for
// context on this split. onSaveSLA/onDeleteSLA (real contract
// persistence) stay in the parent via onSubmit/onDeleteSLA.
import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { SLAContract } from '../../../types';

export interface SlaFormState {
  partnerName: string;
  type: 'Delivery' | 'Bulk Supply' | 'Store Rental';
  slaParameters: string;
}

interface SlaTabProps {
  contracts: SLAContract[];
  slaForm: SlaFormState;
  setSlaForm: React.Dispatch<React.SetStateAction<SlaFormState>>;
  onSubmit: (e: React.FormEvent) => void;
  onDeleteSLA: (id: string) => void;
}

export function SlaTab({ contracts, slaForm, setSlaForm, onSubmit, onDeleteSLA }: SlaTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
        <div>
          <h3 className="font-extrabold text-slate-100 text-base">Service Level Agreement (SLA) Hub</h3>
          <p className="text-xxs text-slate-400">Lock legal binding logistics and supplier parameters</p>
        </div>

        <span className="text-xxs bg-blue-500/10 text-blue-400 border border-blue-500/30 px-3 py-1 rounded-full font-semibold">
          SLA Compliance: {contracts.length} active agreements
        </span>
      </div>

      {/* SLA MANAGER CREATE FORM */}
      <form onSubmit={onSubmit} className="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
        <div>
          <label className="block text-xxs text-slate-400 mb-1">Contractor / Wholesaler Name</label>
          <input
            type="text"
            required
            value={slaForm.partnerName}
            onChange={e => setSlaForm({...slaForm, partnerName: e.target.value})}
            placeholder="e.g. Kasi Bulk Traders Cape Town"
            className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
          />
        </div>

        <div>
          <label className="block text-xxs text-slate-400 mb-1">Contract SLA Sector</label>
          <select
            value={slaForm.type}
            onChange={e => setSlaForm({...slaForm, type: e.target.value as any})}
            className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
          >
            <option value="Bulk Supply">Bulk supply logistics SLA</option>
            <option value="Delivery">Joint local freight Delivery SLA</option>
            <option value="Store Rental">Store asset rent lease SLA</option>
          </select>
        </div>

        <div className="md:col-span-3 flex flex-col gap-1">
          <label className="block text-xxs text-slate-400 mb-1">Binding Operational Commitments (SLA rules)</label>
          <textarea
            required
            rows={2}
            value={slaForm.slaParameters}
            onChange={e => setSlaForm({...slaForm, slaParameters: e.target.value})}
            placeholder="Insert on-time freight threshold, return of items clauses, pricing guarantees, etc..."
            className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100"
          />
        </div>

        <div className="md:col-span-3 flex justify-end">
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xxs py-1.5 px-4 rounded-lg flex items-center gap-1 shadow hover:scale-[1.01] transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" /> Bind SLA Document
          </button>
        </div>
      </form>

      {/* SLA LISTING DISPLAY */}
      <div className="space-y-3.5">
        <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Currently Audited Contracts:</span>

        {contracts.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs italic bg-slate-950 rounded-xl border border-slate-800">
            No active SLA links. Select or add details above to bind agreements.
          </div>
        ) : (
          contracts.map(contract => (
            <div key={contract.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl hover:border-slate-800 transition-all flex flex-col justify-between gap-3">
              <div className="flex justify-between items-start">
                <div>
                  <strong className="text-slate-100 text-xs block">{contract.partnerName}</strong>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Category: {contract.type} • Last audit date: {contract.lastAuditTime}</span>
                </div>

                <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500/20 uppercase shrink-0">
                  {contract.status}
                </span>
              </div>

              <p className="text-xxs text-slate-400 italic bg-slate-900/40 p-2.5 rounded border border-slate-800 leading-relaxed font-sans">
                "{contract.slaParameters}"
              </p>

              <div className="flex justify-between items-center pt-2.5 border-t border-slate-900 leading-none">
                <span className="text-[9px] text-slate-500">Legal stamp verified via Block ledger hash</span>
                <button
                  onClick={() => onDeleteSLA(contract.id)}
                  className="text-xxs text-rose-400 hover:text-rose-500 p-1 rounded hover:bg-rose-500/10 transition-all"
                  title="Void contract"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

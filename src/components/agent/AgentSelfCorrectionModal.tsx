import React from 'react';
import { AlertCircle, AlertTriangle, X } from 'lucide-react';
import { Card } from '../ui/Card';

export interface FailedRecord {
  id: string;
  data?: any;
  errorCode?: string;
  errorMessage?: string;
  retries?: number;
}

export interface AgentSelfCorrectionModalProps {
  selectedFailedRecord: FailedRecord;
  onClose: () => void;
  editOwnerName: string;
  setEditOwnerName: (val: string) => void;
  editBusinessName: string;
  setEditBusinessName: (val: string) => void;
  editPhone: string;
  setEditPhone: (val: string) => void;
  editBusinessDescription: string;
  setEditBusinessDescription: (val: string) => void;
  editArea: string;
  setEditArea: (val: string) => void;
  handleSelfCorrectionSave: (e: React.FormEvent) => void;
}

export function AgentSelfCorrectionModal({
  selectedFailedRecord,
  onClose,
  editOwnerName,
  setEditOwnerName,
  editBusinessName,
  setEditBusinessName,
  editPhone,
  setEditPhone,
  editBusinessDescription,
  setEditBusinessDescription,
  editArea,
  setEditArea,
  handleSelfCorrectionSave
}: AgentSelfCorrectionModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm font-mono">
      <Card radius="2xl" padding="none" className="w-full max-w-xl overflow-hidden shadow-2xl relative">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <span className="text-xs font-extrabold text-rose-400 uppercase tracking-widest flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500" />
            Audit Drill-down: validation failure correction
          </span>
          <button 
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-100 transition-colors p-1 cursor-pointer"
            title="Close Audit"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSelfCorrectionSave} className="p-6 space-y-4 text-xs">
          
          {/* Specific Error Payload details */}
          <div className="bg-rose-950/30 border border-rose-900/50 p-4 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-rose-400 text-xs font-black uppercase">
              <AlertTriangle className="w-4 h-4 animate-pulse" />
              <span>Error Payload: {selectedFailedRecord.errorCode || 'ERR_REJECTED'}</span>
            </div>
            <p className="text-[11px] text-rose-300 leading-normal">
              "{selectedFailedRecord.errorMessage || 'Unknown database validation constraint violation during ledger synchronization.'}"
            </p>
            <div className="text-[9px] text-slate-500 pt-1 flex justify-between font-mono">
              <span>RECORD ID: {selectedFailedRecord.id}</span>
              <span>ATTEMPTS: {selectedFailedRecord.retries || 1}</span>
            </div>
          </div>

          {/* Self-Correction Form Fields */}
          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
            
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-black block">
                Owner Full Name
              </label>
              <input
                type="text"
                value={editOwnerName}
                onChange={(e) => setEditOwnerName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-lg text-xs text-slate-200 focus:border-rose-500 focus:outline-none"
              />
              <p className="text-[9px] text-slate-500 font-normal">
                Must match CIPC company registry. Cannot contain 'fail'.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-black block">
                Business Trade Name
              </label>
              <input
                type="text"
                value={editBusinessName}
                onChange={(e) => setEditBusinessName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-lg text-xs text-slate-200 focus:border-rose-500 focus:outline-none"
              />
              <p className="text-[9px] text-slate-500 font-normal">
                Must match CIPC trade name. Cannot contain 'fail'.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-black block">
                WhatsApp Phone Number
              </label>
              <input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-lg text-xs text-slate-200 focus:border-rose-500 focus:outline-none"
              />
              <p className="text-[9px] text-slate-500 font-normal">
                Must be a valid South African subscriber format with at least 9 digits.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-black block">
                Business Operations Description
              </label>
              <textarea
                value={editBusinessDescription}
                onChange={(e) => setEditBusinessDescription(e.target.value)}
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-lg text-xs text-slate-200 focus:border-rose-500 focus:outline-none font-sans"
              />
              <p className="text-[9px] text-slate-500 font-normal">
                Requires at least 5 characters for POPI Act compliance review.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-black block">
                Territory Area
              </label>
              <select
                value={editArea}
                onChange={(e) => setEditArea(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 p-2.5 rounded-lg text-xs text-slate-200 focus:border-rose-500 focus:outline-none font-mono"
              >
                <option>Soweto</option>
                <option>Gugulethu</option>
                <option>Khayelitsha</option>
                <option>Tembisa</option>
              </select>
            </div>
          </div>

          {/* Advisory Information */}
          <div className="p-3 bg-amber-950/20 border border-amber-900/30 rounded-xl flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[9px] text-amber-300 leading-normal">
              Re-queuing immediately updates local client-side queue buffers and runs a priority transmission check.
            </p>
          </div>

          {/* Modal Footer */}
          <div className="flex gap-2 justify-end pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              Discard Changes
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-rose-600/10 cursor-pointer"
            >
              Re-queue & Retry Sync
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}

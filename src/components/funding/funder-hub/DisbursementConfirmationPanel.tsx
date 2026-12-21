// src/components/funding/funder-hub/DisbursementConfirmationPanel.tsx
//
// Extracted from FunderHub.tsx -- see OnboardingWizard.tsx for context
// on this split. The real disbursement confirmation (automatedApplicationProcessor.confirmDisbursement)
// stays in the parent; this is the panel shown after a bulk-EFT batch
// has been generated and downloaded, waiting for the real bank
// reference that actually marks the loan disbursed.
import React from 'react';
import { Activity } from 'lucide-react';
import { FunderApplication } from '../../../lib/funders/FunderTypes';

interface DisbursementConfirmationPanelProps {
  disbursingApp: FunderApplication;
  bankReferenceInput: string;
  setBankReferenceInput: (value: string) => void;
  disbursementBusy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DisbursementConfirmationPanel({
  disbursingApp,
  bankReferenceInput,
  setBankReferenceInput,
  disbursementBusy,
  onCancel,
  onConfirm
}: DisbursementConfirmationPanelProps) {
  return (
    <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-5 space-y-3 animate-fade-in">
      <div className="flex items-center justify-between">
        <h4 className="font-black text-slate-100 uppercase tracking-wider text-xs flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          Confirm Real Disbursement: {disbursingApp.businessName}
        </h4>
        <button
          onClick={onCancel}
          className="text-slate-500 hover:text-slate-100 font-mono text-xs cursor-pointer"
        >
          ✕
        </button>
      </div>
      <p className="text-[10px] text-slate-400 leading-relaxed">
        A bulk-EFT batch CSV was downloaded for R {disbursingApp.amount.toLocaleString()}. Run it through your bank's bulk payment portal, then enter the real reference number your bank gives back -- only then does this actually mark the loan disbursed and update funding totals.
      </p>
      <div className="flex gap-2">
        <input
          type="text"
          value={bankReferenceInput}
          onChange={(e) => setBankReferenceInput(e.target.value)}
          placeholder="Real bank confirmation reference (e.g. FNB-EFT-88213421)"
          className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-[11px] font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
        />
        <button
          onClick={onConfirm}
          disabled={disbursementBusy || !bankReferenceInput.trim()}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-black px-4 py-2 rounded-lg transition-all cursor-pointer uppercase shrink-0"
        >
          Confirm Disbursed
        </button>
      </div>
    </div>
  );
}

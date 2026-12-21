// src/components/compliance/tracker/BankingTab.tsx
//
// Extracted from ComplianceTracker.tsx -- see pdfGenerators.ts for
// context on this split. The real format-verification call
// (/verification/verify/bank) stays in the parent as onSubmit.
import React from 'react';
import { Landmark, AlertTriangle, RefreshCw, ArrowRight } from 'lucide-react';
import { BusinessInfo } from '../../../types';

export interface BankFormState {
  bankName: string;
  accountNumber: string;
}

interface BankingTabProps {
  businessInfo: BusinessInfo;
  bankForm: BankFormState;
  setBankForm: React.Dispatch<React.SetStateAction<BankFormState>>;
  isSubmitBank: boolean;
  bankVerifyResult: { success: boolean; message: string } | null;
  onSubmit: (e: React.FormEvent) => void;
}

export function BankingTab({ businessInfo, bankForm, setBankForm, isSubmitBank, bankVerifyResult, onSubmit }: BankingTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
        <div>
          <h3 className="font-extrabold text-slate-100 text-base">Commercial SMME Banking Wizard</h3>
          <p className="text-xxs text-slate-400">Open professional zero-monthly-fee enterprise commerce accounts</p>
        </div>

        {businessInfo.bankAccountOpened ? (
          <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
            <Landmark className="w-3.5 h-3.5" />
            Account Active: {businessInfo.bankAccountNumber}
          </div>
        ) : (
          <div className="bg-amber-500/15 text-amber-500 border border-amber-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1 animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5" />
            No Professional Bank account (Action Required)
          </div>
        )}
      </div>

      {businessInfo.bankAccountOpened ? (
        <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4">
          <span className="text-xs font-bold text-slate-200 block">Linked Commercial Bank Account</span>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xxs bg-slate-900/50 p-4 rounded-xl border border-slate-800">
            <div>
              <span className="text-slate-500 uppercase block">Institution</span>
              <strong className="text-slate-100">{businessInfo.bankName}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase block">Account Number</span>
              <strong className="text-blue-400 font-mono">{businessInfo.bankAccountNumber}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase block">Account Status</span>
              <strong className="text-slate-100">Format Verified & Recorded</strong>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-5 rounded-xl border border-slate-800">
          <div className="md:col-span-2 border-b border-slate-800 pb-2 space-y-1">
            <span className="text-xs font-bold text-slate-300">Record Your Real Business Bank Account</span>
            <p className="text-[10px] text-slate-500">
              SMME411 doesn't open bank accounts -- open one with your bank of choice, then enter its real details below. We verify the format and add it to your profile.
            </p>
          </div>

          <div>
            <label className="block text-xxs text-slate-400 mb-1">Bank Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Standard Bank"
              value={bankForm.bankName}
              onChange={e => setBankForm({...bankForm, bankName: e.target.value})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-xxs text-slate-400 mb-1">Account Number</label>
            <input
              type="text"
              required
              placeholder="Your real account number"
              value={bankForm.accountNumber}
              onChange={e => setBankForm({...bankForm, accountNumber: e.target.value})}
              className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
            />
          </div>

          {bankVerifyResult && (
            <div className={`md:col-span-2 rounded-lg px-3 py-2 text-[11px] ${bankVerifyResult.success ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border border-red-500/30 text-red-300'}`}>
              {bankVerifyResult.message}
            </div>
          )}

          <div className="md:col-span-2 pt-2 border-t border-slate-900 flex justify-between items-center">
            <span className="text-[10px] text-slate-500">Format validation only -- no live bank verification is connected on this deployment.</span>
            <button
              type="submit"
              disabled={isSubmitBank}
              className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs py-2 px-4 rounded-xl flex items-center gap-1 shadow-md shadow-blue-500/10 active:scale-95 disabled:bg-slate-800"
            >
              {isSubmitBank ? (
                <span className="flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verifying...
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  Verify & Save <ArrowRight className="w-3.5 h-3.5" />
                </span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

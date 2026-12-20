// src/components/compliance/tracker/CipcTab.tsx
//
// Extracted from ComplianceTracker.tsx -- see pdfGenerators.ts for
// context on this split. The real format-verification call
// (/verification/verify/manual) stays in the parent as onSubmit; this
// is pure presentation.
import React from 'react';
import { CheckCircle2, AlertTriangle, Printer, ArrowRight, ExternalLink, ShieldCheck } from 'lucide-react';
import { BusinessInfo } from '../../../types';
import { RegionStatus } from '../../../lib/compliance/data-sovereignty';

export interface CipcFormState {
  registrationNumber: string;
  sarsTaxNumber: string;
}

interface CipcTabProps {
  businessInfo: BusinessInfo;
  cipcForm: CipcFormState;
  setCipcForm: React.Dispatch<React.SetStateAction<CipcFormState>>;
  isSubmitCipc: boolean;
  cipcVerifyResult: { success: boolean; message: string; simulated?: boolean } | null;
  onSubmit: (e: React.FormEvent) => void;
  onPrintCor143: () => void;
  onPrintAffidavit: () => void;
  sovereigntyStatus: RegionStatus | null;
}

export function CipcTab({
  businessInfo,
  cipcForm,
  setCipcForm,
  isSubmitCipc,
  cipcVerifyResult,
  onSubmit,
  onPrintCor143,
  onPrintAffidavit,
  sovereigntyStatus
}: CipcTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
        <div>
          <h3 className="font-extrabold text-slate-100 text-base">CIPC Company Registration</h3>
          <p className="text-xxs text-slate-400">Register manually at BizPortal, then record your real numbers here</p>
        </div>

        {businessInfo.registered ? (
          <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Formally Registered: {businessInfo.cipcNumber}
          </div>
        ) : (
          <div className="bg-amber-500/15 text-amber-500 border border-amber-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1 animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5" />
            Currently Informal Trader (Action Required)
          </div>
        )}
      </div>

      {businessInfo.registered ? (
        <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4">
          <span className="text-xs font-bold text-slate-200 block">Registration Details On File</span>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xxs bg-slate-900/50 p-4 rounded-xl border border-slate-800">
            <div>
              <span className="text-slate-500 uppercase block">Registered Title</span>
              <strong className="text-slate-100">{businessInfo.name} (Pty) Ltd</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase block">CIPC Number</span>
              <strong className="text-blue-400 font-mono">{businessInfo.cipcNumber}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase block">BBBEE Rating</span>
              <strong className="text-emerald-400">{businessInfo.beeLevel}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase block">Director Name</span>
              <strong className="text-slate-100">{businessInfo.owner}</strong>
            </div>
            {businessInfo.sarsNumber && (
              <div>
                <span className="text-slate-500 uppercase block">SARS Income Tax No</span>
                <strong className="text-indigo-400 font-mono">{businessInfo.sarsNumber}</strong>
              </div>
            )}
            {businessInfo.uifNumber && (
              <div>
                <span className="text-slate-500 uppercase block">UIF Reference Number</span>
                <strong className="text-pink-400 font-mono">{businessInfo.uifNumber}</strong>
              </div>
            )}
            {businessInfo.coidaNumber && (
              <div>
                <span className="text-slate-500 uppercase block">COIDA Work Cover Status</span>
                <strong className="text-amber-400 font-mono">ACTIVE ({businessInfo.coidaNumber})</strong>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={onPrintCor143}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xxs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" /> Print Compliance Summary
            </button>
            <button
              onClick={onPrintAffidavit}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xxs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 active:scale-95"
            >
              <Printer className="w-3.5 h-3.5" /> Print B-BBEE Affidavit (Draft)
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-slate-950 rounded-xl p-5 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-slate-200">How To Register: Do It Yourself At BizPortal (Free)</span>
              <a
                href="https://www.bizportal.gov.za"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-400 border border-blue-900/50 bg-blue-950/20 rounded-lg px-2.5 py-1 hover:text-blue-300"
              >
                Open bizportal.gov.za <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <p className="text-[10px] text-slate-500">
              SMME411 has no live connection to CIPC or SARS -- it can't file your registration for you. BizPortal is the real, official, free government portal for registering a company. Complete these steps there yourself, then come back and enter your numbers below.
            </p>
            <ol className="space-y-2 text-[11px] text-slate-300">
              <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">1.</span> Create a free BizPortal account using your RSA ID number and a valid email/cellphone.</li>
              <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">2.</span> Choose "Register a Company" and reserve a company name (or register with your ID number as the name, which is free and instant).</li>
              <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">3.</span> Complete the CoR14.1 incorporation form and pay the CIPC fee (card or EFT, paid directly to CIPC via BizPortal -- SMME411 never handles this payment).</li>
              <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">4.</span> Download your CoR14.3 registration certificate once CIPC issues it -- this has your real registration number (e.g. K2026/194828/07).</li>
              <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">5.</span> Optional but recommended: register for SARS eFiling at efiling.sars.gov.za to get your 10-digit income tax reference number.</li>
              <li className="flex gap-2"><span className="font-mono text-blue-400 font-bold">6.</span> Enter your real CIPC number (and SARS number, if you have one) in the form below. We check the format and save them to your profile.</li>
            </ol>
          </div>

          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-5 rounded-xl border border-slate-800">
            <div className="md:col-span-2 border-b border-slate-800 pb-2 space-y-1">
              <span className="text-xs font-bold text-slate-300">Record Your Real CIPC / SARS Numbers</span>
              <p className="text-[10px] text-slate-500">
                Already registered at{' '}
                <a href="https://www.bizportal.gov.za" target="_blank" rel="noreferrer" className="text-blue-400 underline">bizportal.gov.za</a>?{' '}
                Enter your real numbers below -- we verify the format and add them to your profile.
              </p>
            </div>

            <div>
              <label className="block text-xxs text-slate-400 mb-1">CIPC Registration Number</label>
              <input
                type="text"
                required
                placeholder="e.g. K2026/194828/07"
                value={cipcForm.registrationNumber}
                onChange={e => setCipcForm({...cipcForm, registrationNumber: e.target.value})}
                className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
              />
            </div>

            <div>
              <label className="block text-xxs text-slate-400 mb-1">SARS Tax Reference Number (optional)</label>
              <input
                type="text"
                placeholder="10-digit tax reference number"
                value={cipcForm.sarsTaxNumber}
                onChange={e => setCipcForm({...cipcForm, sarsTaxNumber: e.target.value})}
                className="w-full bg-slate-900 border border-slate-800 rounded-md p-2 text-xs text-slate-100 placeholder-slate-500"
              />
            </div>

            {cipcVerifyResult && (
              <div className={`md:col-span-2 rounded-lg px-3 py-2 text-[11px] ${cipcVerifyResult.success ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border border-red-500/30 text-red-300'}`}>
                {cipcVerifyResult.message}
              </div>
            )}

            <div className="md:col-span-2 pt-2 border-t border-slate-900 flex justify-between items-center">
              <span className="text-[10px] text-slate-500">Format validation only -- no live CIPC/SARS registry is connected on this deployment.</span>
              <button
                type="submit"
                disabled={isSubmitCipc}
                className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs py-2 px-4 rounded-xl flex items-center gap-1 shadow-md shadow-blue-500/10 active:scale-95 disabled:bg-slate-800"
              >
                {isSubmitCipc ? 'Verifying...' : 'Verify & Save'} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* POPIA Data Sovereignty Check */}
      <div id="popia-sovereignty-audit-card" className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-3 mt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-400 animate-pulse" />
            <div>
              <h4 className="text-xs font-bold text-slate-200 font-sans">POPIA Data Sovereignty Audit</h4>
              <p className="text-[10px] text-slate-400 font-mono">South African Protection of Personal Information Act Compliance</p>
            </div>
          </div>
          {sovereigntyStatus?.compliant ? (
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono">
              Compliant (af-south-1)
            </span>
          ) : (
            <span className="bg-rose-500/10 text-rose-400 border border-rose-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono">
              Non-Compliant ({sovereigntyStatus?.currentRegion || 'us-east-1'})
            </span>
          )}
        </div>

        <p className="text-xxs text-slate-400 leading-relaxed">
          POPIA Section 72 regulates the transfer of personal information outside of South Africa.
          Hosting customer directories or transaction ledger records in US or EU data centres (such as <code className="text-slate-300 bg-slate-900 px-1 py-0.5 rounded font-mono">us-east-1</code>) without explicitly documented cross-border authorization exposes businesses to legal liabilities.
        </p>

        <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800/80 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xxs">
          <div className="space-y-2">
            <div>
              <span className="text-slate-500 uppercase block font-mono text-[8px]">Current Database Region</span>
              <strong className="text-slate-200 font-mono text-xs">{sovereigntyStatus?.currentRegion || 'us-east-1 (N. Virginia)'}</strong>
            </div>
            <div>
              <span className="text-slate-500 uppercase block font-mono text-[8px]">Sovereignty Standing</span>
              <strong className={sovereigntyStatus?.compliant ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
                {sovereigntyStatus?.compliant
                  ? "Hosting conforms to localized data data-retention legal mandates (Cape Town af-south-1)."
                  : "WARNING: Cross-border hosting detected. POPIA requires database migration to Cape Town."}
              </strong>
            </div>
          </div>
          {!sovereigntyStatus?.compliant && (
            <button
              type="button"
              onClick={() => {
                alert('To resolve POPIA Non-Compliance:\n\n1. Provision a new Supabase project in region Cape Town (af-south-1).\n2. Backup and restore your database schema and data.\n3. Update your project configuration with the Cape Town project URL and credentials.');
              }}
              className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 border border-indigo-500/30 px-3 py-1.5 rounded-lg text-xxs font-bold transition-all active:scale-95 whitespace-nowrap"
            >
              Resolve Non-Compliance
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// src/components/dashboard/idea-validator/BusinessPlanModal.tsx
//
// Extracted from IdeaValidatorTool.tsx -- see IdeaInputForm.tsx for
// context. The printable/exportable full business plan modal. All plan
// text generation (generatePlanContent) and the actual
// download/copy/print handlers stay in the parent; this just renders
// the structured preview and the export toolbar.
import React from 'react';
import { X, FileText, Copy, Check, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { ModalShell } from '../../ui/ModalShell';
import { StatusBadge } from '../../ui/StatusBadge';

interface BusinessPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  ideaName: string;
  sector: string;
  targetMarket: string;
  strategicFocus: string;
  unitSellingPrice: string;
  unitCostPrice: string;
  capitalAvailable: string;
  validationResult: any;
  copiedPitch: boolean;
  onCopyPitch: () => void;
  onDownloadTxt: () => void;
  onDownloadMd: () => void;
  onPrint: () => void;
}

export function BusinessPlanModal({
  isOpen,
  onClose,
  ideaName,
  sector,
  targetMarket,
  strategicFocus,
  unitSellingPrice,
  unitCostPrice,
  capitalAvailable,
  validationResult,
  copiedPitch,
  onCopyPitch,
  onDownloadTxt,
  onDownloadMd,
  onPrint
}: BusinessPlanModalProps) {
  if (!isOpen || !validationResult) return null;

  const sellNum = parseFloat(unitSellingPrice) || 0;
  const costNum = parseFloat(unitCostPrice) || 0;
  const unitMargin = sellNum > 0 ? Math.round(((sellNum - costNum) / sellNum) * 100) : 0;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdropClick={false}
      maxWidth="4xl"
      panelClassName="p-6 space-y-6 text-left"
    >
      {/* Modal Header */}
      <div className="flex justify-between items-start border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <StatusBadge tone="info" size="xs" label="SMME411 Formal Business Plan" />
            <StatusBadge tone="success" size="xs" label={`SEDA Pre-Score: ${validationResult.microGrantScore}`} />
          </div>
          <h2 className="text-xl font-black text-slate-100 uppercase tracking-tight">{ideaName} - Official Plan & Playbook</h2>
          <p className="text-xs text-slate-400 font-mono">Compiled on {new Date().toLocaleDateString()} • Sector: {sector.toUpperCase()}</p>
        </div>

        <button
          onClick={onClose}
          className="p-2 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-full transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Modal Action Tools Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-3 rounded-2xl border border-slate-800">
        <span className="text-xs font-bold text-slate-300 font-mono flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-indigo-400" /> Plan Export Suite
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onCopyPitch}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-indigo-300 hover:text-slate-100 text-xs font-mono font-bold uppercase rounded-xl border border-slate-800 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            {copiedPitch ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-indigo-400" />}
            <span>{copiedPitch ? 'Copied Pitch' : 'Copy Pitch Summary'}</span>
          </button>

          <button
            onClick={onDownloadTxt}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-slate-100 text-xs font-mono font-bold uppercase rounded-xl border border-slate-800 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Text (.txt)</span>
          </button>

          <button
            onClick={onDownloadMd}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-slate-100 text-xs font-mono font-bold uppercase rounded-xl border border-slate-800 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
            <span>Markdown (.md)</span>
          </button>

          <button
            onClick={onPrint}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold uppercase rounded-xl shadow flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Structured Plan Render Body */}
      <div className="space-y-6 font-sans text-xs text-slate-300 leading-relaxed bg-slate-950 p-6 rounded-2xl border border-slate-800">

        {/* Section 1 */}
        <div className="space-y-2 border-b border-slate-800 pb-4">
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wide font-mono text-indigo-400 flex items-center gap-2">
            <span>1.</span> Executive Summary & Profile
          </h3>
          <p><strong>Venture Name:</strong> {ideaName}</p>
          <p><strong>Core Sector:</strong> {sector}</p>
          <p><strong>Target Market:</strong> {targetMarket}</p>
          <p><strong>Strategic Focus:</strong> {strategicFocus}</p>
          <p><strong>Prognosis:</strong> "{validationResult.tagline}"</p>
        </div>

        {/* Section 2 */}
        <div className="space-y-2 border-b border-slate-800 pb-4">
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wide font-mono text-indigo-400 flex items-center gap-2">
            <span>2.</span> Financial Projections & Unit Economics
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800 text-center">
            <div>
              <span className="text-[9px] text-slate-500 font-mono block">Selling Price</span>
              <span className="text-xs font-bold text-emerald-400 font-mono">R {unitSellingPrice}</span>
            </div>
            <div>
              <span className="text-[9px] text-slate-500 font-mono block">Cost Price</span>
              <span className="text-xs font-bold text-slate-300 font-mono">R {unitCostPrice}</span>
            </div>
            <div>
              <span className="text-[9px] text-slate-500 font-mono block">Unit Gross Margin</span>
              <span className="text-xs font-bold text-indigo-400 font-mono">
                {unitMargin}%
              </span>
            </div>
            <div>
              <span className="text-[9px] text-slate-500 font-mono block">Starting Capital</span>
              <span className="text-xs font-bold text-indigo-300 font-mono">{capitalAvailable}</span>
            </div>
          </div>
        </div>

        {/* Section 3 */}
        <div className="space-y-2 border-b border-slate-800 pb-4">
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wide font-mono text-indigo-400 flex items-center gap-2">
            <span>3.</span> SWOT Strategic Matrix
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-emerald-950/30 border border-emerald-900/40 rounded-xl space-y-1">
              <strong className="text-emerald-400 block font-mono text-[10px]">STRENGTHS & OPPORTUNITIES</strong>
              <ul className="list-disc list-inside space-y-1 text-slate-300">
                {validationResult.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            <div className="p-3 bg-rose-950/30 border border-rose-900/40 rounded-xl space-y-1">
              <strong className="text-rose-400 block font-mono text-[10px]">WEAKNESSES & RISKS</strong>
              <ul className="list-disc list-inside space-y-1 text-slate-300">
                {validationResult.blindspots?.map((b: string, i: number) => <li key={i}>{b}</li>)}
              </ul>
            </div>
          </div>
        </div>

        {/* Section 4 */}
        <div className="space-y-2">
          <h3 className="text-sm font-extrabold text-white uppercase tracking-wide font-mono text-indigo-400 flex items-center gap-2">
            <span>4.</span> Launch Milestones & Roadmap
          </h3>
          <div className="space-y-2">
            {validationResult.steps?.map((step: string, i: number) => (
              <div key={i} className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-start gap-3">
                <span className="w-5 h-5 bg-indigo-600 text-white font-mono text-xs font-bold rounded-full flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <div>
                  <span className="font-semibold text-slate-100 block">{step}</span>
                  {validationResult.stepHints?.[i] && (
                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                      Impact: {validationResult.stepHints[i]}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </ModalShell>
  );
}

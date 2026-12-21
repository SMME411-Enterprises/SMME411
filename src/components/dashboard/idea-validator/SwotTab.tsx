// src/components/dashboard/idea-validator/SwotTab.tsx
//
// Extracted from IdeaValidatorTool.tsx -- see IdeaInputForm.tsx for
// context. The "SWOT Matrix" results sub-tab: the four-quadrant
// strengths/weaknesses/opportunities/threats grid.
import React from 'react';
import { Sparkles } from 'lucide-react';

interface SwotTabProps {
  validationResult: any;
  communityInterestLevel: number;
  capitalAvailable: string;
  strategicFocus: string;
  competitorDensity: string;
}

export function SwotTab({ validationResult, communityInterestLevel, capitalAvailable, strategicFocus, competitorDensity }: SwotTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          Four-Quadrant SWOT Strategic Matrix
        </span>
        <span className="text-[9px] text-indigo-400 font-mono font-bold uppercase">
          Interactive Matrix
        </span>
      </div>

      {/* SWOT QUADRANTS GRID */}
      <div className="grid grid-cols-2 gap-3.5">
        {/* STRENGTHS */}
        <div className="bg-emerald-500/5 border border-emerald-500/10 p-3.5 rounded-2xl space-y-2 min-h-[140px]">
          <div className="flex items-center gap-1.5 border-b border-emerald-500/10 pb-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[9px] font-extrabold uppercase text-emerald-400 tracking-wider">Strengths (S)</span>
          </div>
          <ul className="space-y-1.5 text-[9px] text-slate-300 leading-relaxed">
            <li className="flex gap-1 items-start">
              <span className="text-emerald-400 font-bold">•</span>
              <span>{validationResult.strengths?.[0] || 'Local operational advantage'}</span>
            </li>
            <li className="flex gap-1 items-start">
              <span className="text-emerald-400 font-bold">•</span>
              <span>{communityInterestLevel} pre-committed neighbors establish immediate product-market fit.</span>
            </li>
            <li className="flex gap-1 items-start">
              <span className="text-emerald-400 font-bold">•</span>
              <span>{strategicFocus === 'lowCapital' ? 'Extremely low daily break-even threshold.' : 'Optimized local setup model.'}</span>
            </li>
          </ul>
        </div>

        {/* WEAKNESSES */}
        <div className="bg-rose-500/5 border border-rose-500/10 p-3.5 rounded-2xl space-y-2 min-h-[140px]">
          <div className="flex items-center gap-1.5 border-b border-rose-500/10 pb-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            <span className="text-[9px] font-extrabold uppercase text-rose-400 tracking-wider">Weaknesses (W)</span>
          </div>
          <ul className="space-y-1.5 text-[9px] text-slate-300 leading-relaxed">
            <li className="flex gap-1 items-start">
              <span className="text-rose-400 font-bold">•</span>
              <span>{validationResult.blindspots?.[0] || 'Capital leverage constraints'}</span>
            </li>
            <li className="flex gap-1 items-start">
              <span className="text-rose-400 font-bold">•</span>
              <span>Restricted capital {capitalAvailable} limits initial bulk inventory purchasing capacity.</span>
            </li>
            <li className="flex gap-1 items-start">
              <span className="text-rose-400 font-bold">•</span>
              <span>Higher sensitivity to municipal space permit eviction risks.</span>
            </li>
          </ul>
        </div>

        {/* OPPORTUNITIES */}
        <div className="bg-blue-500/5 border border-blue-500/10 p-3.5 rounded-2xl space-y-2 min-h-[140px]">
          <div className="flex items-center gap-1.5 border-b border-blue-500/10 pb-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            <span className="text-[9px] font-extrabold uppercase text-blue-400 tracking-wider">Opportunities (O)</span>
          </div>
          <ul className="space-y-1.5 text-[9px] text-slate-300 leading-relaxed">
            <li className="flex gap-1 items-start">
              <span className="text-blue-400 font-bold">•</span>
              <span>SEDA micro-financing pre-score ({validationResult.microGrantScore}) provides access to grants.</span>
            </li>
            <li className="flex gap-1 items-start">
              <span className="text-blue-400 font-bold">•</span>
              <span>Access regional supplier buying networks via SMME411 portal.</span>
            </li>
            <li className="flex gap-1 items-start">
              <span className="text-blue-400 font-bold">•</span>
              <span>{strategicFocus === 'solar' ? 'Uninterrupted power supplies during daily load-shedding cycles.' : 'Expand services using micro-cash turnovers.'}</span>
            </li>
          </ul>
        </div>

        {/* THREATS */}
        <div className="bg-amber-500/5 border border-amber-500/10 p-3.5 rounded-2xl space-y-2 min-h-[140px]">
          <div className="flex items-center gap-1.5 border-b border-amber-500/10 pb-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span className="text-[9px] font-extrabold uppercase text-amber-400 tracking-wider">Threats (T)</span>
          </div>
          <ul className="space-y-1.5 text-[9px] text-slate-300 leading-relaxed">
            <li className="flex gap-1 items-start">
              <span className="text-amber-400 font-bold">•</span>
              <span>{validationResult.blindspots?.[1] || 'Supplier pricing inflation'}</span>
            </li>
            <li className="flex gap-1 items-start">
              <span className="text-amber-400 font-bold">•</span>
              <span>Encroachment risks due to {competitorDensity} density in selected corridor.</span>
            </li>
            <li className="flex gap-1 items-start">
              <span className="text-amber-400 font-bold">•</span>
              <span>Macro price spikes on raw input logistics.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

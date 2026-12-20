// src/components/dashboard/idea-validator/BlueprintTab.tsx
//
// Extracted from IdeaValidatorTool.tsx -- see IdeaInputForm.tsx for
// context. The "Launch Playbook" results sub-tab: the sequential
// checkable action steps plus the AI coach advisory text and a short
// strengths/blindspots summary.
import React from 'react';
import { Compass, BookOpen } from 'lucide-react';

interface BlueprintTabProps {
  validationResult: any;
  checkedSteps: boolean[];
  onStepCheck: (index: number) => void;
  launchProgressPercentage: number;
}

export function BlueprintTab({ validationResult, checkedSteps, onStepCheck, launchProgressPercentage }: BlueprintTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400/10" />
          Sequential Action Plan (Click to pre-vet)
        </span>
        <span className="text-[9px] bg-indigo-950 text-indigo-300 font-mono px-2 py-0.5 rounded border border-indigo-900 font-bold">
          {launchProgressPercentage}% Vetted
        </span>
      </div>

      {/* THE SEQUENTIAL CHECKABLE Blueprints */}
      <div className="space-y-2 font-sans">
        {validationResult.steps?.map((step: string, idx: number) => (
          <div
            key={idx}
            onClick={() => onStepCheck(idx)}
            className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
              checkedSteps[idx]
                ? 'bg-indigo-500/10 border-indigo-500/30 text-white'
                : 'bg-slate-900 border-slate-900 hover:border-slate-800 text-slate-300'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              <div className={`w-4 h-4 rounded-xl border flex items-center justify-center font-mono text-[9px] font-bold ${
                checkedSteps[idx]
                  ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                  : 'border-slate-700 text-slate-400'
              }`}>
                {checkedSteps[idx] ? '✓' : `0${idx + 1}`}
              </div>
            </div>

            <div className="flex-1 space-y-1">
              <span className={`text-[10px] leading-relaxed block ${checkedSteps[idx] ? 'line-through text-slate-400' : ''}`}>
                {step}
              </span>
              {validationResult.stepHints?.[idx] && (
                <span className="text-[8.5px] text-slate-500 block font-mono">
                  💡 strategic impact: {validationResult.stepHints[idx]}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* AI TEXT CONTAINER FOR EXTENDED BLUEPRINT */}
      {validationResult.markdownText && (
        <div className="border-t border-slate-900/60 pt-3">
          <div className="text-[9px] font-black uppercase text-slate-500 tracking-wider mb-2 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-slate-500" />
            AI Coach Advisory Output
          </div>
          <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 text-[10px] text-slate-300 leading-relaxed font-sans max-h-[140px] overflow-y-auto whitespace-pre-wrap scrollbar-thin">
            {validationResult.markdownText}
          </div>
        </div>
      )}

      {/* DYNAMIC SUMMARY STATUS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-3">
          <span className="text-[8px] font-bold text-slate-500 block uppercase font-mono mb-1">Local Advantages</span>
          <ul className="space-y-1 text-[9.5px] text-slate-400 leading-snug">
            {validationResult.strengths?.slice(0, 2).map((st: string, idx: number) => (
              <li key={idx} className="flex gap-1.5 items-start">
                <span className="text-emerald-400 font-bold shrink-0">•</span>
                <span>{st}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-3">
          <span className="text-[8px] font-bold text-slate-500 block uppercase font-mono mb-1">Critical Roadblocks</span>
          <ul className="space-y-1 text-[9.5px] text-slate-400 leading-snug">
            {validationResult.blindspots?.slice(0, 2).map((bl: string, idx: number) => (
              <li key={idx} className="flex gap-1.5 items-start">
                <span className="text-amber-500 font-bold shrink-0">•</span>
                <span>{bl}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

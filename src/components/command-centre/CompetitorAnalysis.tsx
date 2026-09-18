import React from 'react';
import { Target, ShieldAlert } from 'lucide-react';

export interface Competitor {
  name: string;
  marketShare: number;
  strength: number; // 1-10
  threat: number; // 1-10
}

export interface CompetitorAnalysisProps {
  competitors: Competitor[];
}

export function CompetitorAnalysis({ competitors }: CompetitorAnalysisProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-bold text-base text-slate-900 dark:text-white">Competitive Landscape Matrix</h3>
        <Target className="w-5 h-5 text-indigo-500" />
      </div>
      <p className="text-xs text-slate-500 mb-4">Benchmarking feature depth, field presence & platform adoption</p>

      <div className="space-y-3">
        {competitors.map((comp) => {
          const isUs = comp.name.includes('SMME411');
          return (
            <div
              key={comp.name}
              className={`p-3 rounded-xl border transition-all ${
                isUs
                  ? 'bg-blue-50/60 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700/60 ring-1 ring-blue-500/20'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/60'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  {comp.name}
                  {isUs && (
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-blue-600 text-white font-bold">
                      OUR APP
                    </span>
                  )}
                </span>
                <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                  {comp.marketShare}% Share
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px] font-mono">
                <div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-0.5">
                    <span>Tech Strength</span>
                    <span>{comp.strength}/10</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${isUs ? 'bg-emerald-500' : 'bg-blue-500'}`}
                      style={{ width: `${comp.strength * 10}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-0.5">
                    <span>Threat Rating</span>
                    <span>{comp.threat}/10</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${comp.threat > 6 ? 'bg-rose-500' : 'bg-amber-500'}`}
                      style={{ width: `${comp.threat * 10}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

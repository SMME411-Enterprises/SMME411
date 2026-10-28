import React from 'react';
import { CheckCircle2, Circle, Sparkles, ArrowRight } from 'lucide-react';

interface JourneyProgressProps {
  currentLevel?: number;
  onNavigateToTab?: (tab: string) => void;
}

export function BusinessJourneyProgress({ currentLevel = 4, onNavigateToTab }: JourneyProgressProps) {
  const levels = [
    { id: 1, name: 'Business Level 1', icon: '🚀', desc: 'Informal Trader Basics' },
    { id: 2, name: 'Business Level 2', icon: '📈', desc: 'CIPC Registration' },
    { id: 3, name: 'Business Level 3', icon: '📊', desc: 'Bank Statement Verified' },
    { id: 4, name: 'Verified', icon: '✅', desc: 'Live Biometrics & DHA Pin' },
    { id: 5, name: 'Fundable', icon: '💰', desc: 'SEFA Micro-Loan Ready' },
    { id: 6, name: 'Growth Ready', icon: '🌱', desc: 'Supply Chain Whitelisted' },
    { id: 7, name: 'Investment Ready', icon: '💎', desc: 'Institutional ESG Approved' },
    { id: 8, name: 'Export Ready', icon: '🌍', desc: 'Cross-Border Trading' },
  ];

  return (
    <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight">Your Business Journey</h2>
          <p className="text-xs text-slate-400 mt-1">
            Progress through the 8 official SMME411 compliance milestones.
          </p>
        </div>
        <span className="px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-mono rounded-full font-semibold">
          Level {currentLevel} of 8
        </span>
      </div>

      <div className="space-y-4">
        {levels.map((level, index) => {
          const isCompleted = level.id < currentLevel;
          const isCurrent = level.id === currentLevel;

          return (
            <div
              key={level.id}
              className={`p-4 rounded-xl border transition-all ${
                isCurrent
                  ? 'bg-indigo-950/40 border-indigo-500/50 shadow-lg shadow-indigo-950/50'
                  : isCompleted
                  ? 'bg-slate-900/60 border-slate-800/80 opacity-90'
                  : 'bg-slate-900/30 border-slate-800/40 opacity-50'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`
                  w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 font-bold
                  ${isCompleted ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : ''}
                  ${isCurrent ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/40' : ''}
                  ${!isCompleted && !isCurrent ? 'bg-slate-800 text-slate-500 border border-slate-700' : ''}
                `}>
                  {isCompleted ? '✓' : level.icon}
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className={`font-semibold text-sm ${isCurrent ? 'text-white' : isCompleted ? 'text-slate-200' : 'text-slate-400'}`}>
                      {level.name}
                    </span>
                    {isCurrent && (
                      <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                        ← Current Milestone
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{level.desc}</p>

                  {isCurrent && (
                    <div className="mt-3 text-xs text-indigo-200 bg-slate-900/90 border border-indigo-500/30 p-3 rounded-xl space-y-2">
                      <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                        Complete these 3 tasks to advance to {levels[index + 1]?.name || 'Next Tier'}:
                      </div>
                      <ul className="space-y-1 pl-2 text-slate-300 font-mono text-[11px]">
                        <li>• Verify Live 3D Facial Biometric Stream</li>
                        <li>• Sync 3-Month Automated Bank Feed</li>
                        <li>• Confirm SARS Tax Clearance Certificate</li>
                      </ul>
                      <button
                        onClick={() => onNavigateToTab?.('verification')}
                        className="mt-2 text-xs font-medium text-indigo-300 hover:text-slate-100 flex items-center gap-1 cursor-pointer pt-1"
                      >
                        Start Next Task <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

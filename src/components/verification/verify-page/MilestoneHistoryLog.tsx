// src/components/verification/verify-page/MilestoneHistoryLog.tsx
//
// Extracted from VerifyPage.tsx -- see SearchPanel.tsx for context on
// this split. Pure presentation over result.milestones.
import React from 'react';
import { Shield } from 'lucide-react';
import { VerificationMilestone } from './types';

interface MilestoneHistoryLogProps {
  milestones?: VerificationMilestone[];
}

export function MilestoneHistoryLog({ milestones }: MilestoneHistoryLogProps) {
  return (
    <div className="pt-6 border-t border-slate-800/80 space-y-4" id="trust-milestones-log-container">
      <h3 className="text-xs uppercase font-mono tracking-wider font-extrabold text-indigo-400 flex items-center gap-1.5">
        <Shield size={14} className="text-indigo-400" />
        Trust Milestone History Log
      </h3>
      <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
        Official timeline documenting when this enterprise achieved verified milestones, unlocking higher Trust and facilitation caps.
      </p>

      {!milestones || milestones.length === 0 ? (
        <p className="text-[10px] text-slate-500 font-mono italic">
          Milestone history unavailable for this certificate.
        </p>
      ) : null}
      <div className="relative border-l border-slate-800 pl-4 ml-2.5 space-y-4 py-1" id="milestones-timeline">
        {(milestones || []).map((milestone, idx) => {
          const isCompleted = milestone.status === 'COMPLETED';
          return (
            <div key={idx} className="relative group/milestone" id={`milestone-step-${milestone.stage.toLowerCase()}`}>
              {/* Circle Bullet */}
              <div className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border transition-all duration-300 ${
                isCompleted
                  ? 'bg-emerald-400 border-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.4)]'
                  : 'bg-slate-950 border-slate-800'
              }`} />

              <div className="space-y-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className={`text-[11px] font-bold tracking-tight uppercase font-mono ${isCompleted ? 'text-slate-100' : 'text-slate-500'}`}>
                    {milestone.label}
                  </span>
                  {isCompleted && (
                    <div className="flex items-center gap-2 font-mono text-[9px] text-slate-400">
                      {milestone.date && (
                        <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          Achieved: {new Date(milestone.date).toLocaleDateString()}
                        </span>
                      )}
                      {milestone.score && (
                        <span className="bg-indigo-950/40 text-indigo-400 px-2 py-0.5 rounded border border-indigo-900/40 font-bold">
                          {milestone.score} PTS
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed max-w-2xl">
                  {milestone.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

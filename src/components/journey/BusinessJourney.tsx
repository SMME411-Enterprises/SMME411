// src/components/journey/BusinessJourney.tsx
import React from 'react';
import { BUSINESS_LEVELS } from '../../lib/journey/business-levels';
import { Card } from '../ui/Card';
import { CheckCircle2, ArrowRight, ShieldCheck, Award } from 'lucide-react';

export interface BusinessJourneyProps {
  currentLevel?: number;
  userTrustScore?: number;
  currentTrustScore?: number;
  onSelectLevel?: (level: number) => void;
}

export function BusinessJourney({ currentLevel = 1, userTrustScore = 0, currentTrustScore, onSelectLevel }: BusinessJourneyProps) {
  const displayTrustScore = currentTrustScore ?? userTrustScore;
  return (
    <Card radius="2xl" padding="none" className="p-6 text-slate-100 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs uppercase tracking-wider">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Enterprise DNA Progress</span>
          </div>
          <h2 className="text-xl font-bold font-sans text-slate-100 mt-1">Your Business Journey</h2>
        </div>
        
        <div className="flex items-center gap-3 bg-slate-800/80 px-4 py-2 rounded-xl border border-slate-700/60">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase">Current Trust Score</div>
            <div className="text-sm font-bold font-mono text-emerald-400">{displayTrustScore} / 1000</div>
          </div>
        </div>
      </div>

      <div className="relative pl-2 sm:pl-4">
        {/* Progress connecting vertical line */}
        <div className="absolute left-6 sm:left-8 top-8 bottom-8 w-1 bg-slate-800 rounded-full">
          <div
            className="w-1 bg-gradient-to-b from-indigo-500 via-amber-400 to-emerald-400 rounded-full transition-all duration-1000"
            style={{ height: `${Math.min(100, Math.max(0, ((currentLevel - 1) / 9) * 100))}%` }}
          />
        </div>

        <div className="space-y-6">
          {BUSINESS_LEVELS.map((level) => {
            const isCompleted = level.level < currentLevel;
            const isCurrent = level.level === currentLevel;

            return (
              <div
                key={level.level}
                onClick={() => onSelectLevel?.(level.level)}
                className={`flex items-start gap-4 sm:gap-6 relative group p-3 rounded-xl transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-indigo-950/40 border border-indigo-500/40 shadow-lg shadow-indigo-950/50'
                    : 'hover:bg-slate-800/40'
                }`}
              >
                {/* Node icon circle */}
                <div
                  className={`flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-xl sm:text-2xl z-10 transition-all ${
                    isCompleted
                      ? 'bg-emerald-950 border-2 border-emerald-500 text-emerald-300'
                      : isCurrent
                      ? 'bg-indigo-900 border-2 border-amber-400 text-amber-300 ring-4 ring-indigo-500/20 animate-pulse'
                      : 'bg-slate-800 border-2 border-slate-700 text-slate-500'
                  }`}
                >
                  {level.icon}
                </div>

                {/* Content */}
                <div className="flex-1 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className={`text-base font-bold font-sans ${isCurrent ? 'text-white' : isCompleted ? 'text-slate-200' : 'text-slate-400'}`}>
                      Level {level.level}: {level.name}
                    </h3>

                    {isCompleted && (
                      <span className="flex items-center gap-1 text-xs font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" /> Completed
                      </span>
                    )}

                    {isCurrent && (
                      <span className="flex items-center gap-1 text-xs font-mono text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/30">
                        ← You are here
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 mt-1 font-sans">{level.requirement}</p>

                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                    <span className="font-mono text-indigo-400 font-medium">Req: {level.trustScore}+ Trust Score</span>
                    {level.perks && (
                      <div className="flex flex-wrap gap-1.5">
                        {level.perks.map((perk, i) => (
                          <span key={i} className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded border border-slate-700">
                            ✨ {perk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

import React from 'react';
import { Shield, Award, CheckCircle, ArrowUpRight, HelpCircle } from 'lucide-react';
import { getTrustTier, getNextTrustTier, pointsToNextTier } from '@/lib/score/trustScale';

interface BreakdownItem {
  id: string;
  label: string;
  icon: string;
  points: number;
  maxPoints: number;
  action: string;
}

interface GranularTrustScoreProps {
  score: number;
  level?: string;
  breakdown?: BreakdownItem[];
}

// Matches TrustScoreEngine's real 0-1000 scale and 5-tier thresholds
// (src/lib/trust/TrustScoreEngine.ts getLevel) -- this component used to
// have its own, unrelated 0-200/3-tier scheme, so any real score above
// 150 always rendered as "Platinum Level" regardless of the actual
// (possibly much lower) tier computed server-side.
const LEVEL_STYLES: Record<string, { name: string; color: string; bg: string }> = {
  DIAMOND: { name: 'Diamond Level', color: 'text-cyan-300', bg: 'bg-cyan-950/40 border-cyan-500/20' },
  PLATINUM: { name: 'Platinum Level', color: 'text-indigo-400', bg: 'bg-indigo-950/40 border-indigo-500/20' },
  GOLD: { name: 'Gold Level', color: 'text-amber-400', bg: 'bg-amber-950/40 border-amber-500/20' },
  SILVER: { name: 'Silver Level', color: 'text-slate-300', bg: 'bg-slate-900 border-slate-700' },
  BRONZE: { name: 'Bronze Level', color: 'text-orange-400', bg: 'bg-orange-950/30 border-orange-700/30' },
};

// Reads from the canonical trust scale (src/lib/score/trustScale.ts) instead of
// a separately hardcoded copy of the same cutoffs, so this can't drift again.
function levelFromScore(val: number): string {
  return getTrustTier(val).id.toUpperCase();
}

export function GranularTrustScore({ score, level: levelProp, breakdown = [] }: GranularTrustScoreProps) {
  // Prefer the already-computed server-side level (correct even if this
  // component's own score->tier thresholds ever drift from
  // TrustScoreEngine's); only derive one locally when the caller doesn't
  // have it.
  const level = LEVEL_STYLES[(levelProp || '').toUpperCase()] || LEVEL_STYLES[levelFromScore(score)];

  // trustScale.ts already computes exactly this ("points still needed to
  // reach the next tier") but had zero callers anywhere in the app -- no
  // screen ever told a user concretely how close they are to the next
  // tier, despite the data existing. Surfaced here next to the tier badge.
  const nextTier = getNextTrustTier(score);
  const pointsNeeded = pointsToNextTier(score);

  return (
    <div className="p-6 bg-slate-950/40 border border-slate-800/80 rounded-3xl space-y-6" id="granular-trust-score-widget">
      {/* Main Score Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-900">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Shield size={24} />
          </div>
          <div>
            <h3 className="text-xs uppercase font-mono tracking-wider font-extrabold text-slate-400">Trust Score Engine</h3>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-3xl font-black text-slate-100 font-mono tracking-tight">{score}</span>
              <span className="text-xs text-slate-500 font-mono font-bold">/ 1000 pts</span>
            </div>
            <p className="text-[10px] text-slate-500 font-mono mt-1">
              {nextTier
                ? <>+{pointsNeeded} pts to reach <span className="text-slate-300 font-bold">{nextTier.name}</span></>
                : 'Highest tier reached'}
            </p>
          </div>
        </div>

        <div className={`px-4 py-2 rounded-2xl border font-mono text-xxs font-bold uppercase tracking-wider ${level.bg} ${level.color} flex items-center gap-1.5`}>
          <Award size={13} />
          {level.name}
        </div>
      </div>

      {/* Granular Breakdown List */}
      <div className="space-y-3">
        <h4 className="text-xxs uppercase font-mono tracking-wider font-extrabold text-slate-500">How Your Score is Built</h4>
        
        {breakdown.length === 0 && (
          <p className="text-xxs text-slate-500 italic">No verification breakdown available yet.</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {breakdown.map((item) => {
            const isCompleted = item.points === item.maxPoints;
            const percentage = (item.points / item.maxPoints) * 100;

            return (
              <div key={item.id} className="p-3.5 bg-slate-950/60 border border-slate-900 hover:border-slate-800 rounded-2xl transition-all duration-300 flex items-start gap-3 relative overflow-hidden group">
                <div className="text-xl pt-0.5 select-none">{item.icon}</div>
                
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-200 font-sans group-hover:text-slate-100 transition-colors">{item.label}</span>
                    <span className="text-xxs font-mono font-black text-indigo-400">+{item.points} pts</span>
                  </div>
                  
                  <div className="w-full bg-slate-900/80 rounded-full h-1 overflow-hidden border border-slate-800/10">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${isCompleted ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                <div className="absolute top-3.5 right-3.5 flex items-center">
                  {isCompleted ? (
                    <span className="text-[8px] font-mono font-extrabold uppercase bg-emerald-950/50 border border-emerald-900/40 text-emerald-400 px-1.5 py-0.5 rounded-md">
                      Verified
                    </span>
                  ) : (
                    <span className="text-[8px] font-mono font-extrabold uppercase bg-indigo-950/50 border border-indigo-900/40 text-indigo-400 px-1.5 py-0.5 rounded-md">
                      Pending
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Improvement Suggestions */}
      {breakdown.some(item => item.points < item.maxPoints) && (
      <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle size={14} className="text-indigo-400 animate-pulse" />
          <h4 className="text-xxs uppercase font-mono tracking-wider font-extrabold text-indigo-300">How to Improve Your Score</h4>
        </div>

        <div className="space-y-2.5">
          {breakdown
            .filter(item => item.points < item.maxPoints)
            .map((item) => {
              const remainingPoints = item.maxPoints - item.points;
              return (
                <div key={item.id} className="flex items-start sm:items-center justify-between gap-3 text-xxs font-mono border-b border-indigo-950/40 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="select-none">{item.icon}</span>
                    <span>{item.action}</span>
                  </div>
                  <span className="text-indigo-400 font-extrabold shrink-0 flex items-center gap-1">
                    +{remainingPoints} PTS <ArrowUpRight size={12} />
                  </span>
                </div>
              );
            })}
        </div>
      </div>
      )}
    </div>
  );
}

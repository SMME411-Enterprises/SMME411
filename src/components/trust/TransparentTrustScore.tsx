import React from 'react';
import { AnimatedTrustScore } from './AnimatedTrustScore';
import { getTrustTier } from '../../lib/score/trustScale';

export interface ScoreComponent {
  id: string;
  label: string;
  score: number;
  max: number;
  help?: string;
}

export interface NextActionInfo {
  needed: string;
  action: string;
  // Omitted rather than guessed -- no real per-step point value is tracked
  // for pending verification steps, only a fixed per-component max.
  points?: number;
}

interface TransparentTrustScoreProps {
  score: number;
  components: ScoreComponent[];
  nextAction: NextActionInfo;
}

export function TransparentTrustScore({ score, components, nextAction }: TransparentTrustScoreProps) {
  // Tier thresholds come from the shared 0-1000 scale (trustScale.ts) so this
  // never drifts from what TrustBadge/GranularTrustScore show for the same score.
  const TIER_STYLES: Record<string, string> = {
    bronze: 'text-amber-700 bg-amber-800/10 border-amber-800/30',
    silver: 'text-slate-300 bg-slate-500/10 border-slate-500/30',
    gold: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    platinum: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30',
    diamond: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30',
  };
  const tier = getTrustTier(score);
  const badge = { name: `${tier.name} Tier Member`, style: TIER_STYLES[tier.id] };

  return (
    <div className="bg-slate-950 p-6 rounded-3xl border border-slate-800 space-y-5 text-left animate-fade-in" id="transparent-trustscore-panel">
      {/* High-level score presentation */}
      <div className="flex items-center justify-between p-4.5 bg-slate-900 rounded-2xl border border-slate-800/80">
        <div className="flex items-center gap-4">
          <AnimatedTrustScore score={score} size="xl" showSparkle />
          <div className="space-y-0.5 font-mono">
            <div className="text-xxs text-slate-500 font-bold uppercase tracking-wider">Out of 1000 pts</div>
            <div className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${badge.style}`}>
              {badge.name}
            </div>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-mono font-bold text-slate-400">DOUBLE LEDGER VERIFIED</span>
          <span className="block text-[9px] text-emerald-400 font-mono mt-0.5">🟢 ACTIVE FEED SECURE</span>
        </div>
      </div>

      {/* Breakdown sliders */}
      <div className="space-y-3">
        <h4 className="text-xxs font-mono font-black uppercase tracking-widest text-slate-500">
          ⚖️ Compliance & Risk Matrix Breakdown
        </h4>
        <div className="space-y-3.5">
          {components.map((comp) => {
            const percent = Math.min(100, Math.round((comp.score / comp.max) * 100));
            return (
              <div key={comp.id} className="space-y-1">
                <div className="flex justify-between text-xxs font-mono font-bold text-slate-300">
                  <span>{comp.label}</span>
                  <span>{comp.score} / {comp.max} pts</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div 
                    className="bg-indigo-500 h-2 rounded-full transition-all duration-700" 
                    style={{ width: `${percent}%` }} 
                  />
                </div>
                {comp.help && (
                  <p className="text-[9.5px] font-mono text-slate-500">{comp.help}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Actionable recommendation advice */}
      <div className="bg-indigo-950/20 border border-indigo-900/30 p-4 rounded-2xl space-y-1.5 font-mono">
        <div className="flex items-center gap-1.5 text-indigo-400 text-xxs font-black uppercase">
          <span>💡 Score Boost Advice</span>
        </div>
        <p className="text-[10.5px] text-slate-300 leading-relaxed font-sans">
          {nextAction.needed} → <span className="font-bold text-slate-100">{nextAction.action}</span>
          {typeof nextAction.points === 'number' && (
            <> to increase your Trust Score by <span className="text-emerald-400 font-bold">+{nextAction.points} points</span></>
          )}.
        </p>
      </div>
    </div>
  );
}
export default TransparentTrustScore;

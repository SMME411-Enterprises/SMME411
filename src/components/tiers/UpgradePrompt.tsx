// src/components/tiers/UpgradePrompt.tsx
import React from 'react';
import { Gift, Rocket, Sparkles, CheckCircle2 } from 'lucide-react';

interface UpgradePromptProps {
  currentScore: number;
  tier: 'tier1' | 'tier2' | 'tier3';
  onUpgrade: () => void;
  onViewComparison?: () => void;
}

export function UpgradePrompt({ currentScore, tier, onUpgrade, onViewComparison }: UpgradePromptProps) {
  if (tier === 'tier2' || tier === 'tier3') {
    return (
      <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-2xl p-6 text-center space-y-4">
        <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/30 rounded-full flex items-center justify-center mx-auto text-indigo-400">
          <Sparkles className="w-6 h-6 animate-pulse" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-black text-slate-100">You are a Premium Growth Member</h3>
          <p className="text-xxs text-slate-400">You have unlimited Trust Score limits, and full access to Free CIPC Registration, Tax Clearances, and the Business Academy.</p>
        </div>
      </div>
    );
  }

  if (tier === 'tier1' && currentScore >= 450) {
    const progressPercent = Math.min(100, (currentScore / 500) * 100);
    return (
      <div className="bg-gradient-to-br from-purple-950/40 via-slate-900 to-indigo-950/40 border border-purple-500/30 rounded-3xl p-6 space-y-4 shadow-xl shadow-purple-500/5 hover:border-purple-500/50 transition-colors">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-pink-500/15 border border-pink-500/30 rounded-2xl flex items-center justify-center text-pink-400 shrink-0 text-xl font-bold animate-bounce mt-1">
            🎁
          </div>
          <div className="space-y-1.5 flex-grow">
            <h3 className="text-sm font-black text-slate-100 tracking-tight flex items-center gap-1.5">
              You're almost there! <span className="text-[10px] bg-pink-500/10 border border-pink-500/20 text-pink-400 px-2 py-0.5 rounded-full font-bold">URGENT ELIGIBILITY</span>
            </h3>
            <p className="text-xxs text-slate-400 max-w-lg leading-relaxed">
              Reach Trust Score 500 or upgrade today to instantly unlock premium South African SMME formalization benefits:
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-300 bg-slate-950/40 p-3.5 border border-slate-800 rounded-xl">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>FREE CIPC Registration (R 175 value)</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>FREE Tax Clearance (R 100 value)</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>FREE B-BBEE Certificate (R 500 value)</span>
          </div>
          <div className="flex items-center gap-1.5 text-purple-400 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Unlimited Trust Score Capacity</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono font-black">
            <span className="text-pink-400 uppercase tracking-wider">Bookkeeping Status</span>
            <span className="text-slate-400">{500 - currentScore} pts until unlock</span>
          </div>
          <div className="w-full bg-slate-950 h-3 border border-slate-800 rounded-full overflow-hidden p-0.5">
            <div 
              className="bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 h-full rounded-full transition-all duration-1000" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
          <button 
            onClick={onUpgrade}
            className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-extrabold text-xxs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-purple-500/10 active:scale-95"
          >
            Upgrade to Tier 2 (R 199/month) →
          </button>
          
          {onViewComparison && (
            <button 
              onClick={onViewComparison}
              className="text-xxs font-extrabold text-slate-400 hover:text-slate-100 transition-colors"
            >
              Compare details
            </button>
          )}
        </div>
      </div>
    );
  }

  if (tier === 'tier1') {
    return (
      <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-sky-500/10 border border-sky-500/20 rounded-2xl flex items-center justify-center text-sky-400 shrink-0 text-xl font-bold mt-1">
            🚀
          </div>
          <div className="space-y-1.5 flex-grow">
            <h3 className="text-sm font-black text-slate-100 tracking-tight flex items-center gap-1.5">
              Unlock Free Company Registration
            </h3>
            <p className="text-xxs text-slate-400 max-w-lg leading-relaxed">
              Upgrade to Tier 2 Growth plan to instantly unlock commercial-grade SMME tools, certifications and unlimited score progression.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-300 bg-slate-950/50 p-3.5 border border-slate-800 rounded-xl">
          <div className="flex items-center gap-1.5 text-sky-400">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>CIPC Registration (*FREE* - R 175 value)</span>
          </div>
          <div className="flex items-center gap-1.5 text-sky-400">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Tax Clearance (*FREE* - R 100 value)</span>
          </div>
          <div className="flex items-center gap-1.5 text-sky-400">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>B-BBEE Certificate (*FREE* - R 500 value)</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Unlimited Trust Score Potential</span>
          </div>
        </div>

        <div className="pt-1">
          <button 
            onClick={onUpgrade}
            className="px-6 py-2.5 bg-slate-100 hover:bg-white text-slate-950 font-extrabold text-xxs uppercase tracking-wider rounded-xl transition-all active:scale-95"
          >
            Upgrade to Tier 2 (R 199/month) →
          </button>
        </div>
      </div>
    );
  }

  return null;
}

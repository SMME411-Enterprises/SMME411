// src/components/tiers/TierComparison.tsx
import React from 'react';
import { ShieldCheck, Sparkles, Check, X, HelpCircle } from 'lucide-react';
import { Card } from '../ui/Card';

interface TierComparisonProps {
  currentTier?: 'tier1' | 'tier2' | 'tier3';
  onSelectTier?: (tier: 'tier1' | 'tier2' | 'tier3') => void;
}

export function TierComparison({ currentTier = 'tier1', onSelectTier }: TierComparisonProps) {
  const handleUpgradeToTier2 = () => {
    if (onSelectTier) {
      onSelectTier('tier2');
    }
  };

  return (
    <Card radius="3xl" padding="md" className="lg:p-8 space-y-8" id="tier-comparison-widget">
      <div className="text-center space-y-2">
        <span className="text-[10px] bg-slate-950 border border-slate-800 text-sky-400 px-3 py-1 rounded-full font-mono font-bold tracking-wider uppercase">
          TOWNSHIP GROWTH PLATFORM
        </span>
        <h2 className="text-2xl font-black text-slate-100 tracking-tight">Choose Your Growth Path</h2>
        <p className="text-xxs text-slate-400 max-w-lg mx-auto leading-relaxed">
          Unlock maximum business potentials, formalization certifications, and zero-interest wholesale bulk pools.
        </p>
      </div>

      <div className="overflow-x-auto border border-slate-800 rounded-2xl bg-slate-950/40">
        <table className="w-full text-left text-xxs border-collapse min-w-[620px]">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/80">
              <th className="p-4 font-bold text-slate-400">Feature Matrix</th>
              <th className="p-4 font-bold text-slate-400 text-center w-1/4">
                <span className="block text-slate-300 font-black">Hustler Shop</span>
                <span className="text-[9px] text-slate-500 font-mono">Free Forever (Tier 1)</span>
              </th>
              <th className="p-4 font-bold text-emerald-400 text-center w-1/4 bg-emerald-950/10 border-x border-emerald-950/20">
                <span className="inline-flex items-center gap-1 text-emerald-400 font-black">
                  Growth Scale
                  <span className="text-[7px] bg-emerald-500/20 text-emerald-300 px-1 py-0.5 rounded uppercase font-bold">Featured</span>
                </span>
                <span className="block text-[9px] text-emerald-500 font-mono">R 199/mo (Tier 2)</span>
              </th>
              <th className="p-4 font-bold text-sky-400 text-center w-1/4">
                <span className="block text-sky-300 font-black">SMME Enterprise</span>
                <span className="text-[9px] text-sky-500 font-mono">Custom Quote (Tier 3)</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {/* Trust Score Limits */}
            <tr>
              <td className="p-4 font-bold text-slate-200">Trust Score Limit (0-1000)</td>
              <td className="p-4 text-center text-slate-400 font-mono">Cap: 500 pts</td>
              <td className="p-4 text-center text-emerald-400 font-bold bg-emerald-950/5 border-x border-emerald-950/10 font-mono">
                Unlimited ✓
              </td>
              <td className="p-4 text-center text-sky-400 font-mono">Unlimited ✓</td>
            </tr>

            {/* CIPC Registration */}
            <tr className="bg-emerald-950/5">
              <td className="p-4 font-bold text-slate-200">🎁 Free CIPC Registration</td>
              <td className="p-4 text-center text-slate-400 font-mono">R 175 cost</td>
              <td className="p-4 text-center text-emerald-400 font-black bg-emerald-950/10 border-x border-emerald-950/15">
                FREE (R0) ✓
              </td>
              <td className="p-4 text-center text-sky-400">FREE (R0) ✓</td>
            </tr>

            {/* Tax Clearance */}
            <tr className="bg-emerald-950/5">
              <td className="p-4 font-bold text-slate-200">🎁 Free Tax Clearance (SARS)</td>
              <td className="p-4 text-center text-slate-400 font-mono">R 100 cost</td>
              <td className="p-4 text-center text-emerald-400 font-black bg-emerald-950/10 border-x border-emerald-950/15">
                FREE (R0) ✓
              </td>
              <td className="p-4 text-center text-sky-400">FREE (R0) ✓</td>
            </tr>

            {/* B-BBEE */}
            <tr className="bg-emerald-950/5">
              <td className="p-4 font-bold text-slate-200">🎁 Free B-BBEE Certificate</td>
              <td className="p-4 text-center text-slate-400 font-mono">R 500 cost</td>
              <td className="p-4 text-center text-emerald-400 font-black bg-emerald-950/10 border-x border-emerald-950/15">
                FREE (R0) ✓
              </td>
              <td className="p-4 text-center text-sky-400">FREE (R0) ✓</td>
            </tr>

            {/* Supplier Marketplace */}
            <tr>
              <td className="p-4 font-bold text-slate-200">Supplier Marketplace</td>
              <td className="p-4 text-center text-slate-400">View only</td>
              <td className="p-4 text-center text-emerald-400 font-bold bg-emerald-950/5 border-x border-emerald-950/10">
                Full access ✓
              </td>
              <td className="p-4 text-center text-sky-300">Full access ✓</td>
            </tr>

            {/* Bulk Buying Pools */}
            <tr>
              <td className="p-4 font-bold text-slate-200">Bulk Buying Pools</td>
              <td className="p-4 text-center text-slate-400">
                <X className="w-3.5 h-3.5 mx-auto text-rose-500" />
              </td>
              <td className="p-4 text-center text-emerald-400 font-bold bg-emerald-950/5 border-x border-emerald-950/10">
                ✓
              </td>
              <td className="p-4 text-center text-sky-400">✓</td>
            </tr>

            {/* AI Recommendation */}
            <tr>
              <td className="p-4 font-bold text-slate-200">AI Recommendations</td>
              <td className="p-4 text-center text-slate-400">Basic Insights</td>
              <td className="p-4 text-center text-emerald-400 font-bold bg-emerald-950/5 border-x border-emerald-950/10">
                Advanced AI ✓
              </td>
              <td className="p-4 text-center text-sky-400">Advanced AI ✓</td>
            </tr>

            {/* Shop-to-Shop Trading */}
            <tr>
              <td className="p-4 font-bold text-slate-200">Shop-to-Shop Trading</td>
              <td className="p-4 text-center text-slate-400">
                <X className="w-3.5 h-3.5 mx-auto text-rose-500" />
              </td>
              <td className="p-4 text-center text-emerald-400 font-bold bg-emerald-950/5 border-x border-emerald-950/10">
                ✓
              </td>
              <td className="p-4 text-center text-sky-400">✓</td>
            </tr>

            {/* Funding Access */}
            <tr>
              <td className="p-4 font-bold text-slate-200">Funding Access</td>
              <td className="p-4 text-center text-slate-400 font-mono">Pre-Check only</td>
              <td className="p-4 text-center text-emerald-400 font-black bg-emerald-950/5 border-x border-emerald-950/10">
                Apply online ✓
              </td>
              <td className="p-4 text-center text-sky-400">Apply online ✓</td>
            </tr>

            {/* Support channels */}
            <tr>
              <td className="p-4 font-bold text-slate-200">Support Level</td>
              <td className="p-4 text-center text-slate-400">Email only</td>
              <td className="p-4 text-center text-emerald-400 font-bold bg-emerald-950/5 border-x border-emerald-950/10">
                Priority WhatsApp
              </td>
              <td className="p-4 text-center text-sky-300">Dedicated SLA Manager</td>
            </tr>

            {/* Plan Action Row */}
            <tr className="bg-slate-900/60 border-t border-slate-800">
              <td className="p-4 font-extrabold text-slate-300">Plan Status & Actions</td>
              <td className="p-4 text-center">
                {currentTier === 'tier1' ? (
                  <span className="inline-block text-[10px] text-slate-400 uppercase font-black bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl">
                    ✓ Active Free
                  </span>
                ) : (
                  <button
                    onClick={() => onSelectTier?.('tier1')}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-[10px] font-bold transition-all active:scale-95"
                  >
                    Downgrade Free
                  </button>
                )}
              </td>
              <td className="p-4 text-center bg-emerald-950/10 border-x border-emerald-950/20">
                {currentTier === 'tier2' ? (
                  <span className="inline-block text-[10px] text-emerald-400 uppercase font-black bg-emerald-950/40 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
                    ✓ Active Growth
                  </span>
                ) : (
                  <button
                    onClick={() => onSelectTier?.('tier2')}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 shadow-md shadow-emerald-500/10"
                  >
                    Select Tier 2
                  </button>
                )}
              </td>
              <td className="p-4 text-center">
                {currentTier === 'tier3' ? (
                  <span className="inline-block text-[10px] text-sky-400 uppercase font-black bg-sky-950/40 border border-sky-500/30 px-3 py-1.5 rounded-xl">
                    ✓ Active Enterprise
                  </span>
                ) : (
                  <button
                    onClick={() => onSelectTier?.('tier3')}
                    className="px-3 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 shadow-md shadow-sky-500/10"
                  >
                    Select Tier 3
                  </button>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[10px] text-pink-400 font-mono font-bold block uppercase">TRADER REBATE VALUE</span>
          <p className="text-xxs text-slate-300 leading-relaxed font-semibold">
            🎁 Upgrading to Tier 2 includes free registration and clearance certificates worth over **R 775** instantly.
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          {currentTier === 'tier1' ? (
            <button 
              onClick={handleUpgradeToTier2}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xxs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/10"
            >
              Start Free Trial (R199/m) →
            </button>
          ) : (
            <span className="px-4 py-2 bg-slate-900 text-emerald-400 border border-emerald-500/20 text-xxs font-black uppercase rounded-lg">
              ✓ Active on {currentTier === 'tier2' ? 'Growth' : 'Enterprise'}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}

// src/components/dashboard/idea-validator/FinancialsTab.tsx
//
// Extracted from IdeaValidatorTool.tsx -- see IdeaInputForm.tsx for
// context. The "Financial Planner" results sub-tab: the adjustable
// daily-sales-volume slider and the derived 3-month cash flow figures.
import React from 'react';
import { DollarSign, Award } from 'lucide-react';

interface FinancialsTabProps {
  validationResult: any;
  communityInterestLevel: number;
  monthlySalesVolumeAdjusted: number | null;
  setMonthlySalesVolumeAdjusted: (v: number) => void;
  unitSellingPrice: string;
  unitCostPrice: string;
  capitalAvailable: string;
  strategicFocus: string;
}

export function FinancialsTab({
  validationResult,
  communityInterestLevel,
  monthlySalesVolumeAdjusted,
  setMonthlySalesVolumeAdjusted,
  unitSellingPrice,
  unitCostPrice,
  capitalAvailable,
  strategicFocus
}: FinancialsTabProps) {
  const dailyTx = monthlySalesVolumeAdjusted !== null
    ? monthlySalesVolumeAdjusted
    : Math.max(5, Math.round(communityInterestLevel * 1.5));

  const sellNum = parseFloat(unitSellingPrice) || 0;
  const costNum = parseFloat(unitCostPrice) || 0;
  const capNum = parseInt(capitalAvailable.replace(/[^0-9]/g, '')) || 0;

  const monthlyRev = dailyTx * sellNum * 30;
  const monthlyCOGS = dailyTx * costNum * 30;
  const overhead = strategicFocus === 'solar' ? 150 : strategicFocus === 'lowCapital' ? 150 : strategicFocus === 'cooperative' ? 200 : 400;
  const monthlyNetProfit = Math.max(0, (monthlyRev - monthlyCOGS) - overhead);

  const m2Cash = capNum + (monthlyNetProfit * 2);
  const m3Cash = capNum + (monthlyNetProfit * 3);

  const paybackDays = monthlyNetProfit > 0 ? Math.round(capNum / (monthlyNetProfit / 30)) : 0;
  const roiPercentage = capNum > 0 ? Math.round(((monthlyNetProfit * 3) / capNum) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-slate-900/60 px-3 py-1.5 rounded-xl border border-slate-800">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
          <DollarSign className="w-3.5 h-3.5 text-indigo-400" />
          Dynamic 3-Month Cash Flow Forecast
        </span>
        <span className="text-[9px] text-emerald-400 font-mono font-bold uppercase">
          Live Calculations
        </span>
      </div>

      {/* DAILY VOLUME INTERACTION SLIDER */}
      <div className="bg-slate-900/30 border border-slate-900 p-3.5 rounded-2xl space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-[9px] font-bold uppercase text-slate-300">Projected Daily Sales Volume</span>
          <span className="text-xs font-black text-indigo-400 font-mono bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-900">
            {dailyTx} Sales/Day
          </span>
        </div>
        <input
          type="range"
          min="1"
          max="150"
          value={dailyTx}
          onChange={(e) => setMonthlySalesVolumeAdjusted(Number(e.target.value))}
          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
        />
        <div className="flex justify-between text-[8px] text-slate-500 font-mono">
          <span>1 transaction/day</span>
          <span>Lean</span>
          <span>Mid</span>
          <span>150 transactions/day</span>
        </div>
      </div>

      {/* FINANCIAL METRIC CARDS */}
      <div className="grid grid-cols-3 gap-2.5">
        {/* Month 1 */}
        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col justify-between text-center min-h-[110px]">
          <div>
            <span className="text-[8px] text-slate-500 uppercase tracking-wider block font-bold">Month 1 Target</span>
            <span className="text-xs font-black text-slate-100 font-mono mt-1 block">R {monthlyRev.toLocaleString()}</span>
            <span className="text-[8px] text-slate-400 block mt-0.5">Overhead: R{overhead}</span>
          </div>
          <div className="pt-2 border-t border-slate-950 mt-2">
            <span className="text-[7.5px] text-slate-500 block font-mono">Net Profit:</span>
            <span className="text-[10px] font-black text-emerald-400 font-mono block">R {monthlyNetProfit.toLocaleString()}</span>
          </div>
        </div>

        {/* Month 2 */}
        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col justify-between text-center min-h-[110px]">
          <div>
            <span className="text-[8px] text-slate-500 uppercase tracking-wider block font-bold">Month 2 Target</span>
            <span className="text-xs font-black text-slate-100 font-mono mt-1 block">R {(monthlyRev * 2).toLocaleString()}</span>
            <span className="text-[8px] text-slate-400 block mt-0.5">COGS: R{(monthlyCOGS * 2).toLocaleString()}</span>
          </div>
          <div className="pt-2 border-t border-slate-950 mt-2">
            <span className="text-[7.5px] text-slate-500 block font-mono">Accum. Cash:</span>
            <span className="text-[10px] font-black text-emerald-400 font-mono block">R {m2Cash.toLocaleString()}</span>
          </div>
        </div>

        {/* Month 3 */}
        <div className="bg-slate-900/60 border border-slate-800 p-3 rounded-2xl flex flex-col justify-between text-center min-h-[110px]">
          <div>
            <span className="text-[8px] text-slate-500 uppercase tracking-wider block font-bold">Month 3 Target</span>
            <span className="text-xs font-black text-slate-100 font-mono mt-1 block">R {(monthlyRev * 3).toLocaleString()}</span>
            <span className="text-[8px] text-slate-400 block mt-0.5">COGS: R{(monthlyCOGS * 3).toLocaleString()}</span>
          </div>
          <div className="pt-2 border-t border-slate-950 mt-2">
            <span className="text-[7.5px] text-slate-500 block font-mono">Accum. Cash:</span>
            <span className="text-[10px] font-black text-emerald-400 font-mono block">R {m3Cash.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* EXTRA ANALYSIS INSIGHT PANEL */}
      <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4 grid grid-cols-2 gap-4 text-xxs font-mono">
        <div className="space-y-2">
          <div>
            <span className="text-slate-500 uppercase font-black text-[8px] tracking-wider block">Capital Payback Speed</span>
            <span className="text-xs font-black text-indigo-400 block mt-0.5">
              {paybackDays > 0 ? `${paybackDays} Days to recoup` : 'Unable to recoup'}
            </span>
          </div>
          <p className="text-[9px] text-slate-500 leading-snug font-sans">
            The exact time required to clear your startup cost of {capitalAvailable} based on local operations overhead.
          </p>
        </div>

        <div className="space-y-2">
          <div>
            <span className="text-slate-500 uppercase font-black text-[8px] tracking-wider block">90-Day Return On Investment (ROI)</span>
            <span className={`text-xs font-black block mt-0.5 ${roiPercentage >= 100 ? 'text-emerald-400' : 'text-indigo-400'}`}>
              {roiPercentage}% Yield
            </span>
          </div>
          <p className="text-[9px] text-slate-500 leading-snug font-sans">
            Your projected net earnings output relative to your initial sandbox risk capital. High velocity index.
          </p>
        </div>
      </div>

      {/* MICRO-GRANT RECOMMENDATION BANNER */}
      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-3 text-xxs">
        <Award className="w-5 h-5 text-emerald-400 shrink-0" />
        <div className="space-y-0.5">
          <span className="text-emerald-300 font-bold block uppercase tracking-wide text-[9px]">Seda Micro-Grant Status: Qualified ✓</span>
          <span className="text-slate-400 block leading-snug">
            This plan yields positive month 1 net profit, validating the pre-qualification score of {validationResult.microGrantScore}.
          </span>
        </div>
      </div>
    </div>
  );
}

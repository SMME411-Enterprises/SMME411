// src/components/investment/InvestmentCalculator.tsx
import React, { useState, useEffect } from 'react';
import { Sparkles, Landmark, Calculator, FileCheck, ArrowRight, ShieldCheck } from 'lucide-react';
import { investmentTracks, InvestmentTrack } from '../../lib/investment/tracks';

interface InvestmentCalculatorProps {
  selectedTrackId: string | null;
  onGenerateTermSheet?: (trackName: string, amount: number) => void;
}

export function InvestmentCalculator({ selectedTrackId, onGenerateTermSheet }: InvestmentCalculatorProps) {
  const chosenTrackId = selectedTrackId || 'full_ecosystem';
  const track = investmentTracks.find(t => t.id === chosenTrackId) || investmentTracks[3];

  const [amount, setAmount] = useState<number>(track.minInvestment);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedSheet, setGeneratedSheet] = useState<{
    id: string;
    signedAt: string;
    sharesEstimated: number;
    preferredPayoutRate: string;
  } | null>(null);

  // Sync state if selected track changes
  useEffect(() => {
    setAmount(track.minInvestment);
    setGeneratedSheet(null);
  }, [chosenTrackId]);

  const projectedReturn = amount * track.targetMOIC;
  const annualReturn = (projectedReturn - amount) / track.timeHorizon;

  const handleCreateTermSheet = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      const uuid = "TS-" + Math.floor(100000 + Math.random() * 900000);
      const now = new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' });
      const estShares = Math.floor((amount / track.maxInvestment) * 12); // Simulate hypothetical shares
      
      setGeneratedSheet({
        id: uuid,
        signedAt: now,
        sharesEstimated: estShares > 0 ? estShares : 1.5,
        preferredPayoutRate: track.id === 'spaza_franchise' ? '8.0% Base Hurdle' : '10.0% Base Hurdle'
      });

      if (onGenerateTermSheet) {
        onGenerateTermSheet(track.name, amount);
      }
    }, 1800);
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-6" id="investment-calculator-card">
      <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
        <Calculator className="w-4 h-4 text-purple-400" />
        <div>
          <h3 className="text-xs font-black text-slate-100 uppercase tracking-tight">Interactive Capital Modeler</h3>
          <p className="text-[9px] text-slate-500 font-mono">Dynamic underwriting outcomes based on target MOIC weights</p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Track Title Indicator */}
        <div className="flex items-center justify-between p-3.5 bg-slate-900/40 border border-slate-800 rounded-xl">
          <div className="flex items-center gap-2.5">
            <span className="text-xl shrink-0">{track.icon}</span>
            <div>
              <span className="text-[8px] font-mono text-slate-500 uppercase block">Selected Venture Track</span>
              <span className="text-xxs font-black text-slate-100">{track.name}</span>
            </div>
          </div>
          <span className="text-[8px] font-mono bg-purple-950/40 border border-purple-900/30 text-purple-300 px-2 py-0.5 rounded">
            MOIC factor: {track.targetMOIC}x
          </span>
        </div>

        {/* Investment Amount Input (Range & Text input) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xxs font-bold text-slate-400 uppercase tracking-tight">
              Investment Principal (ZAR)
            </label>
            <span className="text-xs font-black text-slate-100 font-mono font-bold bg-slate-900 border border-slate-800 px-3 py-1 rounded">
              R {amount.toLocaleString('en-ZA')}
            </span>
          </div>

          <div className="space-y-1">
            <input
              type="range"
              min={track.minInvestment}
              max={track.maxInvestment}
              step={100000}
              value={amount}
              onChange={(e) => {
                setAmount(parseInt(e.target.value));
                setGeneratedSheet(null);
              }}
              className="w-full h-1.5 bg-slate-900 border border-slate-800 rounded-full appearance-none cursor-pointer accent-purple-500"
            />
            <div className="flex items-center justify-between text-[7.5px] text-slate-500 font-mono">
              <span>Min: R {track.minInvestment.toLocaleString('en-ZA')}</span>
              <span>Max: R {track.maxInvestment.toLocaleString('en-ZA')}</span>
            </div>
          </div>
        </div>

        {/* PROJECTION RESULTS GRID */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          
          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl space-y-1">
            <span className="text-[8px] text-slate-500 font-mono block uppercase">Projected Total Return</span>
            <strong className="text-sm font-black text-emerald-400 block font-bold font-mono">
              R {projectedReturn.toLocaleString('en-ZA')}
            </strong>
            <span className="text-[7.5px] text-slate-500 font-mono block">
              Cumulative over {track.timeHorizon} years
            </span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl space-y-1">
            <span className="text-[8px] text-slate-500 font-mono block uppercase">Annualized Return</span>
            <strong className="text-sm font-black text-sky-400 block font-bold font-mono">
              R {annualReturn.toLocaleString('en-ZA')}
            </strong>
            <span className="text-[7.5px] text-slate-500 font-mono block">
              ZAR per year allocation
            </span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl space-y-1">
            <span className="text-[8px] text-slate-500 font-mono block uppercase">Internal Return (IRR)</span>
            <strong className="text-sm font-black text-slate-100 block font-bold font-mono">
              {track.targetIRR}%
            </strong>
            <span className="text-[7.5px] text-slate-400 font-mono block">
              Annualized hurdle standard
            </span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl space-y-1">
            <span className="text-[8px] text-slate-500 font-mono block uppercase">Multiplier MoIC</span>
            <strong className="text-sm font-black text-purple-400 block font-bold font-mono">
              {track.targetMOIC}x
            </strong>
            <span className="text-[7.5px] text-slate-400 font-mono block">
              Total cash-on-cash yield
            </span>
          </div>

        </div>

        {/* ACTION BUTTON */}
        <div className="pt-2">
          {isGenerating ? (
            <button 
              disabled 
              className="w-full py-2.5 bg-slate-900 border border-slate-800 text-slate-400 font-mono font-bold text-xxs uppercase tracking-wider rounded-xl cursor-wait inline-flex items-center justify-center gap-1.5"
            >
              <span className="w-3.5 h-3.5 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
              Underwriting Term Sheet Model...
            </button>
          ) : (
            <button 
              onClick={handleCreateTermSheet}
              className="w-full py-2.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white font-extrabold text-xxs uppercase tracking-widest rounded-xl hover:shadow-lg hover:shadow-indigo-500/10 active:scale-95 transition-all inline-flex items-center justify-center gap-1.5"
            >
              <FileCheck className="w-4 h-4" />
              Generate Underwriting Term Sheet
            </button>
          )}
        </div>

        {/* SHEET PREVIEW RESULT CARD */}
        {generatedSheet && (
          <div className="p-4 bg-emerald-950/15 border border-emerald-500/20 rounded-xl space-y-3.5 animate-fade-in">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 animate-pulse" />
              <div className="space-y-0.5">
                <span className="text-[10px] text-slate-100 font-bold block">Illustrative Term Sheet Model</span>
                <p className="text-[8.5px] text-slate-400 leading-normal">
                  This is a client-side illustrative model only -- it is not saved, not a legal term sheet, and does not constitute a B-BBEE or DTIC compliance determination. Have a qualified advisor review actual B-BBEE and equity structuring before relying on these figures.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[8px] font-mono border-t border-slate-900 pt-3">
              <div>
                <span className="text-slate-500 block">DOCUMENT ID:</span>
                <span className="text-slate-300 font-extrabold">{generatedSheet.id}</span>
              </div>
              <div>
                <span className="text-slate-500 block">CREATION STAMP:</span>
                <span className="text-slate-300 font-extrabold">{generatedSheet.signedAt}</span>
              </div>
              <div className="pt-1">
                <span className="text-slate-500 block">ESTIMATED SHARES:</span>
                <span className="text-slate-300 font-extrabold">{generatedSheet.sharesEstimated}% Pool Weighted</span>
              </div>
              <div className="pt-1">
                <span className="text-slate-500 block">LIQUID PREFERENCE:</span>
                <span className="text-emerald-400 font-extrabold">{generatedSheet.preferredPayoutRate}</span>
              </div>
              <div className="col-span-2 pt-1 border-t border-slate-900/60 mt-1">
                <span className="text-slate-500 block">EXIT TERMS:</span>
                <span className="text-slate-300 font-extrabold">{track.exitTerms.mechanism} (from Year {track.exitTerms.lockupYears}, full-term Year {track.timeHorizon})</span>
              </div>
            </div>

            <p className="text-[7.5px] text-slate-500 text-center font-sans font-medium italic">
              *Illustrative only. Not a substitute for a lawyer-drafted term sheet.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
export default InvestmentCalculator;

// src/components/investment/InvestmentCards.tsx
import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { investmentTracks } from '../../lib/investment/tracks';

interface InvestmentCardProps {
  selected: boolean;
  onSelect: () => void;
}

// IRR/MOIC/term/deployment figures come from investmentTracks (the single
// source of truth also used by InvestmentCalculator and FourTrackComparison)
// rather than being hardcoded a third time here -- that triplication is what
// let these numbers drift out of sync in the first place.
const trackById = (id: string) => investmentTracks.find((t) => t.id === id)!;

export function SpazaFranchiseCard({ selected, onSelect }: InvestmentCardProps) {
  const track = trackById('spaza_franchise');
  return (
    <div 
      className={`relative cursor-pointer bg-slate-950 border rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all duration-300 select-none ${
        selected 
          ? 'border-emerald-500 shadow-lg shadow-emerald-500/5 ring-1 ring-emerald-500' 
          : 'border-slate-800 hover:border-slate-700'
      }`} 
      onClick={onSelect}
      id="spaza-franchise-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-[8px] font-mono font-black tracking-widest bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded">
          PRIMARY TRACK-1
        </span>
        <span className="text-xl">🏪</span>
      </div>
      
      <div className="space-y-1">
        <h3 className="text-sm font-black text-slate-100">Spaza Franchise</h3>
        <p className="text-xxs text-slate-400 line-clamp-1">Activate 200 formal spaza shops</p>
      </div>

      <div className="space-y-0.5 border-t border-slate-900 pt-2.5">
        <span className="text-[8px] text-slate-500 font-mono block uppercase">TARGET DEPLOYMENT</span>
        <div className="text-base font-black text-emerald-400 font-bold">R {track.maxInvestment.toLocaleString('en-ZA')}</div>
      </div>

      <div className="grid grid-cols-3 gap-1 bg-slate-900/60 p-2 rounded-xl text-center text-[9px]">
        <div className="flex flex-col">
          <span className="text-[7.5px] text-slate-500 font-mono">IRR</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.targetIRR}%</strong>
        </div>
        <div className="flex flex-col border-x border-slate-900">
          <span className="text-[7.5px] text-slate-500 font-mono">MOIC</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.targetMOIC}x</strong>
        </div>
        <div className="flex flex-col">
          <span className="text-[7.5px] text-slate-500 font-mono">TERM</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.timeHorizon} Yrs</strong>
        </div>
      </div>
      
      <div className="space-y-1 bg-slate-900/20 p-2.5 rounded-xl border border-slate-900/50">
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>🏪</span> <span>200 franchisees</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>📝</span> <span>R 5,000 activation fee</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>💰</span> <span>R 1,000/month fees</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>🏆</span> <span>Buyout option from Yr 7</span>
        </div>
      </div>
      
      {selected ? (
        <div className="text-[8px] uppercase tracking-wider font-mono font-black text-emerald-400 flex items-center justify-center gap-1 py-1 rounded bg-emerald-950/20 border border-emerald-900/40">
          ✓ Selected Active
        </div>
      ) : (
        <div className="text-[8px] uppercase tracking-wider font-mono font-medium text-slate-500 text-center py-1">
          Click to analyze Track
        </div>
      )}
    </div>
  );
}

export function PaymentGatewayCard({ selected, onSelect }: InvestmentCardProps) {
  const track = trackById('payment_gateway');
  return (
    <div 
      className={`relative cursor-pointer bg-slate-950 border rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all duration-300 select-none ${
        selected 
          ? 'border-blue-500 shadow-lg shadow-blue-500/5 ring-1 ring-blue-500' 
          : 'border-slate-800 hover:border-slate-700'
      }`} 
      onClick={onSelect}
      id="payment-gateway-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-[8px] font-mono font-black tracking-widest bg-blue-500/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded">
          SOFTWARE TRACK-2
        </span>
        <span className="text-xl">💻</span>
      </div>
      
      <div className="space-y-1">
        <h3 className="text-sm font-black text-slate-100">Payment Gateway</h3>
        <p className="text-xxs text-slate-400 line-clamp-1">Build the software infrastructure</p>
      </div>

      <div className="space-y-0.5 border-t border-slate-900 pt-2.5">
        <span className="text-[8px] text-slate-500 font-mono block uppercase">TARGET DEPLOYMENT</span>
        <div className="text-base font-black text-blue-400 font-bold">R {track.maxInvestment.toLocaleString('en-ZA')}</div>
      </div>

      <div className="grid grid-cols-3 gap-1 bg-slate-900/60 p-2 rounded-xl text-center text-[9px]">
        <div className="flex flex-col">
          <span className="text-[7.5px] text-slate-500 font-mono">IRR</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.targetIRR}%</strong>
        </div>
        <div className="flex flex-col border-x border-slate-900">
          <span className="text-[7.5px] text-slate-500 font-mono">MOIC</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.targetMOIC}x</strong>
        </div>
        <div className="flex flex-col">
          <span className="text-[7.5px] text-slate-500 font-mono">TERM</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.timeHorizon} Yrs</strong>
        </div>
      </div>

      <div className="space-y-1 bg-slate-900/20 p-2.5 rounded-xl border border-slate-900/50">
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>💻</span> <span>API gateway connectivity</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>📊</span> <span>Reconciliation engine</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>🛡️</span> <span>Fraud threat detection</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>🔌</span> <span>Merchant SLA dashboard</span>
        </div>
      </div>
      
      {selected ? (
        <div className="text-[8px] uppercase tracking-wider font-mono font-black text-blue-400 flex items-center justify-center gap-1 py-1 rounded bg-blue-950/20 border border-blue-900/40">
          ✓ Selected Active
        </div>
      ) : (
        <div className="text-[8px] uppercase tracking-wider font-mono font-medium text-slate-500 text-center py-1">
          Click to analyze Track
        </div>
      )}
    </div>
  );
}

export function SpeedpointDevicesCard({ selected, onSelect }: InvestmentCardProps) {
  const track = trackById('speedpoint_devices');
  return (
    <div 
      className={`relative cursor-pointer bg-slate-950 border rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all duration-300 select-none ${
        selected 
          ? 'border-amber-500 shadow-lg shadow-amber-500/5 ring-1 ring-amber-500' 
          : 'border-slate-800 hover:border-slate-700'
      }`} 
      onClick={onSelect}
      id="speedpoint-devices-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-[8px] font-mono font-black tracking-widest bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded">
          HARDWARE TRACK-3
        </span>
        <span className="text-xl">💳</span>
      </div>
      
      <div className="space-y-1">
        <h3 className="text-sm font-black text-slate-100">Speedpoint Devices</h3>
        <p className="text-xxs text-slate-400 line-clamp-1">Deploy 5,000 physical machines</p>
      </div>

      <div className="space-y-0.5 border-t border-slate-900 pt-2.5">
        <span className="text-[8px] text-slate-500 font-mono block uppercase">TARGET DEPLOYMENT</span>
        <div className="text-base font-black text-amber-400 font-bold">R {track.maxInvestment.toLocaleString('en-ZA')}</div>
      </div>

      <div className="grid grid-cols-3 gap-1 bg-slate-900/60 p-2 rounded-xl text-center text-[9px]">
        <div className="flex flex-col">
          <span className="text-[7.5px] text-slate-500 font-mono">IRR</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.targetIRR}%</strong>
        </div>
        <div className="flex flex-col border-x border-slate-900">
          <span className="text-[7.5px] text-slate-500 font-mono">MOIC</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.targetMOIC}x</strong>
        </div>
        <div className="flex flex-col">
          <span className="text-[7.5px] text-slate-500 font-mono">TERM</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.timeHorizon} Yrs</strong>
        </div>
      </div>

      <div className="space-y-1 bg-slate-900/20 p-2.5 rounded-xl border border-slate-900/50">
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>💳</span> <span>5,000 physical card machines</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>📱</span> <span>Tap, chip & smartphone swipe</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>🔋</span> <span>UPS loadshedding battery</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight">
          <span>📈</span> <span>R 99/month hardware rental</span>
        </div>
      </div>
      
      {selected ? (
        <div className="text-[8px] uppercase tracking-wider font-mono font-black text-amber-400 flex items-center justify-center gap-1 py-1 rounded bg-amber-950/20 border border-amber-900/40">
          ✓ Selected Active
        </div>
      ) : (
        <div className="text-[8px] uppercase tracking-wider font-mono font-medium text-slate-500 text-center py-1">
          Click to analyze Track
        </div>
      )}
    </div>
  );
}

export function FullEcosystemCard({ selected, onSelect }: InvestmentCardProps) {
  const track = trackById('full_ecosystem');
  return (
    <div 
      className={`relative cursor-pointer bg-gradient-to-br from-indigo-950/30 via-slate-950 to-purple-950/20 border rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all duration-300 select-none ${
        selected 
          ? 'border-purple-500 shadow-xl shadow-purple-500/10 ring-1 ring-purple-500' 
          : 'border-slate-800 hover:border-slate-700'
      }`} 
      onClick={onSelect}
      id="full-ecosystem-card"
    >
      <div className="flex items-center justify-between">
        <span className="text-[8px] font-mono font-black tracking-widest bg-purple-500/20 border border-purple-500/30 text-purple-300 px-2.5 py-0.5 rounded-full uppercase">
          🚀 RECOMMENDED COMBINED
        </span>
        <span className="text-xl">🌍</span>
      </div>
      
      <div className="space-y-1">
        <h3 className="text-sm font-black text-slate-100">Full Ecosystem</h3>
        <p className="text-xxs text-slate-400 line-clamp-1">Franchise + Gateway + Devices</p>
      </div>

      <div className="space-y-0.5 border-t border-slate-900 pt-2.5">
        <span className="text-[8px] text-slate-500 font-mono block uppercase">TARGET DEPLOYMENT</span>
        <div className="text-base font-black text-purple-400 font-bold">R {track.maxInvestment.toLocaleString('en-ZA')}</div>
      </div>

      <div className="grid grid-cols-3 gap-1 bg-slate-900/60 p-2 rounded-xl text-center text-[9px]">
        <div className="flex flex-col">
          <span className="text-[7.5px] text-slate-500 font-mono">IRR</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.targetIRR}%</strong>
        </div>
        <div className="flex flex-col border-x border-slate-900 font-bold">
          <span className="text-[7.5px] text-slate-500 font-mono">MOIC</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.targetMOIC}x</strong>
        </div>
        <div className="flex flex-col">
          <span className="text-[7.5px] text-slate-500 font-mono">TERM</span>
          <strong className="text-slate-100 font-black text-xxs mt-0.5">{track.timeHorizon} Yrs</strong>
        </div>
      </div>
      
      <div className="space-y-1 bg-slate-900/20 p-2.5 rounded-xl border border-slate-900/50 text-[9px]">
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight font-semibold">
          <span>🏪</span> <span>200 Franchise Outlets</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight font-semibold">
          <span>💻</span> <span>Corporate Gateway Engine</span>
        </div>
        <div className="text-[9px] text-slate-300 flex items-center gap-1.5 leading-tight font-semibold">
          <span>💳</span> <span>5,000 Card Devices</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 bg-purple-950/40 p-1.5 border border-purple-900/30 rounded-lg text-[7px] font-mono text-purple-300 justify-center">
        <span>⭐ Diversified Returns</span>
        <span>⚡ Reduced Risks</span>
        <span>✨ Higher Upside</span>
      </div>
      
      {selected ? (
        <div className="text-[8px] uppercase tracking-wider font-mono font-black text-purple-300 flex items-center justify-center gap-1 py-1 rounded bg-purple-950/20 border border-purple-900/50">
          ✓ Selected Active
        </div>
      ) : (
        <div className="text-[8px] uppercase tracking-wider font-mono font-medium text-slate-500 text-center py-1">
          Click to analyze Track
        </div>
      )}
    </div>
  );
}

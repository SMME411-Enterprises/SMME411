// src/components/investment/FourTrackComparison.tsx
import React from 'react';
import { HelpCircle, ShieldCheck, Check, X } from 'lucide-react';
import { investmentTracks } from '../../lib/investment/tracks';

// Title-cases a hyphenated risk profile ("medium-low" -> "Medium-Low")
// without relying on the CSS `capitalize` class, which only capitalizes the
// first letter of each whitespace-separated word and would render
// "medium-low" as "Medium-low".
function formatRiskProfile(riskProfile: string): string {
  return riskProfile.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('-');
}

export function FourTrackComparisonTable() {
  // Investment Parameters below come from investmentTracks (the same source
  // InvestmentCalculator and InvestmentCards read from) instead of a third
  // independent hardcoded copy, which is what let these figures drift.
  const spaza = investmentTracks.find((t) => t.id === 'spaza_franchise')!;
  const gateway = investmentTracks.find((t) => t.id === 'payment_gateway')!;
  const speedpoint = investmentTracks.find((t) => t.id === 'speedpoint_devices')!;
  const ecosystem = investmentTracks.find((t) => t.id === 'full_ecosystem')!;
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl" id="four-track-comparison-widget">
      <div className="p-4 bg-slate-950/80 border-b border-slate-900 flex justify-between items-center">
        <span className="text-[10px] font-mono font-bold text-sky-400 uppercase tracking-widest block">
          FINANCIAL FRAMEWORK MATRIX
        </span>
        <span className="text-[9px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded font-mono">
          4 Options (Separated software vs hardware)
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xxs border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-900 bg-slate-950/40">
              <th className="p-3.5 font-bold text-slate-400">Parameter Spec</th>
              <th className="p-3.5 font-bold text-emerald-400 bg-emerald-950/15">Track 1: Spaza Franchise</th>
              <th className="p-3.5 font-bold text-blue-400">Track 2: Payment Gateway</th>
              <th className="p-3.5 font-bold text-amber-500">Track 3: Speedpoint Devices</th>
              <th className="p-3.5 font-bold text-purple-400 bg-purple-950/10">Track 4: Full Ecosystem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900 font-sans">
            
            {/* Parameters header */}
            <tr className="bg-slate-900/40 font-mono text-[9px] font-bold">
              <td colSpan={5} className="p-2.5 pl-3.5 text-slate-400 uppercase tracking-widest">
                Investment Parameters
              </td>
            </tr>
            
            <tr>
              <td className="p-3.5 font-medium text-slate-200">Minimum Capital</td>
              <td className="p-3.5 text-slate-300 font-mono bg-emerald-950/5">R {spaza.minInvestment.toLocaleString('en-ZA')}</td>
              <td className="p-3.5 text-slate-300 font-mono">R {gateway.minInvestment.toLocaleString('en-ZA')}</td>
              <td className="p-3.5 text-slate-400 font-mono">R {speedpoint.minInvestment.toLocaleString('en-ZA')}</td>
              <td className="p-3.5 text-purple-300 font-mono bg-purple-950/5">R {ecosystem.minInvestment.toLocaleString('en-ZA')}</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Maximum Capacity</td>
              <td className="p-3.5 text-slate-300 font-mono bg-emerald-950/5">R {spaza.maxInvestment.toLocaleString('en-ZA')}</td>
              <td className="p-3.5 text-slate-300 font-mono">R {gateway.maxInvestment.toLocaleString('en-ZA')}</td>
              <td className="p-3.5 text-slate-400 font-mono">R {speedpoint.maxInvestment.toLocaleString('en-ZA')}</td>
              <td className="p-3.5 text-purple-200 font-mono bg-purple-950/5">R {ecosystem.maxInvestment.toLocaleString('en-ZA')}</td>
            </tr>

            <tr>
              <td className="p-3.5 font-semibold text-slate-200">Target IRR</td>
              <td className="p-3.5 text-emerald-400 font-extrabold bg-emerald-950/10">{spaza.targetIRR}%</td>
              <td className="p-3.5 text-blue-400 font-bold">{gateway.targetIRR}%</td>
              <td className="p-3.5 text-amber-500 font-bold">{speedpoint.targetIRR}%</td>
              <td className="p-3.5 text-purple-300 font-black bg-purple-950/5">{ecosystem.targetIRR}%</td>
            </tr>

            <tr>
              <td className="p-3.5 font-semibold text-slate-200">Target MOIC</td>
              <td className="p-3.5 text-emerald-400 font-extrabold bg-emerald-950/10">{spaza.targetMOIC}x</td>
              <td className="p-3.5 text-blue-400 font-bold">{gateway.targetMOIC}x</td>
              <td className="p-3.5 text-amber-500 font-bold">{speedpoint.targetMOIC}x</td>
              <td className="p-3.5 text-purple-300 font-black bg-purple-950/5">{ecosystem.targetMOIC}x</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Time Horizon</td>
              <td className="p-3.5 text-slate-300 bg-emerald-950/5">{spaza.timeHorizon} Years</td>
              <td className="p-3.5 text-slate-300">{gateway.timeHorizon} Years</td>
              <td className="p-3.5 text-slate-400">{speedpoint.timeHorizon} Years</td>
              <td className="p-3.5 text-purple-300 bg-purple-950/5">{ecosystem.timeHorizon} Years</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Risk Profile</td>
              <td className="p-3.5 text-slate-300 bg-emerald-950/5">{formatRiskProfile(spaza.riskProfile)}</td>
              <td className="p-3.5 text-blue-400 font-medium">{formatRiskProfile(gateway.riskProfile)}</td>
              <td className="p-3.5 text-amber-500 font-medium">{formatRiskProfile(speedpoint.riskProfile)}</td>
              <td className="p-3.5 text-purple-400 font-bold bg-purple-950/5">{formatRiskProfile(ecosystem.riskProfile)}</td>
            </tr>

            {/* Inclusions header */}
            <tr className="bg-slate-900/40 font-mono text-[9px] font-bold">
              <td colSpan={5} className="p-2.5 pl-3.5 text-slate-400 uppercase tracking-widest">
                Deliverables & Inclusions
              </td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Franchise Outlets</td>
              <td className="p-3.5 bg-emerald-950/5 text-emerald-400 font-bold">✓ 200 formal spazas</td>
              <td className="p-3.5 text-slate-600">
                <X className="w-3 h-3 text-slate-600 inline" /> Software only
              </td>
              <td className="p-3.5 text-slate-600">
                <X className="w-3 h-3 text-slate-600 inline" /> Hardware only
              </td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300 font-bold">✓ 200 formal spazas</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Payment Gateway Software</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-600">
                <X className="w-3 h-3 text-slate-600 inline" /> Franchise only
              </td>
              <td className="p-3.5 text-blue-400 font-bold">✓ Complete Gateway</td>
              <td className="p-3.5 text-slate-600">
                <X className="w-3 h-3 text-slate-600 inline" /> Hardware only
              </td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300 font-bold">✓ Complete Gateway</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Speedpoint Card Hardware</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-600">
                <X className="w-3 h-3 text-slate-600 inline" /> Franchise only
              </td>
              <td className="p-3.5 text-slate-600">
                <X className="w-3 h-3 text-slate-600 inline" /> Software only
              </td>
              <td className="p-3.5 text-amber-500 font-bold">✓ 5,000 machines</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300 font-bold">✓ 5,000 machines</td>
            </tr>

            {/* Revenue Streams header */}
            <tr className="bg-slate-900/40 font-mono text-[9px] font-bold">
              <td colSpan={5} className="p-2.5 pl-3.5 text-slate-400 uppercase tracking-widest">
                Underlying Revenue Streams
              </td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Management & Audit Fees</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-300">R 1k/month/shop</td>
              <td className="p-3.5 text-slate-600">—</td>
              <td className="p-3.5 text-slate-600">—</td>
              <td className="p-3.5 bg-purple-950/5 text-slate-300">R 1k/month/shop</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Device Rentals</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-600">—</td>
              <td className="p-3.5 text-slate-600">—</td>
              <td className="p-3.5 text-slate-300">R 99/month/device</td>
              <td className="p-3.5 bg-purple-950/5 text-slate-300">R 99/month/device</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Processing Margin</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-600">—</td>
              <td className="p-3.5 text-blue-400 font-bold">1% of volume</td>
              <td className="p-3.5 text-slate-600">—</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300 font-bold">1.5% of volume</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Gateway Integrations</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-600">—</td>
              <td className="p-3.5 text-slate-300">R 5k/merchant API</td>
              <td className="p-3.5 text-slate-600">—</td>
              <td className="p-3.5 bg-purple-950/5 text-slate-300">R 5k/merchant API</td>
            </tr>

            {/* Investor Benefits header */}
            <tr className="bg-slate-900/40 font-mono text-[9px] font-bold">
              <td colSpan={5} className="p-2.5 pl-3.5 text-slate-400 uppercase tracking-widest">
                Redeemable Investor Benefits
              </td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Target equity pool</td>
              <td className="p-3.5 bg-emerald-950/5 text-emerald-400 font-bold">{spaza.investorBenefits.equityPool}%</td>
              <td className="p-3.5 text-blue-400 font-bold">{gateway.investorBenefits.equityPool}%</td>
              <td className="p-3.5 text-amber-500 font-bold">{speedpoint.investorBenefits.equityPool}%</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-400 font-extrabold">{ecosystem.investorBenefits.equityPool}% pool</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Direct Volume Revenue Share</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-400">{spaza.investorBenefits.directVolumeRevenueShare}</td>
              <td className="p-3.5 text-slate-400">{gateway.investorBenefits.directVolumeRevenueShare}</td>
              <td className="p-3.5 text-slate-400">{speedpoint.investorBenefits.directVolumeRevenueShare}</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300">{ecosystem.investorBenefits.directVolumeRevenueShare}</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Advisory Board Seat</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-400">Qualify ≥ R {(spaza.investorBenefits.advisoryBoardThreshold / 1000000).toFixed(1)}M</td>
              <td className="p-3.5 text-slate-400">Qualify ≥ R {(gateway.investorBenefits.advisoryBoardThreshold / 1000000).toFixed(1)}M</td>
              <td className="p-3.5 text-slate-400">Qualify ≥ R {(speedpoint.investorBenefits.advisoryBoardThreshold / 1000000).toFixed(1)}M</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300">Qualify ≥ R {(ecosystem.investorBenefits.advisoryBoardThreshold / 1000000).toFixed(1)}M</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Preferred Hurdle Rate</td>
              <td className="p-3.5 bg-emerald-950/5 text-emerald-400 font-bold">{spaza.investorBenefits.hurdleRate.toFixed(1)}% hurdle</td>
              <td className="p-3.5 text-blue-400">{gateway.investorBenefits.hurdleRate.toFixed(1)}% hurdle</td>
              <td className="p-3.5 text-amber-500">{speedpoint.investorBenefits.hurdleRate.toFixed(1)}% hurdle</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-400 font-bold animate-pulse">{ecosystem.investorBenefits.hurdleRate.toFixed(1)}% hurdle</td>
            </tr>

            {/* Exit Terms header */}
            <tr className="bg-slate-900/40 font-mono text-[9px] font-bold">
              <td colSpan={5} className="p-2.5 pl-3.5 text-slate-400 uppercase tracking-widest">
                Duration &amp; Exit Terms (Sample Model)
              </td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Minimum Lock-up</td>
              <td className="p-3.5 bg-emerald-950/5 text-emerald-400 font-bold">{spaza.exitTerms.lockupYears} Yrs</td>
              <td className="p-3.5 text-blue-400 font-bold">{gateway.exitTerms.lockupYears} Yrs</td>
              <td className="p-3.5 text-amber-500 font-bold">{speedpoint.exitTerms.lockupYears} Yrs</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300 font-bold">{ecosystem.exitTerms.lockupYears} Yrs</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Full-term Exit</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-300">Year {spaza.timeHorizon}</td>
              <td className="p-3.5 text-slate-300">Year {gateway.timeHorizon}</td>
              <td className="p-3.5 text-slate-400">Year {speedpoint.timeHorizon}</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300">Year {ecosystem.timeHorizon}</td>
            </tr>

            <tr>
              <td className="p-3.5 font-medium text-slate-200">Primary Exit Mechanism</td>
              <td className="p-3.5 bg-emerald-950/5 text-slate-300 text-[9px]">{spaza.exitTerms.mechanism}</td>
              <td className="p-3.5 text-slate-300 text-[9px]">{gateway.exitTerms.mechanism}</td>
              <td className="p-3.5 text-slate-400 text-[9px]">{speedpoint.exitTerms.mechanism}</td>
              <td className="p-3.5 bg-purple-950/5 text-purple-300 text-[9px]">{ecosystem.exitTerms.mechanism}</td>
            </tr>

          </tbody>
        </table>
      </div>
    </div>
  );
}
export default FourTrackComparisonTable;

// src/components/funding/funder-hub/PortfolioTab.tsx
//
// Extracted from FunderHub.tsx -- see OnboardingWizard.tsx for context
// on this split. simulateDefaultPayment's real Supabase write stays in
// the parent (onSimulateDefault); this component makes no store calls.
import React from 'react';
import { Lock, AlertTriangle, CheckCircle } from 'lucide-react';
import { FunderApplication } from '../../../lib/funders/FunderTypes';
import { PortfolioMap } from './PortfolioMap';

interface PortfolioTabProps {
  portfolioLocked: boolean;
  activeLoans: FunderApplication[];
  atRiskLoans: FunderApplication[];
  businesses: any[];
  isProductionEnv: boolean;
  onSimulateDefault: (applicationId: string) => void;
  onTriggerNotification?: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function PortfolioTab({ portfolioLocked, activeLoans, atRiskLoans, businesses, isProductionEnv, onSimulateDefault, onTriggerNotification }: PortfolioTabProps) {
  if (portfolioLocked) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3 max-w-md mx-auto">
        <div className="w-12 h-12 bg-slate-950 border border-slate-800 rounded-full flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-slate-500" />
        </div>
        <h3 className="text-sm font-bold text-slate-100">Portfolio isn't unlocked yet</h3>
        <p className="text-xs text-slate-400">Approve your first application to see it appear here as an active SMME portfolio account.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">

      <PortfolioMap loans={activeLoans} businesses={businesses} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT PANEL: ACTIVE LOANS LISTING */}
        <div className="lg:col-span-2 space-y-4">
          <div className="border-b border-slate-800 pb-2 flex justify-between items-center">
            <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide">Active Capital Outlays</h4>
            <span className="text-slate-500 text-xxs font-mono">{activeLoans.length} Active Accounts</span>
          </div>

          {activeLoans.length === 0 ? (
            <div className="text-center py-10 bg-slate-950 border border-slate-800 rounded-2xl">
              <p className="text-xxs text-slate-500">No active outlays currently running in SMME portfolio.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xxs font-sans text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 text-[10px] uppercase font-black tracking-wider pb-2">
                    <th className="py-2 px-3">Business</th>
                    <th className="py-2 px-3 font-mono text-center">Remaining Balance</th>
                    <th className="py-2 px-3 font-mono text-center">Interest</th>
                    <th className="py-2 px-3 text-center">Due date</th>
                    <th className="py-2 px-3 text-right">Repayment Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activeLoans.map((loan) => {
                    const isOverdue = loan.nextPaymentDate && new Date(loan.nextPaymentDate).getTime() < Date.now();
                    return (
                      <tr key={loan.id} className="border-b border-slate-800/40 hover:bg-slate-950/20">
                        <td className="py-3 px-3">
                          <div className="font-extrabold text-slate-100 text-xs">{loan.businessName}</div>
                          <div className="text-[10px] text-slate-500 italic font-sans">Account: {loan.id}</div>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-200 text-center text-xs">
                          R {(loan.totalRemaining || loan.amount).toLocaleString()}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-400 text-center">
                          {loan.funderDecision?.approvedRate || loan.interestRate}%
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-300 text-center">
                          {loan.nextPaymentDate || 'N/A'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${
                              isOverdue
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse'
                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                            }`}>
                              {isOverdue ? '⚠️ Overdue default' : '✅ Compliant current'}
                            </span>

                            {!isOverdue && !isProductionEnv && (
                              <button
                                onClick={() => onSimulateDefault(loan.id)}
                                className="text-[9px] font-bold text-slate-500 hover:text-rose-400 transition-colors"
                                title="Development/demo only -- overwrites this loan's real balance and due date"
                              >
                                [Simulate Due Delay (Dev Only)]
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* RIGHT PANEL: OVERDUE / DEFAULT MITIGATION PROCESS */}
        <div className="space-y-4">
          <div className="border-b border-slate-800 pb-2">
            <h4 className="text-xs font-black text-rose-400 uppercase tracking-wide flex items-center gap-1">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              Default Risk Overdue Alerts
            </h4>
          </div>

          {atRiskLoans.length === 0 ? (
            <div className="p-5 bg-emerald-500/5 rounded-2xl border border-emerald-500/10 text-center space-y-1.5">
              <CheckCircle className="w-6 h-6 text-emerald-400 mx-auto" />
              <h5 className="font-bold text-slate-200 text-xxs uppercase">All loans inside parameters</h5>
              <p className="text-[10px] text-slate-500 font-sans">
                0% default risk triggered this week. Ledger velocities matched SLA repayment parameters seamlessly.
              </p>
            </div>
          ) : (
            <div className="space-y-3 font-sans">
              {atRiskLoans.map((node) => (
                <div key={node.id} className="p-4 bg-slate-950 border border-rose-500/20 rounded-2xl space-y-3 hover:border-rose-500/40 transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <strong className="text-slate-100 text-xs block">{node.businessName}</strong>
                      <span className="text-[9px] font-mono text-slate-500 block mt-0.5">SMME credit rating warning</span>
                    </div>
                    <span className="text-xxs font-black text-rose-400 font-mono">
                      Overdue 5+ Days
                    </span>
                  </div>

                  <p className="text-[10px] text-slate-400 leading-normal font-sans">
                    Trust scorecard decreased by -2 penalty points. No field agent has been notified yet -- there is no automated dispatch pipeline for this.
                  </p>

                  <div className="border-t border-slate-900 pt-3 flex justify-between items-center text-xxs font-mono">
                    <span className="text-slate-500">Overdue Repaying:</span>
                    <strong className="text-slate-200">R {((node.totalRemaining || node.amount) / 12).toFixed(2)}</strong>
                  </div>

                  <button
                    type="button"
                    disabled={isProductionEnv}
                    title={isProductionEnv ? 'Not live yet -- there is no real field-agent dispatch pipeline behind this button' : undefined}
                    onClick={() => {
                      if (isProductionEnv) return;
                      if (onTriggerNotification) {
                        onTriggerNotification(`[Simulated] No real dispatch pipeline exists yet -- ${node.businessName} was not actually contacted.`, 'info');
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-rose-400 font-mono py-1.5 rounded-xl text-xxs text-center transition-all cursor-pointer"
                  >
                    Dispatch Captain Mediation SLA {isProductionEnv ? '(Not Live Yet)' : '(Simulated)'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

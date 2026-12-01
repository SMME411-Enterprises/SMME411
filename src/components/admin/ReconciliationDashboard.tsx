// src/components/admin/ReconciliationDashboard.tsx
import React, { useState } from 'react';
import { 
  DollarSign, 
  CheckCircle, 
  AlertTriangle, 
  RefreshCw, 
  Layers, 
  FileText, 
  Send,
  Building,
  CreditCard,
  Zap,
  TrendingUp,
  ShieldCheck
} from 'lucide-react';
import { 
  ReconciliationEngine, 
  DailyReconciliationBatch, 
  FunderEscrowMilestone 
} from '../../lib/finance/ReconciliationEngine';

interface ReconciliationDashboardProps {
  triggerNotification?: (title: string, message: string, type?: 'success' | 'info' | 'alert') => void;
}

export const ReconciliationDashboard: React.FC<ReconciliationDashboardProps> = ({ triggerNotification }) => {
  const [batches, setBatches] = useState<DailyReconciliationBatch[]>(ReconciliationEngine.getBatches());
  const [escrows, setEscrows] = useState<FunderEscrowMilestone[]>(ReconciliationEngine.getEscrows());
  const [activeSubTab, setActiveSubTab] = useState<'eod_reconcile' | 'funder_escrow'>('eod_reconcile');
  const [isRunningAudit, setIsRunningAudit] = useState(false);

  const handleRunInstantAudit = () => {
    setIsRunningAudit(true);
    if (triggerNotification) {
      triggerNotification("Simulating Audit ⚡", "This demo engine has no real POS/Lesaka/card feed connection -- generating a sample batch.", "info");
    }

    setTimeout(() => {
      const newBatch = ReconciliationEngine.runInstantEODAudit();
      setBatches(ReconciliationEngine.getBatches());
      setIsRunningAudit(false);
      if (triggerNotification) {
        triggerNotification("Simulated EOD Batch Added", `Sample batch ${newBatch.id} added -- no real reconciliation ran.`, "info");
      }
    }, 900);
  };

  const handleDisburseTranche = (escrowId: string, trancheNumber: number) => {
    const result = ReconciliationEngine.disburseTranche(escrowId, trancheNumber);
    if (result.success) {
      setEscrows(ReconciliationEngine.getEscrows());
      if (triggerNotification) {
        triggerNotification("Disbursement Simulated 💸", result.message, "info");
      }
    } else {
      if (triggerNotification) {
        triggerNotification("Disbursement Locked 🔒", result.message, "alert");
      }
    }
  };

  const totalPosAllTime = batches.reduce((acc, b) => acc + b.totalPosVolume, 0);
  const totalVasAllTime = batches.reduce((acc, b) => acc + b.totalKazangVasPurchases, 0);
  const totalDiscrepancies = batches.reduce((acc, b) => acc + b.discrepancyAmount, 0);
  const totalPendingEscrow = escrows.reduce((acc, e) => acc + e.pendingAmount, 0);

  return (
    <div className="space-y-6" id="reconciliation-dashboard">
      {/* Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-md shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-black text-slate-100 tracking-tight">Dual-Entry & Escrow Reconciliation</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Demo / Simulated
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Sample data only -- this panel has no real connection to Point-of-Sale receipts, PayFast/Ozow acquirers, Lesaka VAS, bank feeds, or SEFA/IDC funder escrows. No real reconciliation runs and no real money moves here.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRunInstantAudit}
            disabled={isRunningAudit}
            className="flex items-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-900/30 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunningAudit ? 'animate-spin' : ''}`} />
            Run Instant EOD Audit
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] text-slate-400 font-mono uppercase block">Total Sample POS Volume</span>
          <span className="text-2xl font-black text-slate-100 mt-1 block">R{totalPosAllTime.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}</span>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2 font-mono">
            <CheckCircle className="w-3 h-3" /> Demo data, not real POS hashes
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] text-slate-400 font-mono uppercase block">Sample Lesaka VAS Volume</span>
          <span className="text-2xl font-black text-teal-300 mt-1 block">R{totalVasAllTime.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}</span>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2 font-mono">
            <Zap className="w-3 h-3" /> Demo data, not real Lesaka batches
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] text-slate-400 font-mono uppercase block">Pending Escrow (Sample)</span>
          <span className="text-2xl font-black text-indigo-300 mt-1 block">R{totalPendingEscrow.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}</span>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2 font-mono">
            <Building className="w-3 h-3" /> Demo milestone tranches, not real facilities
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl">
          <span className="text-[11px] text-slate-400 font-mono uppercase block">Net Discrepancy (Sample)</span>
          <span className={`text-2xl font-black mt-1 block ${totalDiscrepancies === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
            R{totalDiscrepancies.toFixed(2)}
          </span>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2 font-mono">
            <ShieldCheck className="w-3 h-3" /> Not an audited real ledger
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveSubTab('eod_reconcile')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'eod_reconcile'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          End-of-Day Settlement Batches ({batches.length})
        </button>
        <button
          onClick={() => setActiveSubTab('funder_escrow')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'funder_escrow'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          Milestone Capital Escrow Pipelines ({escrows.length})
        </button>
      </div>

      {/* SUB-TAB 1: EOD SETTLEMENT BATCHES */}
      {activeSubTab === 'eod_reconcile' && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" />
              Automated Daily Dual-Entry Settlement Journal
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              Sample data -- not a live settlement feed
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/60 font-mono text-[10px] text-slate-400 uppercase border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Batch Ref</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">POS Volume</th>
                  <th className="py-3 px-4">Card / Cash Split</th>
                  <th className="py-3 px-4">Lesaka VAS</th>
                  <th className="py-3 px-4">Expected vs Actual</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Audit Attestation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {batches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-100">{batch.id}</td>
                    <td className="py-3 px-4 text-slate-400">{batch.batchDate}</td>
                    <td className="py-3 px-4 text-emerald-400 font-bold">
                      R{batch.totalPosVolume.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}
                      <span className="text-[10px] text-slate-500 block font-normal">({batch.totalPosCount} txs)</span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      <div className="flex flex-col text-[10px]">
                        <span>Card: R{batch.totalCardSettled.toLocaleString('en-ZA')}</span>
                        <span className="text-slate-500">Cash: R{batch.totalCashRecorded.toLocaleString('en-ZA')}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-teal-300">
                      R{batch.totalKazangVasPurchases.toLocaleString('en-ZA')}
                      <span className="text-[10px] text-teal-500 block">+R{batch.totalKazangCommission.toFixed(2)} comm</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col text-[11px]">
                        <span className="text-slate-100 font-bold">R{batch.actualBankFeedBalance.toLocaleString('en-ZA', { minimumFractionDigits: 2 })}</span>
                        {batch.discrepancyAmount === 0 ? (
                          <span className="text-[10px] text-emerald-400">0.00 Variance</span>
                        ) : (
                          <span className="text-[10px] text-amber-400 font-bold">Δ R{batch.discrepancyAmount.toFixed(2)} Variance</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {batch.status === 'balanced' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          <CheckCircle className="w-2.5 h-2.5" /> Balanced
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          <AlertTriangle className="w-2.5 h-2.5" /> Action Req
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[10px] text-slate-400">
                      {batch.discrepancyDetails[0]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: MILESTONE CAPITAL ESCROW PIPELINES */}
      {activeSubTab === 'funder_escrow' && (
        <div className="space-y-4">
          {escrows.map((escrow) => (
            <div key={escrow.id} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-4 border-b border-slate-800 gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {escrow.id}
                    </span>
                    <h3 className="font-extrabold text-slate-100 text-base">{escrow.applicantBusinessName}</h3>
                  </div>
                  <span className="text-xs text-slate-400 font-mono mt-1 block">
                    Funder Facility: <strong className="text-slate-100">{escrow.funderName}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-4 bg-slate-950/60 px-4 py-2 rounded-xl border border-slate-800 font-mono text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase">Total Facility</span>
                    <span className="font-bold text-slate-100">R{escrow.totalFacilityAmount.toLocaleString()}</span>
                  </div>
                  <div className="border-l border-slate-800 pl-3">
                    <span className="text-[10px] text-emerald-500 block uppercase">Released</span>
                    <span className="font-bold text-emerald-400">R{escrow.releasedAmount.toLocaleString()}</span>
                  </div>
                  <div className="border-l border-slate-800 pl-3">
                    <span className="text-[10px] text-amber-500 block uppercase">Pending Escrow</span>
                    <span className="font-bold text-amber-400">R{escrow.pendingAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Tranches Grid */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                {escrow.tranches.map((tranche) => (
                  <div
                    key={tranche.trancheNumber}
                    className={`p-4 rounded-xl border flex flex-col justify-between transition-all ${
                      tranche.status === 'disbursed'
                        ? 'bg-emerald-950/10 border-emerald-500/30'
                        : tranche.status === 'unlocked'
                        ? 'bg-indigo-950/20 border-indigo-500/40 ring-1 ring-indigo-500/20'
                        : 'bg-slate-950/40 border-slate-800 opacity-70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-mono font-bold text-slate-300">
                          Tranche #{tranche.trancheNumber}
                        </span>
                        <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                          tranche.status === 'disbursed'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : tranche.status === 'unlocked'
                            ? 'bg-indigo-500/20 text-indigo-300 animate-pulse'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {tranche.status}
                        </span>
                      </div>

                      <span className="text-xl font-black text-slate-100 block mb-1">
                        R{tranche.amount.toLocaleString()}
                      </span>

                      <p className="text-xs text-slate-400 line-clamp-2 mb-2">
                        {tranche.milestoneRequirement}
                      </p>

                      <div className="text-[10px] font-mono text-slate-500 mb-3">
                        Target Trust Score: <strong className="text-indigo-400">{tranche.targetScoreRequired}+</strong>
                      </div>
                    </div>

                    <div>
                      {tranche.status === 'unlocked' && (
                        <button
                          onClick={() => handleDisburseTranche(escrow.id, tranche.trancheNumber)}
                          className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-indigo-900/30"
                        >
                          <Send className="w-3 h-3" /> Release Capital Now
                        </button>
                      )}
                      {tranche.status === 'disbursed' && (
                        <div className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Disbursement Simulated
                        </div>
                      )}
                      {tranche.status === 'in_review' && (
                        <div className="text-[10px] text-amber-400 font-mono">
                          ⏳ Underwriting verification in progress
                        </div>
                      )}
                      {tranche.status === 'locked' && (
                        <div className="text-[10px] text-slate-500 font-mono">
                          🔒 Milestone prerequisites pending
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

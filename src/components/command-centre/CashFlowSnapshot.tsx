import React from 'react';
import { DollarSign, ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react';

export interface CashFlowData {
  cashIn: number;
  cashOut: number;
  net: number;
  pendingInvoices: number;
}

export interface CashFlowSnapshotProps {
  data: CashFlowData;
}

export function CashFlowSnapshot({ data }: CashFlowSnapshotProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Wallet className="w-4 h-4 text-emerald-500" />
          Cash Flow Snapshot
        </h4>
        <span className="text-[10px] font-mono text-slate-400">Live reconciliation</span>
      </div>

      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
          <div className="flex items-center gap-2">
            <ArrowDownRight className="w-4 h-4 text-emerald-500" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">Daily Cash In</span>
          </div>
          <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
            +R{data.cashIn.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">Daily Disbursements</span>
          </div>
          <span className="font-bold font-mono text-rose-600 dark:text-rose-400">
            -R{data.cashOut.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Net Daily Margin</span>
          <span className={`font-bold font-mono ${data.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
            R{data.net.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Pending Invoices</span>
          <span className="font-bold font-mono text-amber-600 dark:text-amber-400">
            R{data.pendingInvoices.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}

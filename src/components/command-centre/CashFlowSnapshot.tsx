import React from 'react';
import { DollarSign, ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react';
import { Card } from '../ui/Card';

export interface CashFlowData {
  cashIn: number;
  cashOut: number;
  net: number;
  entriesToday: number;
}

export interface CashFlowSnapshotProps {
  data: CashFlowData;
}

export function CashFlowSnapshot({ data }: CashFlowSnapshotProps) {
  return (
    <Card radius="xl" padding="none" className="shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Wallet className="w-4 h-4 text-emerald-500" />
          Cash Flow Snapshot
        </h4>
        <span className="text-[10px] font-mono text-slate-400">Live reconciliation</span>
      </div>

      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-950/20 light:bg-emerald-50/50 border border-emerald-900/40 light:border-emerald-200/60">
          <div className="flex items-center gap-2">
            <ArrowDownRight className="w-4 h-4 text-emerald-500" />
            <span className="font-semibold text-slate-300">Daily Cash In</span>
          </div>
          <span className="font-bold font-mono text-emerald-400 light:text-emerald-600">
            +R{data.cashIn.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-rose-950/20 light:bg-rose-50/50 border border-rose-900/40 light:border-rose-200/60">
          <div className="flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
            <span className="font-semibold text-slate-300">Daily Disbursements</span>
          </div>
          <span className="font-bold font-mono text-rose-400 light:text-rose-600">
            -R{data.cashOut.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60">
          <span className="font-semibold text-slate-300">Net Daily Margin</span>
          <span className={`font-bold font-mono ${data.net >= 0 ? 'text-emerald-400 light:text-emerald-600' : 'text-rose-400 light:text-rose-600'}`}>
            R{data.net.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-amber-950/20 light:bg-amber-50/50 border border-amber-900/40 light:border-amber-200/60">
          <span className="font-semibold text-slate-300">Entries Logged Today</span>
          <span className="font-bold font-mono text-amber-400 light:text-amber-600">
            {data.entriesToday.toLocaleString()}
          </span>
        </div>
      </div>
    </Card>
  );
}

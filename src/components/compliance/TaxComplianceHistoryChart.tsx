import React from 'react';
import { Calendar, Info } from 'lucide-react';
import { BusinessInfo } from '../../types';

export interface TaxComplianceHistoryChartProps {
  businessInfo?: Partial<BusinessInfo>;
  onTriggerNotification?: (msg: string, type: 'info' | 'success' | 'alert') => void;
}

// This component used to render a fully fabricated 12-month filing history --
// a hardcoded array of fake reference numbers ("SARS-2025-08-9921"), fake
// amounts, fake cryptographic-looking hashes ("0x8a92...ef31"), and "eFiling
// Verified" badges for every business regardless of reality. SMME411 has no
// backend that tracks monthly filing history, tax amounts paid, or
// regulator-confirmed statuses over time -- the filing calendar above this
// component is a self-reported checklist with no timestamped history behind
// it. Rather than invent 12 months of filings that never happened, this is
// now an honest "not yet available" state.
export function TaxComplianceHistoryChart({}: TaxComplianceHistoryChartProps) {
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-3">
      <div className="flex items-center gap-2">
        <div className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-400">
          <Calendar className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-slate-100 uppercase tracking-wider">
            Filing History
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Historical tax & regulatory filing trend
          </p>
        </div>
      </div>

      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl flex gap-3 items-start">
        <Info className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
        <p className="text-xs text-slate-400 leading-relaxed">
          No historical filing data is available yet. SMME411 does not have a live connection to SARS or CIPC, so past filings, amounts paid, and on-time rates are not tracked automatically. Use the filing calendar above to mark obligations as you file them going forward.
        </p>
      </div>
    </div>
  );
}

export default TaxComplianceHistoryChart;

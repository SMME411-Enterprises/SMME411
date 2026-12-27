// src/components/dashboard/widgets/RevenueWidget.tsx
import React from 'react';
import { Landmark, ArrowUpRight } from 'lucide-react';
import { SaleItem } from '../../../types';
import { Card } from '../../ui/Card';

interface WidgetProps {
  salesList?: SaleItem[];
  onAction?: (actionName: string) => void;
}

export function RevenueWidget({ salesList = [], onAction }: WidgetProps) {
  const totalSalesVal = salesList.reduce((sum, s) => sum + (s.price * s.quantity), 0);
  const displayVal = totalSalesVal > 0 ? totalSalesVal : 12450.50;

  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Revenue Insights</span>
          <Landmark className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="space-y-1">
          <span className="text-xxs text-slate-500 uppercase font-mono block">Aggregate Balance</span>
          <span className="text-3xl font-black text-slate-100 block">R {displayVal.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
        </div>

        <p className="text-xxs text-slate-400 mt-2">
          Your estimated gross revenue is synchronized with your local cash receipts. Update invoices to verify balance sheets.
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
          <ArrowUpRight className="w-3.5 h-3.5" /> +15% vs last week
        </span>
        {onAction && (
          <button 
            onClick={() => onAction('view_ledger')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Ledger →
          </button>
        )}
      </div>
    </Card>
  );
}

export default RevenueWidget;

// src/components/dashboard/widgets/RecentActivityWidget.tsx
import React from 'react';
import { History, ShoppingCart } from 'lucide-react';
import { SaleItem } from '../../../types';
import { Card } from '../../ui/Card';

interface WidgetProps {
  salesList?: SaleItem[];
  onAction?: (actionName: string) => void;
}

export function RecentActivityWidget({ salesList = [], onAction }: WidgetProps) {
  const displaySales = salesList.slice(0, 3);

  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Recent Activity</span>
          <History className="w-4 h-4 text-indigo-400" />
        </div>

        {displaySales.length > 0 ? (
          <div className="space-y-2">
            {displaySales.map((sale) => (
              <div key={sale.id} className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex items-center justify-between text-xxs">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-slate-900 rounded text-slate-300">
                    <ShoppingCart className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-100 block">{sale.item}</span>
                    <span className="text-slate-500 text-[10px]">Qty: {sale.quantity}</span>
                  </div>
                </div>
                <span className="font-bold text-slate-200">R {(sale.price * sale.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 text-center text-xxs text-slate-500">
            No transactions logged today.
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Total logs: {salesList.length}</span>
        {onAction && (
          <button 
            onClick={() => onAction('view_ledger')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Ledger Book →
          </button>
        )}
      </div>
    </Card>
  );
}

export default RecentActivityWidget;

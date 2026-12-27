// src/components/dashboard/widgets/SuppliersWidget.tsx
import React from 'react';
import { Truck, Store } from 'lucide-react';
import { Card } from '../../ui/Card';

interface WidgetProps {
  onAction?: (actionName: string) => void;
}

export function SuppliersWidget({ onAction }: WidgetProps) {
  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Partner Network</span>
          <Truck className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="space-y-1">
          <span className="text-xxs text-slate-500 uppercase font-mono block">Connected Suppliers</span>
          <span className="text-3xl font-black text-slate-100 block">8 Partners</span>
        </div>

        <p className="text-xxs text-slate-400 mt-2">
          Your supply chain is optimized through the collective bulk purchasing network. Save up to 18% on essential stocks.
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
          <Store className="w-3.5 h-3.5" /> 3 local orders active
        </span>
        {onAction && (
          <button 
            onClick={() => onAction('view_procure')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Procurement →
          </button>
        )}
      </div>
    </Card>
  );
}

export default SuppliersWidget;

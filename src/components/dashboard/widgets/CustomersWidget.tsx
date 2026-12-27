// src/components/dashboard/widgets/CustomersWidget.tsx
import React from 'react';
import { UserCheck, Heart } from 'lucide-react';
import { Card } from '../../ui/Card';

interface WidgetProps {
  onAction?: (actionName: string) => void;
}

export function CustomersWidget({ onAction }: WidgetProps) {
  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Find Businesses</span>
          <UserCheck className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="space-y-1">
          <span className="text-xxs text-slate-500 uppercase font-mono block">Loyal Repeat Customers</span>
          <span className="text-3xl font-black text-slate-100 block">142 Clients</span>
        </div>

        <p className="text-xxs text-slate-400 mt-2">
          Your digital receipt footprint maps client engagement automatically. Access digital marketing tools to scale.
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-pink-400 font-semibold flex items-center gap-1">
          <Heart className="w-3.5 h-3.5 fill-pink-400" /> 84% customer loyalty
        </span>
        {onAction && (
          <button 
            onClick={() => onAction('view_directory_search')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Find SMME →
          </button>
        )}
      </div>
    </Card>
  );
}

export default CustomersWidget;

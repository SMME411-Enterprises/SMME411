// src/components/dashboard/widgets/GrowthWidget.tsx
import React from 'react';
import { TrendingUp, Sparkles } from 'lucide-react';
import { Card } from '../../ui/Card';

interface WidgetProps {
  onAction?: (actionName: string) => void;
}

export function GrowthWidget({ onAction }: WidgetProps) {
  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Business Forecast</span>
          <TrendingUp className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="space-y-1">
          <span className="text-xxs text-slate-500 uppercase font-mono block">Projected Monthly Growth</span>
          <span className="text-3xl font-black text-emerald-400 block">+24.5%</span>
        </div>

        <p className="text-xxs text-slate-400 mt-2">
          Your business is expanding ahead of comparable local businesses in your municipality, thanks to pooled procurements.
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-500 flex items-center gap-1"><Sparkles className="w-3 h-3 text-yellow-400" /> High scalability potential</span>
        {onAction && (
          <button 
            onClick={() => onAction('view_intelligence')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            Insights →
          </button>
        )}
      </div>
    </Card>
  );
}

export default GrowthWidget;

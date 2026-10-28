// src/components/dashboard/widgets/RecommendationsWidget.tsx
import React from 'react';
import { Lightbulb, ArrowUpRight } from 'lucide-react';

interface WidgetProps {
  onAction?: (actionName: string) => void;
}

export function RecommendationsWidget({ onAction }: WidgetProps) {
  const recommendations = [
    { text: 'Sync CIPC Company Details', task: 'compliance' },
    { text: 'Upload Tax Clearance PIN', task: 'trust' },
    { text: 'Log 5 new sales on fast checkout', task: 'ledger' },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Recommendations</span>
          <Lightbulb className="w-4 h-4 text-indigo-400 animate-pulse" />
        </div>

        <div className="space-y-2">
          {recommendations.map((rec, i) => (
            <div 
              key={i} 
              onClick={() => onAction && onAction(`view_${rec.task}`)}
              className="bg-slate-950 hover:bg-slate-900 p-2.5 rounded-lg border border-slate-800/50 flex items-center justify-between text-xxs cursor-pointer group transition-all"
            >
              <span className="text-slate-300 font-medium group-hover:text-slate-100">{rec.text}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-indigo-400 font-semibold">Ready to scale?</span>
        <span className="text-[10px] text-slate-500">3 recommended items</span>
      </div>
    </div>
  );
}

export default RecommendationsWidget;

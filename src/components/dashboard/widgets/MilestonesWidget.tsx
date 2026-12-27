// src/components/dashboard/widgets/MilestonesWidget.tsx
import React from 'react';
import { Target, CheckCircle2, Circle } from 'lucide-react';
import { Card } from '../../ui/Card';

interface WidgetProps {
  onAction?: (actionName: string) => void;
}

export function MilestonesWidget({ onAction }: WidgetProps) {
  const milestones = [
    { text: 'Complete onboarding wizard', done: true },
    { text: 'File verified CIPC profile', done: true },
    { text: 'Recruit local township staff', done: false },
    { text: 'Secure first commercial contract', done: false },
  ];

  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Milestones</span>
          <Target className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="space-y-2.5">
          {milestones.map((ms, index) => (
            <div key={index} className="flex items-start gap-2.5 text-xxs">
              {ms.done ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-slate-700 shrink-0" />
              )}
              <span className={`leading-tight ${ms.done ? 'text-slate-500 line-through' : 'text-slate-300'}`}>
                {ms.text}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Milestones hit: <strong>2/4</strong></span>
        {onAction && (
          <button 
            onClick={() => onAction('view_levels')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            SMME Levels →
          </button>
        )}
      </div>
    </Card>
  );
}

export default MilestonesWidget;
